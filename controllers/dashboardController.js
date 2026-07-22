const { Reservation, Seat, MeetingRoom, Employee, CheckIn } = require('../models');

function todayRange() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(); end.setHours(23, 59, 59, 999);
  return { start, end };
}

exports.stats = async (req, res, next) => {
  try {
    const { start, end } = todayRange();
    const [
      totalReservation, totalSeat, totalMeetingRoom, totalEmployee,
      checkInToday, seatAvailable, seatOccupied, meetingRoomAvailable, reservationToday,
    ] = await Promise.all([
      Reservation.countDocuments({}),
      Seat.countDocuments({}),
      MeetingRoom.countDocuments({}),
      Employee.countDocuments({}),
      CheckIn.countDocuments({ checkInTime: { $gte: start, $lte: end } }),
      Seat.countDocuments({ status: 'Available' }),
      Seat.countDocuments({ status: 'Occupied' }),
      MeetingRoom.countDocuments({ status: 'Available' }),
      Reservation.countDocuments({ date: { $gte: start, $lte: end } }),
    ]);

    res.json({
      success: true,
      data: {
        totalReservation, totalSeat, totalMeetingRoom, totalEmployee,
        checkInToday, seatAvailable, seatOccupied, meetingRoomAvailable, reservationToday,
      },
    });
  } catch (err) { next(err); }
};

// Data pendukung untuk chart & tabel dashboard
exports.recent = async (req, res, next) => {
  try {
    const { start, end } = todayRange();
    const recent = await Reservation.find({ date: { $gte: start, $lte: end } })
      .sort('-createdAt').limit(10)
      .populate('employee', 'fullName department')
      .populate('seat', 'code').populate('meetingRoom', 'name').populate('session', 'name');

    const byStatus = await Reservation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    res.json({ success: true, data: { recent, byStatus } });
  } catch (err) { next(err); }
};
