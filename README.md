# JASMAR Space — Sistem Reservasi Workspace PT Jasa Marga

Aplikasi full-stack (Node.js + Express + MongoDB Atlas, arsitektur MVC) untuk reservasi
**seat co-working** & **meeting room**, check-in, pembatalan, perpanjangan, master data,
dashboard realtime, laporan, dan audit log.

Frontend HTML/CSS/JS (Bootstrap 5) → REST API `/api` → Controller → Mongoose Model → **MongoDB Atlas**.

---

## 1. Prasyarat

- **Node.js ≥ 18** dan npm — cek dengan `node -v`
- Koneksi internet ke MongoDB Atlas
- Cluster Atlas sudah tersedia:
  - Cluster: `cluster0.e1l4mlx.mongodb.net`
  - Database: `JASMAR_DB`
  - User: `misterlutfi22_db_user`

---

## 2. Install dependency

```bash
cd jasmar-space
npm install
```

---

## 3. Konfigurasi koneksi database (.env)

File **`.env`** sudah dibuat dan terisi connection string Atlas Anda:

```env
MONGODB_URI=mongodb+srv://misterlutfi22_db_user:QGScCjLQrHNxU6T2@cluster0.e1l4mlx.mongodb.net/JASMAR_DB?retryWrites=true&w=majority&appName=Cluster0
DB_NAME=JASMAR_DB
SESSION_SECRET=ganti-dengan-string-acak-panjang
PORT=3000
SEED_DEFAULT_PASSWORD=Password123!
```

> ⚠️ **PENTING — keamanan:** password `QGScCjLQrHNxU6T2` sempat dibagikan dalam bentuk
> teks. **Ganti/rotate** password user database di Atlas → *Database Access* → *Edit* →
> *Edit Password*, lalu update `MONGODB_URI` di `.env`. Jangan commit `.env` ke Git
> (sudah masuk `.gitignore`).

Kredensial **tidak di-hardcode** di kode mana pun — semua dibaca dari `.env`.

---

## 4. Whitelist IP di Atlas (WAJIB — penyebab paling umum gagal connect)

1. Login [cloud.mongodb.com](https://cloud.mongodb.com)
2. Pilih project → menu **Network Access** (Security)
3. **Add IP Address**
   - Untuk pengembangan cepat: **Allow Access from Anywhere** → `0.0.0.0/0`
   - Untuk lebih aman: masukkan IP publik komputer Anda saja
4. Tunggu status menjadi **Active**.

Tanpa langkah ini, koneksi akan gagal dengan error
`MongooseServerSelectionError: Could not connect ...`.

---

## 5. Uji modul (opsional, tanpa jaringan)

```bash
npm run check
```

Memastikan seluruh 18 model, controller, route, dan connection string valid
(tidak melakukan koneksi ke Atlas).

---

## 6. Isi data awal (seeder)

```bash
npm run seed
```

Atau reset penuh (hapus lalu isi ulang):

```bash
npm run seed:fresh
```

Seeder mengisi: roles, facilities, sessions, ≥2 lokasi, ≥5 room, ≥10 area,
≥100 seat, ≥10 meeting room, karyawan, dan 4 akun user.

**Akun login (password semua `Password123!`):**

| Username | Role                | Nama            |
|----------|---------------------|-----------------|
| `andi`   | Employee            | Andi Pratama    |
| `rina`   | Admin JASMAR Space  | Rina Wulandari  |
| `bagus`  | Admin Meeting Room  | Bagus Santoso   |
| `sari`   | Admin Master Data   | Sari Melati     |

---

## 7. Jalankan aplikasi

```bash
npm start        # produksi
# atau
npm run dev      # mode nodemon (auto-reload)
```

Buka browser: **http://localhost:3000** → diarahkan ke halaman login.
Setelah berhasil connect, terminal menampilkan:

```
✅  MongoDB terhubung → host: cluster0-shard-... | db: JASMAR_DB
🚀  JASMAR Space berjalan di http://localhost:3000
```

---

## 8. Alur end-to-end (HTML → DB)

```
[views/*.html + public/js/*.js]  (browser, Bootstrap)
        │  fetch()  →  JAS.api('/api/...')
        ▼
[routes/*.js]  (Express, middleware auth + audit)
        ▼
[controllers/*.js]  (validasi, logika bisnis)
        ▼
[models/*.js]  (Mongoose schema, 18 koleksi + relasi)
        ▼
[MongoDB Atlas — JASMAR_DB]
```

Contoh: login di `login.html` → `POST /auth/login` → `authController` cek bcrypt →
simpan session (disimpan di Atlas via connect-mongo) → dashboard memanggil
`GET /api/dashboard/stats` → data realtime dari MongoDB.

---

## 9. Struktur folder (MVC)

```
jasmar-space/
├─ app.js                 # entrypoint Express + session + koneksi
├─ config/database.js     # buildUri() + connectDB()
├─ models/                # 18 model Mongoose + index.js (barrel)
├─ controllers/           # auth, dashboard, reservation, report, audit, crudFactory
├─ routes/                # index (views), auth, api, master
├─ middleware/            # auth (session+role), audit (log)
├─ seeders/seed.js        # data awal
├─ scripts/check.js       # smoke test
├─ public/                # css + js frontend
│  ├─ css/style.css
│  └─ js/  app, dashboard, master, reservation, report, audit, profile
└─ views/                 # halaman HTML (login, dashboard, master/*, dst.)
```

---

## 10. Troubleshooting

| Gejala | Solusi |
|--------|--------|
| `Could not connect / ServerSelectionTimeout` | Whitelist IP di Atlas (langkah 4), cek internet |
| `Authentication failed` | Password di `.env` salah / sudah dirotate |
| `bad auth` | Pastikan user `misterlutfi22_db_user` punya role readWrite ke `JASMAR_DB` |
| Halaman balik ke `/login` terus | Session belum tersimpan — pastikan DB connect & `SESSION_SECRET` diisi |
| Login gagal padahal akun benar | Jalankan `npm run seed` dulu |

---

© PT Jasa Marga (Persero) Tbk — JASMAR Space.
