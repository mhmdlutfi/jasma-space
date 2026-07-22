const { Reservation, MeetingRoom, Seat } = require('../models');

exports.summary = async (req, res, next) => {
  try {
    // Booking trend per bulan (12 bulan terakhir)
    const trend = await Reservation.aggregate([
      { $group: { _id: { y: { $year: '$date' }, m: { $month: '$date' } }, count: { $sum: 1 } } },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
      { $limit: 12 },
    ]);

    // Distribusi status (untuk cancellation & no-show stats)
    const byStatus = await Reservation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Meeting room paling sering dipakai
    const topRooms = await Reservation.aggregate([
      { $match: { type: 'MeetingRoom', meetingRoom: { $ne: null } } },
      { $group: { _id: '$meetingRoom', count: { $sum: 1 } } },
      { $sort: { count: -1 } }, { $limit: 5 },
    ]);
    await MeetingRoom.populate(topRooms, { path: '_id', select: 'name code' });

    // Occupancy rate seat
    const [totalSeat, occupied] = await Promise.all([
      Seat.countDocuments({}), Seat.countDocuments({ status: 'Occupied' }),
    ]);
    const occupancyRate = totalSeat ? Math.round((occupied / totalSeat) * 100) : 0;

    res.json({ success: true, data: { trend, byStatus, topRooms, occupancyRate, totalSeat, occupied } });
  } catch (err) { next(err); }
};
