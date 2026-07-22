require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const morgan = require('morgan');
const methodOverride = require('method-override');

const { connectDB, buildUri } = require('./config/database');
const { attachUser } = require('./middleware/auth');

const pageRoutes = require('./routes/index');
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// ---- View/static ----
app.use(morgan('dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

// ---- Session (disimpan di MongoDB Atlas) ----
app.use(session({
  name: 'jasmar.sid',
  secret: process.env.SESSION_SECRET || 'jasmar-space-secret',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: buildUri(), collectionName: 'sessions' }),
  cookie: { httpOnly: true, maxAge: Number(process.env.SESSION_MAX_AGE) || 86400000 },
}));

// Sisipkan user session ke semua request
app.use(attachUser);

// ---- Routes ----
app.use('/', pageRoutes);
app.use('/auth', authRoutes);
app.use('/api', apiRoutes);

// ---- 404 & error handler ----
app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
  res.status(404).sendFile(path.join(__dirname, 'views', 'login.html'));
});
app.use((err, req, res, next) => {
  console.error('🔥  Unhandled error:', err.message);
  if (req.path.startsWith('/api')) return res.status(500).json({ success: false, message: err.message });
  res.status(500).send('Internal Server Error: ' + err.message);
});

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀  JASMAR Space berjalan di http://localhost:${PORT}`);
      console.log('    Login page: http://localhost:' + PORT + '/login');
    });
  } catch (err) {
    console.error('❌  Gagal start aplikasi:', err.message);
    process.exit(1);
  }
}

if (require.main === module) start();

module.exports = app;
