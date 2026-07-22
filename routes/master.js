const express = require('express');
const router = express.Router();
const M = require('../models');
const { crudFactory } = require('../controllers/crudFactory');
const { authorizeRoles } = require('../middleware/auth');

// Role yang boleh mengubah master data
const MASTER_ADMIN = ['Admin Master Data', 'Admin JASMAR Space'];

// Definisi resource master: key URL -> { model, opts }
const resources = {
  employee: { model: M.Employee, opts: { entity: 'Employee', searchFields: ['fullName', 'employeeCode', 'email', 'department'], populate: ['location'], allowedFields: ['employeeCode', 'fullName', 'email', 'phone', 'department', 'position', 'location', 'isActive'] } },
  user: { model: M.User, opts: { entity: 'User', searchFields: ['username', 'email'], populate: ['employee', 'role'], allowedFields: ['username', 'email', 'password', 'employee', 'role', 'isActive'] } },
  role: { model: M.Role, opts: { entity: 'Role', searchFields: ['name', 'description'], allowedFields: ['name', 'description', 'permissions', 'isActive'] } },
  location: { model: M.Location, opts: { entity: 'Location', searchFields: ['name', 'code', 'city'], allowedFields: ['code', 'name', 'address', 'city', 'timezone', 'isActive'] } },
  room: { model: M.Room, opts: { entity: 'Room', searchFields: ['name', 'code'], populate: ['location'], filterable: { location: 1, type: 1 }, allowedFields: ['code', 'name', 'location', 'floor', 'type', 'isActive'] } },
  area: { model: M.Area, opts: { entity: 'Area', searchFields: ['name', 'code'], populate: [{ path: 'room', populate: 'location' }], filterable: { room: 1, zoneType: 1 }, allowedFields: ['code', 'name', 'room', 'zoneType', 'capacity', 'isActive'] } },
  seat: { model: M.Seat, opts: { entity: 'Seat', searchFields: ['code'], populate: [{ path: 'area', populate: 'room' }, 'location'], filterable: { status: 1, area: 1 }, allowedFields: ['code', 'area', 'location', 'status', 'hasMonitor', 'hasPower', 'hasInternet', 'isActive'] } },
  session: { model: M.Session, opts: { entity: 'Session', searchFields: ['name'], allowedFields: ['name', 'startTime', 'endTime', 'isActive'] } },
  facility: { model: M.Facility, opts: { entity: 'Facility', searchFields: ['name', 'description'], allowedFields: ['name', 'icon', 'description', 'category', 'isActive'] } },
};

Object.entries(resources).forEach(([key, { model, opts }]) => {
  const c = crudFactory(model, opts);
  router.get(`/${key}`, c.list);
  router.get(`/${key}/:id`, c.get);
  router.post(`/${key}`, authorizeRoles(...MASTER_ADMIN), c.create);
  router.put(`/${key}/:id`, authorizeRoles(...MASTER_ADMIN), c.update);
  router.delete(`/${key}/:id`, authorizeRoles(...MASTER_ADMIN), c.remove);
});

module.exports = router;
