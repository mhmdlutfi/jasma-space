const {
  Reservation, Seat, MeetingRoom, Session, Facility,
  ReservationParticipant, CheckIn, Cancellation, ReservationExtension,
} = require('../models');
const { writeAudit } = require('../middleware/audit');

function dayRange(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const start = new Date(d); start.setHours(0, 0, 0, 0);
  const end = new Date(d); end.setHours(23, 59, 59, 999);
  return { start, end };
}
const ACTIVE = ['Confirmed', 'Checked-In'];

// GET /api/reservations
exports.list = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 200);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.employee) filter.employee = req.query.employee;
    if (req.query.date) { const { start, end } = dayRange(req.query.date); filter.date = { $gte: start, $lte: end }; }

    let q = Reservation.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit)
      .populate('employee', 'fullName department employeeCode')
      .populate('seat', 'code').populate('meetingRoom', 'name code')
      .populate('location', 'name').populate('session', 'name startTime endTime')
      .populate('facilities', 'name icon');
    const [data, total] = await Promise.all([q.exec(), Reservation.countDocuments(filter)]);
    res.json({ success: true, data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) { next(err); }
};

// GET /api/reservations/:id (detail lengkap)
exports.get = async (req, res, next) => {
  try {
    const r = await Reservation.findById(req.params.id)
      .populate('employee').populate('seat').populate('meetingRoom')
      .populate('location').populate('session').populate('facilities');
    if (!r) return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan.' });
    const [participants, checkIn, cancellation, extensions] = await Promise.all([
      ReservationParticipant.find({ reservation: r._id }).populate('employee', 'fullName'),
      CheckIn.findOne({ reservation: r._id }),
      Cancellation.findOne({ reservation: r._id }),
      ReservationExtension.find({ reservation: r._id }).sort('-createdAt'),
    ]);
    res.json({ success: true, data: { reservation: r, participants, checkIn, cancellation, extensions } });
  } catch (err) { next(err); }
};

// GET /api/reservations/availability?type=Seat&date=...&locationId=...
exports.availability = async (req, res, next) => {
  try {
    const { type, date } = req.query;
    const { start, end } = dayRange(date);
    if (type === 'MeetingRoom') {
      const rooms = await MeetingRoom.find({ isActive: true }).populate('room', 'name floor');
      const booked = await Reservation.find({ type: 'MeetingRoom', date: { $gte: start, $lte: end }, status: { $in: ACTIVE } }).select('meetingRoom');
      const bookedIds = new Set(booked.map((b) => String(b.meetingRoom)));
      return res.json({ success: true, data: rooms.map((r) => ({ ...r.toObject(), available: !bookedIds.has(String(r._id)) })) });
    }
    const seats = await Seat.find({ isActive: true }).populate({ path: 'area', select: 'name zoneType' });
    const booked = await Reservation.find({ type: 'Seat', date: { $gte: start, $lte: end }, status: { $in: ACTIVE } }).select('seat');
    const bookedIds = new Set(booked.map((b) => String(b.seat)));
    res.json({ success: true, data: seats.map((s) => ({ ...s.toObject(), available: s.status === 'Available' && !bookedIds.has(String(s._id)) })) });
  } catch (err) { next(err); }
};

// POST /api/reservations  (Booking Seat / Meeting Room)
exports.create = async (req, res, next) => {
  try {
    const b = req.body;
    const employee = b.employee || (req.session.user && req.session.user.employeeId);
    if (!employee) return res.status(400).json({ success: false, message: 'Employee wajib diisi.' });
    if (!b.type) return res.status(400).json({ success: false, message: 'Type reservasi wajib (Seat/MeetingRoom).' });

    const { start, end } = dayRange(b.date);
    // Check availability (mencegah double booking)
    if (b.type === 'Seat' && b.seat) {
      const clash = await Reservation.findOne({ type: 'Seat', seat: b.seat, date: { $gte: start, $lte: end }, status: { $in: ACTIVE } });
      if (clash) return res.status(409).json({ success: false, message: 'Seat sudah dibooking pada tanggal tersebut.' });
    }
    if (b.type === 'MeetingRoom' && b.meetingRoom) {
      const clash = await Reservation.findOne({ type: 'MeetingRoom', meetingRoom: b.meetingRoom, date: { $gte: start, $lte: end }, status: { $in: ACTIVE } });
      if (clash) return res.status(409).json({ success: false, message: 'Meeting room sudah dibooking pada tanggal tersebut.' });
    }

    const reservation = await Reservation.create({
      employee, type: b.type, seat: b.seat || null, meetingRoom: b.meetingRoom || null,
      location: b.location || null, session: b.session || null, facilities: b.facilities || [],
      date: b.date || new Date(), startTime: b.startTime || '08:00', endTime: b.endTime || '17:00',
      notes: b.notes || '', createdBy: req.session.user ? req.session.user.id : null,
    });

    // Tambah participants (opsional)
    if (Array.isArray(b.participants) && b.participants.length) {
      await ReservationParticipant.insertMany(b.participants.map((p) => ({
        reservation: reservation._id, employee: p.employee || null, name: p.name, email: p.email || '',
      })));
    }
    // Tandai seat occupied
    if (b.type === 'Seat' && b.seat) await Seat.findByIdAndUpdate(b.seat, { status: 'Occupied' });

    await writeAudit(req, { action: 'Reservation', entity: 'Reservation', entityId: reservation._id, description: `Reservasi ${reservation.code}` });
    res.status(201).json({ success: true, message: 'Reservasi berhasil dibuat.', data: reservation });
  } catch (err) { next(err); }
};

// POST /api/reservations/:id/participants
exports.addParticipant = async (req, res, next) => {
  try {
    const r = await Reservation.findById(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan.' });
    const p = await ReservationParticipant.create({ reservation: r._id, employee: req.body.employee || null, name: req.body.name, email: req.body.email || '' });
    res.status(201).json({ success: true, message: 'Participant ditambahkan.', data: p });
  } catch (err) { next(err); }
};

// POST /api/reservations/:id/checkin
exports.checkIn = async (req, res, next) => {
  try {
    const r = await Reservation.findById(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan.' });
    if (r.status === 'Cancelled') return res.status(400).json({ success: false, message: 'Reservasi sudah dibatalkan.' });
    const existing = await CheckIn.findOne({ reservation: r._id });
    if (existing) return res.status(409).json({ success: false, message: 'Reservasi sudah check-in.' });

    const ci = await CheckIn.create({ reservation: r._id, method: req.body.method || 'Manual', checkedInBy: req.session.user ? req.session.user.id : null });
    r.status = 'Checked-In'; await r.save();
    await writeAudit(req, { action: 'Check In', entity: 'Reservation', entityId: r._id, description: `Check-in ${r.code}` });
    res.json({ success: true, message: 'Check-in berhasil.', data: ci });
  } catch (err) { next(err); }
};

// POST /api/reservations/:id/cancel
exports.cancel = async (req, res, next) => {
  try {
    const r = await Reservation.findById(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan.' });
    if (r.status === 'Cancelled') return res.status(400).json({ success: false, message: 'Reservasi sudah dibatalkan.' });

    const c = await Cancellation.create({
      reservation: r._id, reason: req.body.reason || 'Other', note: req.body.note || '',
      cancelledBy: req.session.user ? req.session.user.id : null,
    });
    r.status = 'Cancelled'; await r.save();
    if (r.type === 'Seat' && r.seat) await Seat.findByIdAndUpdate(r.seat, { status: 'Available' });
    await writeAudit(req, { action: 'Cancel', entity: 'Reservation', entityId: r._id, description: `Cancel ${r.code} (${c.reason})` });
    res.json({ success: true, message: 'Reservasi dibatalkan.', data: c });
  } catch (err) { next(err); }
};

// POST /api/reservations/:id/extend
exports.extend = async (req, res, next) => {
  try {
    const r = await Reservation.findById(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan.' });
    const newEnd = req.body.newEndTime;
    if (!newEnd) return res.status(400).json({ success: false, message: 'newEndTime wajib diisi.' });
    const ext = await ReservationExtension.create({
      reservation: r._id, previousEndTime: r.endTime, newEndTime: newEnd,
      additionalMinutes: Number(req.body.additionalMinutes) || 0,
      extendedBy: req.session.user ? req.session.user.id : null,
    });
    r.endTime = newEnd; await r.save();
    await writeAudit(req, { action: 'Extension', entity: 'Reservation', entityId: r._id, description: `Extend ${r.code} → ${newEnd}` });
    res.json({ success: true, message: 'Reservasi diperpanjang.', data: ext });
  } catch (err) { next(err); }
};
