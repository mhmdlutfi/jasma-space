require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/database');
const M = require('../models');

const DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'Password123!';
const FRESH = process.argv.includes('--fresh');

function pad(n, l = 2) { return String(n).padStart(l, '0'); }
function pick(arr, i) { return arr[i % arr.length]; }

async function run() {
  await connectDB();
  console.log('\n🌱  Mulai seeding' + (FRESH ? ' (mode --fresh: hapus data lama)' : '') + ' ...');

  if (FRESH) {
    await Promise.all(Object.values(M).map((model) => model.deleteMany({})));
    console.log('🧹  Semua collection dikosongkan.');
  }

  // 1) Roles
  const roleNames = ['Employee', 'Admin JASMAR Space', 'Admin Meeting Room', 'Admin Master Data'];
  const roles = {};
  for (const name of roleNames) {
    roles[name] = await M.Role.findOneAndUpdate({ name }, { name, description: name + ' role' }, { upsert: true, new: true, setDefaultsOnInsert: true });
  }
  console.log('✅  Roles:', Object.keys(roles).length);

  // 2) Facilities
  const facilityDefs = [
    { name: 'Monitor', icon: 'fa-solid fa-desktop', category: 'Seat' },
    { name: 'Projector', icon: 'fa-solid fa-video', category: 'MeetingRoom' },
    { name: 'Video Conference', icon: 'fa-solid fa-camera', category: 'MeetingRoom' },
    { name: 'Whiteboard', icon: 'fa-solid fa-chalkboard', category: 'Both' },
    { name: 'Power Outlet', icon: 'fa-solid fa-plug', category: 'Seat' },
    { name: 'Internet Access', icon: 'fa-solid fa-wifi', category: 'Both' },
  ];
  const facilities = {};
  for (const f of facilityDefs) {
    facilities[f.name] = await M.Facility.findOneAndUpdate({ name: f.name }, f, { upsert: true, new: true, setDefaultsOnInsert: true });
  }
  console.log('✅  Facilities:', Object.keys(facilities).length);

  // 3) Sessions
  const sessionDefs = [
    { name: 'Morning', startTime: '08:00', endTime: '12:00' },
    { name: 'Afternoon', startTime: '13:00', endTime: '17:00' },
    { name: 'Evening', startTime: '18:00', endTime: '21:00' },
  ];
  const sessions = {};
  for (const s of sessionDefs) sessions[s.name] = await M.Session.findOneAndUpdate({ name: s.name }, s, { upsert: true, new: true, setDefaultsOnInsert: true });
  console.log('✅  Sessions:', Object.keys(sessions).length);

  // 4) Locations (2)
  const locationDefs = [
    { code: 'HO-JKT', name: 'JASMAR Space — Head Office Jakarta', city: 'Jakarta', address: 'Plaza Tol Taman Mini, Jakarta Timur' },
    { code: 'BR-BDG', name: 'JASMAR Space — Branch Bandung', city: 'Bandung', address: 'Jl. Pasteur No. 1, Bandung' },
  ];
  const locations = [];
  for (const l of locationDefs) locations.push(await M.Location.findOneAndUpdate({ code: l.code }, l, { upsert: true, new: true, setDefaultsOnInsert: true }));
  console.log('✅  Locations:', locations.length);

  // 5) Rooms (6: 3 per location)
  const rooms = [];
  const roomBlueprint = [
    { suffix: 'F3', name: 'Floor 3', floor: 3, type: 'Coworking' },
    { suffix: 'F5', name: 'Floor 5', floor: 5, type: 'Mixed' },
    { suffix: 'F8', name: 'Floor 8', floor: 8, type: 'Meeting' },
  ];
  for (const loc of locations) {
    for (const rb of roomBlueprint) {
      const code = `${loc.code}-${rb.suffix}`;
      rooms.push(await M.Room.findOneAndUpdate({ code }, { code, name: `${loc.city} ${rb.name}`, location: loc._id, floor: rb.floor, type: rb.type }, { upsert: true, new: true, setDefaultsOnInsert: true }));
    }
  }
  console.log('✅  Rooms:', rooms.length);

  // 6) Areas (12: 2 per room)
  const zoneDefs = [
    { z: 'Quiet', label: 'Zone A · Quiet' },
    { z: 'Collaborative', label: 'Zone B · Collaborative' },
  ];
  const areas = [];
  let areaCounter = 0;
  for (const room of rooms) {
    for (const zd of zoneDefs) {
      areaCounter++;
      const code = `AR-${pad(areaCounter, 3)}`;
      areas.push(await M.Area.findOneAndUpdate({ code }, { code, name: `${zd.label}`, room: room._id, zoneType: zd.z, capacity: 20 }, { upsert: true, new: true, setDefaultsOnInsert: true }));
    }
  }
  console.log('✅  Areas:', areas.length);

  // 7) Seats (120: 10 per area) + SeatFacility
  const seatFacilitySet = [facilities['Monitor'], facilities['Power Outlet'], facilities['Internet Access']];
  let seatCounter = 0;
  const seatDocs = [];
  for (const area of areas) {
    const room = rooms.find((r) => String(r._id) === String(area.room));
    for (let i = 1; i <= 10; i++) {
      seatCounter++;
      const code = `${area.code}-S${pad(i)}`;
      const status = seatCounter % 7 === 0 ? 'Maintenance' : (seatCounter % 3 === 0 ? 'Occupied' : 'Available');
      seatDocs.push({ code, area: area._id, location: room ? room.location : null, status });
    }
  }
  // upsert seats
  const seats = [];
  for (const s of seatDocs) seats.push(await M.Seat.findOneAndUpdate({ code: s.code }, s, { upsert: true, new: true, setDefaultsOnInsert: true }));
  // seat facilities (idempotent)
  for (const seat of seats) {
    for (const fac of seatFacilitySet) {
      await M.SeatFacility.findOneAndUpdate({ seat: seat._id, facility: fac._id }, { seat: seat._id, facility: fac._id }, { upsert: true, setDefaultsOnInsert: true });
    }
  }
  console.log('✅  Seats:', seats.length, '(+ SeatFacility relations)');

  // 8) Meeting Rooms (12) + MeetingRoomFacility
  const mrNames = ['Merak', 'Garuda', 'Rajawali', 'Elang', 'Cendrawasih', 'Kakatua', 'Nuri', 'Jalak', 'Kutilang', 'Kenari', 'Murai', 'Perkutut'];
  const mrFacilitySet = [facilities['Video Conference'], facilities['Projector'], facilities['Whiteboard'], facilities['Internet Access']];
  const meetingRooms = [];
  for (let i = 0; i < mrNames.length; i++) {
    const room = pick(rooms, i);
    const code = `MR-${pad(i + 1, 3)}`;
    const capacity = [6, 8, 10, 12, 16][i % 5];
    const mr = await M.MeetingRoom.findOneAndUpdate({ code }, { code, name: `Meeting Room ${mrNames[i]}`, room: room._id, capacity, status: i % 5 === 0 ? 'Occupied' : 'Available' }, { upsert: true, new: true, setDefaultsOnInsert: true });
    meetingRooms.push(mr);
    for (const fac of mrFacilitySet) {
      await M.MeetingRoomFacility.findOneAndUpdate({ meetingRoom: mr._id, facility: fac._id }, { meetingRoom: mr._id, facility: fac._id }, { upsert: true, setDefaultsOnInsert: true });
    }
  }
  console.log('✅  Meeting Rooms:', meetingRooms.length, '(+ MeetingRoomFacility relations)');

  // 9) Employees + Users (1 per role + beberapa employee tambahan)
  const depts = ['Finance', 'IT', 'Operations', 'HR', 'Legal'];
  const userSeed = [
    { username: 'andi', fullName: 'Andi Pratama', email: 'andi@jasamarga.co.id', role: 'Employee', dept: 'Finance', code: 'EMP-0001' },
    { username: 'rina', fullName: 'Rina Wulandari', email: 'rina@jasamarga.co.id', role: 'Admin JASMAR Space', dept: 'Operations', code: 'EMP-0002' },
    { username: 'bagus', fullName: 'Bagus Santoso', email: 'bagus@jasamarga.co.id', role: 'Admin Meeting Room', dept: 'IT', code: 'EMP-0003' },
    { username: 'sari', fullName: 'Sari Melati', email: 'sari@jasamarga.co.id', role: 'Admin Master Data', dept: 'HR', code: 'EMP-0004' },
  ];
  const employees = [];
  for (let i = 0; i < userSeed.length; i++) {
    const u = userSeed[i];
    const emp = await M.Employee.findOneAndUpdate({ employeeCode: u.code }, {
      employeeCode: u.code, fullName: u.fullName, email: u.email, department: u.dept, position: u.role, location: locations[i % locations.length]._id,
    }, { upsert: true, new: true, setDefaultsOnInsert: true });
    employees.push(emp);
    // User (buat baru bila belum ada agar hook hashing berjalan)
    let user = await M.User.findOne({ username: u.username });
    if (!user) {
      user = new M.User({ username: u.username, email: u.email, password: DEFAULT_PASSWORD, employee: emp._id, role: roles[u.role]._id });
      await user.save();
    }
  }
  // Employee tambahan (tanpa user) untuk data dashboard
  for (let i = 5; i <= 20; i++) {
    const code = `EMP-${pad(i, 4)}`;
    await M.Employee.findOneAndUpdate({ employeeCode: code }, {
      employeeCode: code, fullName: `Pegawai ${i}`, email: `pegawai${i}@jasamarga.co.id`, department: pick(depts, i), position: 'Staff', location: locations[i % locations.length]._id,
    }, { upsert: true, new: true, setDefaultsOnInsert: true });
  }
  console.log('✅  Users:', userSeed.length, '| Employees:', await M.Employee.countDocuments());

  // 10) Sample Reservations (untuk dashboard realtime)
  const anyEmp = employees[0];
  const availSeat = seats.find((s) => s.status === 'Available');
  const availMr = meetingRooms.find((m) => m.status === 'Available');
  const today = new Date();
  if (availSeat && await M.Reservation.countDocuments({ type: 'Seat' }) === 0) {
    await M.Reservation.create({ employee: anyEmp._id, type: 'Seat', seat: availSeat._id, location: availSeat.location, session: sessions['Morning']._id, date: today, startTime: '08:00', endTime: '17:00', status: 'Confirmed' });
  }
  if (availMr && await M.Reservation.countDocuments({ type: 'MeetingRoom' }) === 0) {
    await M.Reservation.create({ employee: anyEmp._id, type: 'MeetingRoom', meetingRoom: availMr._id, session: sessions['Morning']._id, date: today, startTime: '10:00', endTime: '12:00', status: 'Confirmed' });
  }
  console.log('✅  Sample reservations siap.');

  console.log('\n🎉  Seeding selesai!');
  console.log('----------------------------------------------------');
  console.log('  Akun login (password semua sama):');
  userSeed.forEach((u) => console.log(`   • ${u.username.padEnd(8)} / ${DEFAULT_PASSWORD}   [${u.role}]`));
  console.log('----------------------------------------------------\n');

  await mongoose.connection.close();
  process.exit(0);
}

run().catch((err) => { console.error('❌  Seeding gagal:', err); process.exit(1); });
