const mongoose = require('mongoose');

/**
 * Membangun connection string dari environment variable.
 * Prioritas: MONGODB_URI. Jika kosong, dibangun dari bagian-bagian DB_*.
 * Username & password TIDAK di-hardcode — selalu dari environment.
 */
function buildUri() {
  if (process.env.MONGODB_URI && !process.env.MONGODB_URI.includes('<CLUSTER-HOST>')) {
    return process.env.MONGODB_URI;
  }
  const { DB_USER, DB_PASS, DB_CLUSTER, DB_NAME } = process.env;
  if (DB_USER && DB_PASS && DB_CLUSTER && !String(DB_CLUSTER).includes('<CLUSTER-HOST>')) {
    const pass = encodeURIComponent(DB_PASS);
    return `mongodb+srv://${DB_USER}:${pass}@${DB_CLUSTER}/${DB_NAME || 'jasmar_space'}?retryWrites=true&w=majority&appName=jasmar-space`;
  }
  // fallback terakhir (agar pesan error jelas)
  return process.env.MONGODB_URI || '';
}

async function connectDB() {
  const uri = buildUri();
  if (!uri || uri.includes('<CLUSTER-HOST>')) {
    console.error('\n❌  MONGODB_URI belum lengkap. Buka file .env dan ganti <CLUSTER-HOST>');
    console.error('    dengan host cluster Atlas Anda (mis. cluster0.ab1cd.mongodb.net).\n');
    throw new Error('Invalid MongoDB connection string (CLUSTER-HOST belum diisi).');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    const host = mongoose.connection.host;
    const name = mongoose.connection.name;
    console.log(`✅  MongoDB terhubung → host: ${host} | db: ${name}`);
  });
  mongoose.connection.on('error', (err) => console.error('❌  MongoDB error:', err.message));
  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB terputus.'));

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000,
    maxPoolSize: 10,
  });

  return mongoose.connection;
}

module.exports = { connectDB, buildUri };
