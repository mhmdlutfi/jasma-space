// Barrel: satu titik impor untuk seluruh model Mongoose.
// Urutan require memastikan semua schema teregistrasi sebelum populate.
module.exports = {
  Employee: require('./Employee'),
  Role: require('./Role'),
  User: require('./User'),
  Location: require('./Location'),
  Room: require('./Room'),
  Area: require('./Area'),
  Seat: require('./Seat'),
  MeetingRoom: require('./MeetingRoom'),
  Session: require('./Session'),
  Facility: require('./Facility'),
  SeatFacility: require('./SeatFacility'),
  MeetingRoomFacility: require('./MeetingRoomFacility'),
  Reservation: require('./Reservation'),
  ReservationParticipant: require('./ReservationParticipant'),
  CheckIn: require('./CheckIn'),
  Cancellation: require('./Cancellation'),
  ReservationExtension: require('./ReservationExtension'),
  AuditLog: require('./AuditLog'),
};
