# Dokumentasi Teknis — AR SDLC

**Media Pembelajaran SDLC Berbasis Augmented Reality (WebAR)**

| | |
|---|---|
| **Nama proyek** | AR SDLC (Augmented Reality Software Development Life Cycle) |
| **Jenis aplikasi** | Website + WebAR (tanpa instalasi aplikasi) |
| **Teknologi utama** | Next.js, React, TypeScript, A-Frame, MindAR, Three.js, Drizzle ORM, Turso |
| **Target pembaca** | Pemilik proyek, penguji/sidang, developer yang melanjutkan |
| **Sifat dokumen** | Penjelasan teknis + peta kode (bukan panduan instalasi resmi) |
| **Snapshot kode** | `public/learn/ar.html` 1.583 baris; `stage-models.js` 525 baris; 16 file tahap total 1.952 baris |

> Dokumen ini dibuat supaya **orang non-programmer tetap paham alurnya**, tetapi **programmer bisa langsung tahu harus membuka file mana**. Semua istilah teknis dijelaskan dulu di Glosarium.

---

## Daftar Isi

1. [Ringkasan Proyek](#1-ringkasan-proyek)
2. [Glosarium — Istilah Teknis Dijelaskan Sederhana](#2-glosarium--istilah-teknis-dijelaskan-sederhana)
3. [Gambaran Besar Arsitektur](#3-gambaran-besar-arsitektur)
4. [Teknologi yang Dipakai dan Alasannya](#4-teknologi-yang-dipakai-dan-alasannya)
5. [Struktur Folder](#5-struktur-folder)
6. [Peta Halaman dan Route](#6-peta-halaman-dan-route)
7. [CRUD — Letak Kode di Setiap Lapisan](#7-crud--letak-kode-di-setiap-lapisan)
8. [Database dan Hubungannya dengan AR](#8-database-dan-hubungannya-dengan-ar)
9. [Daftar API (Route Handler)](#9-daftar-api-route-handler)
10. [Bagian Inti: Halaman AR](#10-bagian-inti-halaman-ar)
11. [Alur Data (Siswa, Admin, AR)](#11-alur-data-siswa-admin-ar)
12. [Keamanan](#12-keamanan)
13. [Environment Variable dan Cara Menjalankan](#13-environment-variable-dan-cara-menjalankan)
14. [Cara Membaca Kode untuk Pemula](#14-cara-membaca-kode-untuk-pemula)
15. [Skenario Demo untuk Sidang](#15-skenario-demo-untuk-sidang)
16. [FAQ Teknis](#16-faq-teknis)
17. [Kode Lama / Tidak Dipakai (Jangan Diedit)](#17-kode-lama--tidak-dipakai-jangan-diedit)
18. [Cheat Sheet — "Saya Mau Ubah X, Buka File Apa?"](#18-cheat-sheet--saya-mau-ubah-x-buka-file-apa)
19. [Ringkasan Satu Halaman untuk Sidang](#19-ringkasan-satu-halaman-untuk-sidang)

---

## 1. Ringkasan Proyek

### 1.1 Apa itu AR SDLC?

AR SDLC adalah **media pembelajaran berbasis website** untuk memahami tiga metode Software Development Life Cycle (SDLC):

1. **Waterfall** — 5 tahap
2. **Agile** — 7 tahap
3. **RAD (Rapid Application Development)** — 4 tahap

Pengguna membuka website, memilih metode, lalu **memindai marker** (gambar yang dicetak) menggunakan kamera HP. Setelah marker dikenali, muncul **model 3D** metode tersebut. Bagian-bagian model bisa **diketuk**. Saat diketik, model utama diganti dengan **diorama 3D tahapan** yang lebih kecil dan detail, lalu muncul tombol **"📋 Lihat Penjelasan"**. Tombol itu membuka popup berisi teks materi dan audio penjelasan.

### 1.2 Masalah yang diselesaikan

Belajar SDLC dari buku/PDF sering terasa abstrak: urutan tahap, dokumen apa yang dihasilkan, dan siapa yang terlibat sulit dibayangkan. Media ini membuat tahapan SDLC **terlihat secara visual dan bisa disentuh** dalam bentuk model 3D di atas marker.

### 1.3 Siapa penggunanya?

| Peran | Yang dilakukan |
|---|---|
| **Siswa / mahasiswa** | Membuka halaman publik, memilih metode, scan marker, mengetuk model, membaca dan mendengar penjelasan. |
| **Admin** | Login ke panel admin, mengelola metode, tahap, audio, model tahap, dan user admin. |
| **Dosen / penguji** | Melihat alur, arsitektur, dan bukti implementasi. |

### 1.4 Fitur utama

- Daftar metode SDLC dari database (hanya yang berstatus `published`).
- Halaman AR statis yang bisa dibuka di browser HP tanpa instalasi.
- Deteksi marker dengan **MindAR** (image tracking).
- Model utama 3D (GLB) per metode.
- Ketuk mesh → diorama 3D tahapan (16 tampilan sesuai rancangan).
- Popup penjelasan yang bisa digeser (bottom sheet).
- Audio materi: file unggahan admin (Cloudinary) → fallback Text-to-Speech browser.
- Panel admin CRUD: metode, tahap, user.
- Upload audio langsung dari browser ke Cloudinary.
- Cache model 3D agar scan berikutnya cepat.
- PWA/service worker untuk cache aset.

### 1.5 Prinsip arsitektur paling penting

> **Aset statis dan konten dinamis dipisahkan.**

| Statis (tidak berubah, tidak di database) | Dinamis (di database) |
|---|---|
| File model 3D `.glb` | Judul tahap |
| Gambar marker / file `targets.mind` | Deskripsi dan materi |
| Tekstur | URL audio |
| Kode builder diorama | URL model tahap (opsional) |
| | Urutan tahap, status publish |

Database **hanya menyimpan teks/URL**, bukan file GLB. Ini membuat database ringan dan model 3D bisa di-host di storage/CDN khusus.

---

## 2. Glosarium — Istilah Teknis Dijelaskan Sederhana

### 2.1 Dunia web dan aplikasi

| Istilah | Arti sederhana | Di proyek ini |
|---|---|---|
| **Next.js** | Kerangka kerja React untuk membuat website lengkap: halaman, API, routing, build. | Seluruh website (halaman publik + admin + API). |
| **React** | Library untuk membuat tampilan dari potongan kecil bernama komponen. | Halaman home, daftar metode, panel admin. |
| **TypeScript** | JavaScript yang diberi "jenis data" supaya error ketahuan saat menulis kode. | Semua kode `.ts`/`.tsx`. |
| **App Router** | Cara Next.js mengatur halaman berdasarkan folder di dalam `app/`. | `app/home`, `app/admin`, `app/api`. |
| **Server Component** | Komponen yang dijalankan di server; bisa langsung query database. | `app/home/mulai-belajar/page.tsx`, `app/admin/*/page.tsx`. |
| **Client Component** | Komponen yang berjalan di browser; bisa pakai state, klik, form. | `MethodsTable.tsx`, `StepsTable.tsx`, `MethodCard.tsx`. |
| **API Route** | Alamat server yang mengembalikan data JSON, bukan halaman HTML. | Folder `app/api/*`. |
| **CRUD** | Create, Read, Update, Delete — empat operasi data dasar. | Kelola metode, tahap, user. |
| **ORM** | Alat yang menerjemahkan kode TypeScript menjadi perintah SQL. | Drizzle ORM. |
| **Drizzle** | ORM ringan dan type-safe untuk SQL. | `db/schema/*.ts`, query di API. |
| **Turso** | Layanan database SQLite di cloud. | Database produksi. |
| **SQLite** | Database file kecil, ringan, tanpa server terpisah. | Format database Turso. |
| **Zod** | Library validasi: memastikan data yang masuk sesuai aturan. | `schemas/index.ts`. |
| **NextAuth** | Library login/session untuk Next.js. | Login admin. |
| **JWT** | Token digital penanda "sudah login". | Session admin. |
| **Middleware** | Kode yang berjalan sebelum halaman ditampilkan. | Menjaga `/admin` wajib login. |
| **Zustand** | State management React (penyimpanan state global). | Hanya dipakai kode AR React lama; AR aktif tidak memakainya. |
| **Service Worker** | Script latar belakang di browser untuk cache/offline. | `app/sw.ts` → `public/sw.js`. |
| **PWA** | Website yang bisa "di-install" dan punya cache offline. | Serwist + service worker. |

### 2.2 Dunia 3D dan AR

| Istilah | Arti sederhana | Di proyek ini |
|---|---|---|
| **AR (Augmented Reality)** | Menambahkan objek digital ke dunia nyata lewat kamera. | Model 3D muncul di atas marker. |
| **WebAR** | AR yang berjalan di browser, tanpa aplikasi khusus. | Seluruh pengalaman AR. |
| **Marker** | Gambar cetak yang dikenali kamera sebagai "penanda". | File `public/markers/targets.mind`. |
| **MindAR** | Library image tracking untuk WebAR. | Membaca marker dan mengunci posisi model. |
| **A-Frame** | Framework 3D yang ditulis dengan tag HTML seperti `<a-scene>`, `<a-entity>`. | Halaman `ar.html`. |
| **Three.js** | Mesin 3D low-level: renderer, kamera, cahaya, raycast, matematika 3D. | Dipakai A-Frame di balik layar; diakses lewat `AFRAME.THREE`. |
| **GLB** | Satu file model 3D biner yang sudah berisi mesh, material, dan tekstur. | Model utama dan model tahap. |
| **Mesh** | Bagian dari model 3D (misalnya satu bagian gedung atau satu ikon). | Mesh yang bisa diketuk. |
| **Mesh name** | Nama unik untuk setiap mesh di dalam GLB. | `AG_PLAN`, `WF_DESIGN`, dll. |
| **Scene** | "Dunia" 3D tempat semua objek diletakkan. | `<a-scene id="ar-scene">`. |
| **Entity** | Satu objek di dalam scene A-Frame. | `<a-entity>`. |
| **Komponen** | Tambahan sifat pada entity (geometri, material, posisi, dll). | `geometry`, `material`, `gltf-model`. |
| **Raycast** | Teknik "menembak garis" dari kamera ke objek untuk tahu objek mana yang diklik. | `findStageNameAt()`. |
| **Diorama** | Model 3D kecil yang menggambarkan satu tahapan SDLC. | 16 builder di `public/learn/stages/`. |

### 2.3 Penyimpanan file

| Istilah | Arti sederhana | Di proyek ini |
|---|---|---|
| **Cloudinary** | Layanan penyimpanan dan pengiriman gambar/audio. | File audio materi. |
| **Cloudflare R2** | Penyimpanan objek mirip S3 untuk file besar. | File model GLB. |
| **CDN** | Jaringan server yang mengirim file dari lokasi terdekat ke pengguna. | A-Frame, MindAR, model, audio. |
| **TTS** | Text-to-Speech: browser membacakan teks. | Cadangan jika audio admin kosong/gagal. |

---

## 3. Gambaran Besar Arsitektur

### 3.1 Diagram sederhana

```text
+------------------------------- BROWSER PENGGUNA -------------------------------+
|                                                                                |
|  A. Website Next.js (React)                  B. Halaman AR statis (HTML/JS)    |
|     /                (splash)                    /learn/ar.html?method=agile   |
|     /home            (menu)                      A-Frame + MindAR + Three.js   |
|     /home/mulai-belajar (daftar metode)          kamera + marker + model 3D    |
|     /home/panduan    (panduan)                                                  |
|     /admin/*         (panel admin, wajib login)                                 |
|                                                                                |
+---------------|-----------------------------------------|----------------------+
                |                                         |
                | halaman/API                             | fetch JSON materi
                v                                         v
+------------------------------- NEXT.JS SERVER ---------------------------------+
|  Server Components              API Routes (/api/*)                            |
|  - query database langsung      - GET/POST/PUT/DELETE                          |
|  - cache halaman                - validasi Zod                                 |
|                                 - auth session                                 |
+------------------------------------|-------------------------------------------+
                                     | Drizzle ORM
                                     v
                          +----------------------+
                          |   TURSO (SQLite)     |
                          | metode, tahap, user  |
                          +----------------------+

   File besar di luar database:
   - Model GLB   -> Cloudflare R2 / CDN
   - Audio       -> Cloudinary
   - Marker      -> public/markers/targets.mind
```

### 3.2 Dua "dunia" dalam satu proyek

Ini yang paling sering membingungkan saat membaca kode:

| Dunia | File | Cara kerja | Cocok untuk |
|---|---|---|---|
| **Dunia React/Next.js** | `app/**`, `components/**` | Komponen, state, form, tabel admin. | UI biasa: tombol, tabel, modal, halaman. |
| **Dunia AR statis** | `public/learn/ar.html`, `public/learn/stage-models.js`, `public/learn/stages/**` | HTML + JavaScript langsung, tanpa React. | Kamera, scene 3D, gesture, render 60fps. |

Keduanya **tetap satu aplikasi**. Halaman React mengarahkan pengguna ke halaman AR statis, dan halaman AR mengambil data dari API Next.js yang sama.

### 3.3 Kenapa halaman AR tidak dibuat penuh dengan React?

Pertanyaan ini penting untuk sidang. Jawabannya bukan "karena tidak bisa", tetapi **karena risiko teknisnya lebih besar daripada manfaatnya**.

A-Frame dan MindAR membuat **custom element** (`<a-scene>`, `<a-entity>`, `<a-camera>`) yang mengatur DOM dan render loop 3D sendiri. React juga mengatur DOM. Kalau keduanya mengatur area yang sama:

1. **Konflik DOM** — React bisa menghapus/mengganti elemen yang sedang dipakai A-Frame, sehingga scene 3D rusak.
2. **Konflik siklus hidup** — A-Frame menginisialisasi scene saat elemen masuk DOM. React bisa unmount/remount kapan saja (re-render, pindah route, Strict Mode saat development). Scene bisa mati atau dobel.
3. **Kebocoran memori** — WebGL context dan kamera tidak otomatis dibersihkan saat React unmount.
4. **Konflik event** — A-Frame punya event sendiri, React punya SyntheticEvent.
5. **Beban render** — React re-render bisa mengganggu loop AR yang harus stabil.

Dengan halaman statis:

- A-Frame punya **kontrol penuh** atas DOM dan lifecycle.
- Saat pengguna keluar halaman, seluruh scene dihancurkan bersama halaman → tidak ada sisa memori.
- Tidak ada React runtime di halaman AR → lebih ringan.
- Service worker tetap bisa cache file statis dan model.

**Konsekuensinya (trade-off):**

- Halaman AR tidak memakai komponen React.
- Data diambil lewat `fetch()` ke API, bukan server-side props.
- Navigasi ke AR memakai `<a href>`, bukan `<Link>` Next.js.
- Kode AR harus dijaga modular manual (lewat `stage-models.js` + 16 file builder).

Alternatif yang sempat direncanakan adalah **React Three Fiber (R3F)**. R3F bagus untuk 3D di dalam React, tetapi pada implementasi produksi proyek ini **tidak dipakai**. Komponen React AR yang tersisa di `components/ar/` adalah kode lama.

---

## 4. Teknologi yang Dipakai dan Alasannya

### 4.1 Next.js (App Router)

**Dipakai untuk:** seluruh website, halaman publik, panel admin, dan API.

**Alasan:**

- Satu proyek bisa menampung halaman **dan** API, tidak perlu server terpisah.
- Server Component bisa langsung query database → lebih sedikit request.
- Routing berbasis folder → mudah dipahami.
- Cocok deploy di Vercel.
- Dukungan caching (`unstable_cache`, `revalidateTag`) untuk halaman daftar metode.

**Kalau tidak pakai:** harus menyusun Express/NestJS + React terpisah, konfigurasi lebih banyak, dan deploy lebih rumit.

### 4.2 React + TypeScript

**Dipakai untuk:** UI admin dan halaman publik.

**Alasan:**

- Komponen bisa dipakai ulang (`components/admin/*`, `components/ui/*`).
- TypeScript menangkap kesalahan tipe saat menulis kode.
- Ekosistem besar dan umum dipakai di industri.

**Kalau tidak pakai TypeScript:** bug seperti salah nama field database baru ketahuan saat aplikasi dijalankan, bukan saat build.

### 4.3 Tailwind CSS

**Dipakai untuk:** styling seluruh UI React.

**Alasan:** styling cepat, konsisten, tidak perlu file CSS terpisah per komponen.

### 4.4 A-Frame

**Dipakai untuk:** menyusun scene 3D halaman AR.

**Alasan:**

- Deklaratif: scene ditulis dengan tag HTML, mudah dibaca.
- Sudah menangani kamera, renderer, geometri, material, dan `gltf-model`.
- Terintegrasi langsung dengan MindAR.
- Tidak perlu menulis ratusan baris boilerplate Three.js.

**Analogi:** Three.js itu seperti mesin mobil; A-Frame seperti dashboard dan setir yang sudah dipasang, jadi kita tinggal mengemudi.

### 4.5 Three.js

**Dipakai untuk:** hal-hal 3D yang butuh kontrol langsung.

**Alasan:** A-Frame dibangun di atas Three.js. Di proyek ini Three.js diakses lewat `AFRAME.THREE` untuk:

- `Raycaster` (menentukan mesh yang diklik),
- `Vector3` dan `Box3` (perhitungan posisi/ukuran),
- menormalkan ukuran model GLB,
- memanipulasi material (highlight hijau saat mesh diklik).

**Kalau tidak ada Three.js:** A-Frame tidak bisa merender apa pun.

### 4.6 MindAR

**Dipakai untuk:** image tracking marker.

**Alasan:**

- Berjalan di browser (WebAR), tanpa aplikasi native.
- Open source dan gratis.
- Punya integrasi resmi dengan A-Frame.
- Marker dikompilasi menjadi satu file `.mind` yang ringan.
- Mendukung banyak target dalam satu file (`targetIndex`).

**Kalau tidak pakai MindAR:** harus memakai AR.js (lebih tua), 8thWall (berbayar), atau aplikasi native (jauh lebih mahal).

### 4.7 Turso + SQLite

**Dipakai untuk:** database konten pembelajaran.

**Alasan:**

- Data proyek relasional tetapi sederhana (metode → tahap).
- SQLite ringan, tidak perlu server database besar.
- Turso memberi hosting cloud + replika dekat pengguna.
- Bisa dipakai lokal untuk development.
- Gratis untuk skala awal.

**Kalau pakai PostgreSQL/MySQL:** sebenarnya mampu, tetapi overkill untuk dua tabel utama dan menambah biaya/konfigurasi.

### 4.8 Drizzle ORM

**Dipakai untuk:** akses database dari TypeScript.

**Alasan:**

- Type-safe: nama kolom dicek compiler.
- Ringan, tanpa runtime berat.
- Migration bawaan.
- Mendukung SQLite/Turso.

**Kalau pakai Prisma:** lebih berat, dan dukungan SQLite/Turso tidak senyaman Drizzle untuk proyek ini.

### 4.9 Zod

**Dipakai untuk:** validasi input API.

**Alasan:**

- Aturan validasi ditulis sekali di `schemas/index.ts`.
- Pesan error jelas.
- Mencegah data kotor masuk database.
- Dipakai bersama TypeScript.

Contoh aturan:

- `slug` hanya huruf kecil, angka, dan tanda hubung.
- `meshName` hanya huruf besar, angka, dan underscore.
- `status` hanya `draft`, `published`, atau `archived`.

### 4.10 NextAuth + bcrypt

**Dipakai untuk:** login admin.

**Alasan:**

- NextAuth menangani session/JWT.
- bcrypt meng-hash password (tidak disimpan sebagai teks biasa).
- Middleware bisa melindungi seluruh `/admin`.

### 4.11 Cloudinary

**Dipakai untuk:** menyimpan audio materi.

**Alasan:**

- Upload langsung dari browser ke Cloudinary → tidak membebani server Vercel.
- Vercel punya batas ukuran body request (sekitar 4,5 MB); audio bisa 10 MB.
- Cloudinary memberi CDN dan URL publik.
- Bisa dibatasi format dan ukuran.

### 4.12 Cloudflare R2

**Dipakai untuk:** menyimpan model GLB.

**Alasan:**

- File GLB berukuran besar (puluhan MB).
- R2 murah dan cepat untuk file statis.
- URL publik bisa langsung dimuat A-Frame.
- Database cukup menyimpan URL-nya.

### 4.13 Serwist (service worker/PWA)

**Dipakai untuk:** cache aplikasi dan model.

**Alasan:**

- Scan berikutnya tidak perlu mengunduh model dari awal.
- Aset penting bisa tersedia lebih cepat.
- Halaman AR tetap ringan karena model di-cache di browser.

---

## 5. Struktur Folder

### 5.1 Pohon folder penting

```text
sdlc-ar/
|
+-- app/                          # Halaman & API Next.js (App Router)
|   +-- page.tsx                  # Splash screen "/"
|   +-- layout.tsx                # Layout global
|   +-- globals.css               # Style global Tailwind
|   +-- sw.ts                     # Service worker (Serwist)
|   |
|   +-- home/
|   |   +-- page.tsx              # Menu utama "/home"
|   |   +-- mulai-belajar/
|   |   |   +-- page.tsx          # Daftar metode (server component + cache)
|   |   |   +-- MethodCard.tsx    # Kartu metode + preload model (client)
|   |   +-- panduan/page.tsx      # Halaman panduan
|   |
|   +-- learn/
|   |   +-- [slug]/page.tsx       # Redirect ke /learn/ar.html?method=<slug>
|   |   +-- [slug]/ScanPage.tsx   # KODE LAMA, tidak dipakai
|   |   +-- ar.html               # KODE LAMA "AR BumDes", jangan diedit
|   |
|   +-- admin/                    # Panel admin (wajib login)
|   |   +-- layout.tsx            # Cek session + bungkus AdminLayout
|   |   +-- page.tsx              # Dashboard statistik
|   |   +-- login/page.tsx        # Halaman login
|   |   +-- methods/
|   |   |   +-- page.tsx          # Ambil data metode dari DB
|   |   |   +-- MethodsTable.tsx  # UI CRUD metode
|   |   +-- steps/
|   |   |   +-- page.tsx          # Ambil data tahap + metode
|   |   |   +-- StepsTable.tsx    # UI CRUD tahap + upload audio
|   |   +-- users/
|   |       +-- page.tsx          # Ambil data user
|   |       +-- UsersTable.tsx    # UI tambah/hapus user
|   |
|   +-- api/                      # API JSON
|       +-- auth/[...nextauth]/route.ts
|       +-- dashboard/stats/route.ts
|       +-- methods/
|       |   +-- route.ts          # GET semua, POST
|       |   +-- [id]/route.ts     # GET, PUT, DELETE
|       |   +-- by-slug/[slug]/route.ts  # GET untuk AR
|       +-- steps/
|       |   +-- route.ts
|       |   +-- [id]/route.ts
|       +-- upload/audio/route.ts # Parameter upload Cloudinary
|       +-- users/
|           +-- route.ts
|           +-- [id]/route.ts
|
+-- components/
|   +-- admin/                    # Komponen bersama panel admin
|   |   +-- AdminLayout.tsx
|   |   +-- AdminNavbar.tsx
|   |   +-- AdminSidebar.tsx
|   |   +-- FormField.tsx
|   |   +-- DeleteDialog.tsx
|   |   +-- DataTablePagination.tsx
|   |   +-- ... (index.ts mengekspor semuanya)
|   +-- ui/                       # Komponen dasar shadcn/ui
|   |   +-- button.tsx, dialog.tsx, input.tsx, table.tsx, ...
|   +-- ar/                       # KODE LAMA React AR (tidak dipakai)
|   |   +-- ARViewer.tsx
|   |   +-- StepPopup.tsx
|   +-- ModelPreloader.tsx        # Prefetch marker targets.mind
|
+-- db/
|   +-- index.ts                  # Koneksi Drizzle + Turso
|   +-- schema/
|   |   +-- methods.ts            # Tabel sdlc_methods
|   |   +-- steps.ts              # Tabel method_steps
|   |   +-- auth.ts               # Tabel users, sessions, accounts
|   |   +-- quizzes.ts            # Tabel quizzes (belum dipakai UI)
|   |   +-- relations.ts          # Relasi antar tabel
|   |   +-- index.ts              # Export semua schema
|   +-- migrations/               # File SQL migration
|   +-- migrate.ts                # Runner migration
|   +-- seed.ts                   # Data contoh awal
|
+-- lib/
|   +-- auth.ts                   # Konfigurasi NextAuth + bcrypt
|   +-- api-error.ts              # Helper error API (Zod/HTTP)
|   +-- utils.ts                  # Helper umum (cn, dll)
|
+-- schemas/index.ts              # Validasi Zod
+-- stores/ar-store.ts            # Zustand (hanya untuk kode AR React lama)
+-- types/next-auth.d.ts          # Tipe tambahan session NextAuth
|
+-- public/
|   +-- learn/
|   |   +-- ar.html               # HALAMAN AR AKTIF (1.583 baris)
|   |   +-- stage-models.js       # Hub diorama + logika model tahap
|   |   +-- stages/
|   |       +-- agile/            # 7 builder
|   |       +-- rad/              # 4 builder
|   |       +-- waterfall/        # 5 builder
|   +-- markers/
|   |   +-- targets.mind          # Marker yang dipakai AR
|   |   +-- targets3.mind, targets4.mind  # file lain (arsip)
|   +-- models/                   # model lokal (arsip)
|   +-- manifest.json, icons, dll # PWA
|
+-- docs/                         # Dokumentasi proyek
+-- middleware.ts                 # Jaga /admin wajib login
+-- next.config.ts                # Konfigurasi Next.js + Serwist
+-- package.json                  # Dependency & script
+-- .env.local                    # Secret (tidak di-commit)
+-- README.md                     # Dokumentasi utama (lebih rinci)
+-- dokumentasi_teknis.md         # Dokumen ini
```

### 5.2 Catatan penting tentang folder

- **Tidak ada folder `services/`** pada versi ini. Logika bisnis berada di:
  - Server Component (`app/admin/*/page.tsx`, `app/home/mulai-belajar/page.tsx`),
  - Route Handler (`app/api/**/route.ts`),
  - Komponen tabel admin (`*Table.tsx`).
  Jika proyek berkembang, logika bisa dipindahkan ke `services/` agar route handler lebih tipis.
- `app/learn/ar.html` **bukan** halaman AR yang dipakai. Itu prototipe lama. Yang aktif adalah `public/learn/ar.html`.
- `components/ar/` dan `stores/ar-store.ts` adalah **kode lama** dari percobaan React AR. Jangan bingung; keduanya tidak diimpor oleh halaman produksi.
- `app/learn/[slug]/ScanPage.tsx` juga **tidak dipakai**. File yang benar-benar merutekan ke AR adalah `app/learn/[slug]/page.tsx` (hanya redirect).

---

## 6. Peta Halaman dan Route

### 6.1 Halaman publik

| URL | File | Fungsi |
|---|---|---|
| `/` | `app/page.tsx` | Splash screen / landing. |
| `/home` | `app/home/page.tsx` | Menu utama: mulai belajar, panduan. |
| `/home/mulai-belajar` | `app/home/mulai-belajar/page.tsx` | Daftar metode `published`, di-cache 1 jam. |
| `/home/panduan` | `app/home/panduan/page.tsx` | Panduan penggunaan. |
| `/learn/<slug>` | `app/learn/[slug]/page.tsx` | Redirect ke halaman AR statis. |
| `/learn/ar.html?method=<slug>` | `public/learn/ar.html` | Halaman AR aktif. |
| `/admin/login` | `app/admin/login/page.tsx` | Login admin. |

### 6.2 Halaman admin (wajib login)

| URL | File | Fungsi |
|---|---|---|
| `/admin` | `app/admin/page.tsx` | Dashboard jumlah metode, tahap, user. |
| `/admin/methods` | `app/admin/methods/page.tsx` + `MethodsTable.tsx` | CRUD metode. |
| `/admin/steps` | `app/admin/steps/page.tsx` + `StepsTable.tsx` | CRUD tahap + upload audio + URL model tahap. |
| `/admin/users` | `app/admin/users/page.tsx` + `UsersTable.tsx` | Tambah/hapus user admin. |

Proteksi login ada di `middleware.ts`:

- Jika membuka `/admin/...` tanpa session → redirect ke `/admin/login`.
- Jika sudah login lalu membuka `/admin/login` → redirect ke `/admin`.

### 6.3 Bagaimana halaman React mengarah ke AR

`app/learn/[slug]/page.tsx` isinya sangat pendek:

```tsx
import { redirect } from "next/navigation";

export default async function LearnPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/learn/ar.html?method=${slug}`);
}
```

Jadi `/learn/agile` → `/learn/ar.html?method=agile`.

Halaman AR membaca parameter itu:

```js
const urlParams = new URLSearchParams(window.location.search);
const methodSlug = urlParams.get("method") || "agile";
const cleanSlug = methodSlug.replace(/\.html$/, "") || "agile";
```

Lalu memanggil API `/api/methods/by-slug/<slug>` untuk mengambil data metode dan tahapnya.

---

## 7. CRUD — Letak Kode di Setiap Lapisan

### 7.0 Apa itu CRUD?

CRUD adalah empat operasi dasar pengelolaan data:

- **C**reate → menambah data (POST)
- **R**ead → membaca data (GET)
- **U**pdate → mengubah data (PUT)
- **D**elete → menghapus data (DELETE)

Di proyek ini, CRUD terjadi di tiga lapisan:

```text
[1] UI React (tabel & form)
        |
        | fetch("/api/...")
        v
[2] API Route Handler (validasi + query)
        |
        | Drizzle ORM
        v
[3] Database Turso
```

### 7.1 CRUD Metode (SDLC Methods)

**Tabel database:** `sdlc_methods` (`db/schema/methods.ts`)

**UI:** `app/admin/methods/MethodsTable.tsx`

**Halaman server:** `app/admin/methods/page.tsx` (mengambil data awal langsung dari DB)

| Operasi | Lokasi kode | Keterangan |
|---|---|---|
| **Read (daftar)** | `app/admin/methods/page.tsx` → `db.select().from(sdlcMethods)` | Data awal dikirim ke tabel. |
| **Read (API)** | `app/api/methods/route.ts` → `GET` | Mengembalikan semua metode urut `sortOrder`. |
| **Read (satu)** | `app/api/methods/[id]/route.ts` → `GET` | Berdasarkan ID. |
| **Read (untuk AR)** | `app/api/methods/by-slug/[slug]/route.ts` → `GET` | Berdasarkan slug + semua tahapnya. |
| **Create** | `MethodsTable.handleSave()` → `POST /api/methods` | Validasi `methodSchema`, lalu `insert`. |
| **Update** | `MethodsTable.openEdit()` → `handleSave()` → `PUT /api/methods/[id]` | Validasi, lalu `update`. |
| **Delete** | `MethodsTable` → `DELETE /api/methods/[id]` | Menghapus metode. |

**Alur Create/Update di UI:**

1. Admin klik **Tambah Metode** atau **Edit**.
2. Modal form terbuka (`MethodsTable.tsx`).
3. Admin isi: nama, slug, deskripsi, `modelPath`, `markerPath`, status, `sortOrder`, `mindTargetIndex`.
4. Klik **Simpan** → `handleSave()`.
5. `fetch` ke `POST /api/methods` atau `PUT /api/methods/<id>`.
6. API memvalidasi dengan `methodSchema.parse(body)`.
7. Drizzle menjalankan `insert`/`update`.
8. API memanggil `revalidateTag("methods")` agar daftar metode di halaman publik tidak basi.
9. UI memperbarui state tabel.

**Field metode:**

| Field | Arti |
|---|---|
| `name` | Nama tampilan, misal "Waterfall". |
| `slug` | Identitas URL, misal `waterfall`. |
| `description` | Deskripsi singkat. |
| `modelPath` | URL file GLB model utama. |
| `markerPath` | Path gambar marker (metadata; runtime AR memakai `targets.mind` + `mindTargetIndex`). |
| `status` | `draft` / `published` / `archived`. Hanya `published` yang tampil di daftar publik. |
| `sortOrder` | Urutan tampil. |
| `mindTargetIndex` | Nomor target marker di dalam file `.mind` (0, 1, 2, ...). |

### 7.2 CRUD Tahap (Method Steps)

**Tabel database:** `method_steps` (`db/schema/steps.ts`)

**UI:** `app/admin/steps/StepsTable.tsx`

**Halaman server:** `app/admin/steps/page.tsx` (mengambil tahap + nama metode)

| Operasi | Lokasi kode | Keterangan |
|---|---|---|
| **Read (daftar)** | `app/admin/steps/page.tsx` → `db.select()` + `leftJoin(sdlcMethods)` | Menampilkan nama metode. |
| **Read (API)** | `app/api/steps/route.ts` → `GET` | Semua tahap + `methodName`. |
| **Read (satu)** | `app/api/steps/[id]/route.ts` → `GET` | Berdasarkan ID. |
| **Create** | `StepsTable.handleSave()` → `POST /api/steps` | Validasi `stepSchema`, lalu `insert`. |
| **Update** | `StepsTable.openEdit()` → `handleSave()` → `PUT /api/steps/[id]` | Validasi, lalu `update`. |
| **Delete** | `StepsTable` → `DELETE /api/steps/[id]` | Menghapus tahap. |
| **Upload audio** | `StepsTable.uploadAudioToCloudinary()` → `GET /api/upload/audio` | Upload langsung ke Cloudinary. |
| **URL model tahap** | Form field `stageModelUrl` | Disimpan ke kolom `stage_model_url`. |

**Field tahap:**

| Field | Arti |
|---|---|
| `methodId` | ID metode induk (relasi ke `sdlc_methods`). |
| `meshName` | **Nama mesh di GLB** — penghubung 3D ↔ database. Wajib unik. |
| `title` | Judul tahap. |
| `description` | Deskripsi singkat (di popup). |
| `content` | Materi panjang (di popup). |
| `imageUrl` | URL gambar (opsional; belum dipakai penuh di UI AR). |
| `audioUrl` | URL audio materi (Cloudinary). |
| `stageModelUrl` | URL GLB model tahap (opsional). Kalau kosong → pakai builder hardcode. |
| `stepOrder` | Urutan tahap. |

**Aturan validasi penting:**

```ts
meshName: z.string().min(1).regex(/^[A-Z0-9_]+$/)
```

Artinya `meshName` **harus huruf besar, angka, dan underscore**, misalnya `AG_LAUNCH`, `WF_TEST`, `RAD_DESIGN`. Ini harus **sama persis** dengan nama mesh di file GLB.

### 7.3 CRUD User Admin

**Tabel database:** `users` (`db/schema/auth.ts`)

**UI:** `app/admin/users/UsersTable.tsx`

**Halaman server:** `app/admin/users/page.tsx`

| Operasi | Lokasi kode | Keterangan |
|---|---|---|
| **Read (daftar)** | `app/admin/users/page.tsx` | Ambil user tanpa `passwordHash`. |
| **Create** | `UsersTable` → `POST /api/users` | Nama, email, password, role. Password di-hash bcrypt (12 rounds). |
| **Delete** | `UsersTable` → `DELETE /api/users/[id]` | Tidak boleh menghapus super admin terakhir. |
| **Update** | *(belum ada UI edit)* | Belum disediakan di panel. |

**Aturan khusus:**

- `users/[id]/route.ts` mengecek apakah user yang dihapus adalah `super_admin`.
- Jika jumlah super admin tinggal 1 → penghapusan ditolak (`400 Cannot delete the last super admin`).
- Password tidak pernah dikembalikan ke client.
- Role: `admin` atau `super_admin`.

### 7.4 Upload Audio (bukan CRUD database langsung)

Audio **bukan** file yang disimpan di database. Yang disimpan hanya **URL** hasil upload.

**Alur lengkap:**

```text
Admin pilih file audio di StepsTable
        |
        v
StepsTable.uploadAudioToCloudinary(file)
        |
        | 1. GET /api/upload/audio  (wajib login)
        v
Route Handler menyiapkan parameter Cloudinary:
  - unsigned preset (jika CLOUDINARY_UPLOAD_PRESET diisi), atau
  - signed upload (CLOUDINARY_URL + SHA-1)
        |
        | 2. Browser upload LANGSUNG ke api.cloudinary.com
        v
Cloudinary mengembalikan secure_url
        |
        v
URL dimasukkan ke form.audioUrl
        |
        | 3. Admin klik Simpan
        v
POST/PUT /api/steps menyimpan audioUrl ke database
```

**Kenapa tidak upload lewat server Next.js?**

Karena Vercel membatasi ukuran body request (sekitar 4,5 MB), sedangkan audio bisa sampai 10 MB. Dengan upload langsung ke Cloudinary, file tidak melewati server Vercel.

**Validasi di UI:**

- Tipe file harus audio (`file.type.startsWith("audio/")`).
- Ukuran maksimal 10 MB (`MAX_AUDIO_BYTES`).
- Format yang disarankan: MP3, WAV, OGG, M4A, AAC.

### 7.5 Matriks CRUD Ringkas

| Entitas | Create | Read | Update | Delete | UI |
|---|---|---|---|---|---|
| Metode | `POST /api/methods` | `GET /api/methods`, `GET /api/methods/[id]`, `GET /api/methods/by-slug/[slug]` | `PUT /api/methods/[id]` | `DELETE /api/methods/[id]` | `app/admin/methods/MethodsTable.tsx` |
| Tahap | `POST /api/steps` | `GET /api/steps`, `GET /api/steps/[id]` | `PUT /api/steps/[id]` | `DELETE /api/steps/[id]` | `app/admin/steps/StepsTable.tsx` |
| User | `POST /api/users` | `GET /api/users` | — (belum ada) | `DELETE /api/users/[id]` | `app/admin/users/UsersTable.tsx` |
| Audio | Upload ke Cloudinary, URL disimpan di tahap | — | — | — | `StepsTable.tsx` |
| Statistik | — | `GET /api/dashboard/stats` | — | — | `app/admin/page.tsx` |

### 7.6 Alur satu request CRUD (contoh: simpan tahap)

```text
[Browser]
  StepsTable.handleSave()
    fetch("/api/steps/<id>", { method: "PUT", body: JSON })
        |
        v
[Next.js API Route]
  app/api/steps/[id]/route.ts
    const data = stepSchema.parse(body)   // validasi Zod
    db.update(methodSteps).set(data)      // Drizzle
        |
        v
[Turso]
  UPDATE method_steps SET ... WHERE id = ?
        |
        v
[Response]
  200 + JSON step terbaru
        |
        v
[Browser]
  State tabel diperbarui, toast "berhasil"
```

---

## 8. Database dan Hubungannya dengan AR

### 8.1 ERD (Entity Relationship Diagram)

```text
+-----------------------------+          +------------------------------+
|        sdlc_methods         |          |         method_steps         |
+-----------------------------+          +------------------------------+
| id            TEXT (PK)     | 1      * | id             TEXT (PK)     |
| name          TEXT          |<-------->| method_id      TEXT (FK)     |
| slug          TEXT (UNIQUE) |          | mesh_name      TEXT (UNIQUE) |
| description   TEXT          |          | title          TEXT          |
| model_path    TEXT          |          | description    TEXT          |
| marker_path   TEXT          |          | content        TEXT          |
| status        TEXT          |          | image_url      TEXT          |
| sort_order    INTEGER       |          | audio_url      TEXT          |
| mind_target_index INTEGER   |          | stage_model_url TEXT         |
| created_at    TIMESTAMP     |          | step_order     INTEGER       |
| updated_at    TIMESTAMP     |          | created_at     TIMESTAMP     |
+-----------------------------+          | updated_at     TIMESTAMP     |
                                         +------------------------------+
                                                      |
                                                      | 1
                                                      | *
                                         +------------------------------+
                                         |           quizzes            |
                                         +------------------------------+
                                         | id          TEXT (PK)        |
                                         | step_id     TEXT (FK)        |
                                         | question    TEXT             |
                                         | option_a..d TEXT             |
                                         | correct_answer TEXT          |
                                         +------------------------------+

+-----------------------------+          +------------------------------+
|           users             |          |          sessions            |
+-----------------------------+          +------------------------------+
| id            TEXT (PK)     | 1      * | id            TEXT (PK)      |
| name          TEXT          |<-------->| user_id       TEXT (FK)      |
| email         TEXT (UNIQUE) |          | expires_at    TIMESTAMP      |
| password_hash TEXT          |          | session_token TEXT (UNIQUE)  |
| role          TEXT          |          +------------------------------+
| created_at    TIMESTAMP     |
| updated_at    TIMESTAMP     |
+-----------------------------+
```

Catatan: `quizzes` sudah ada di schema, tetapi **belum dipakai UI**. Fitur kuis adalah rencana pengembangan.

### 8.2 Tabel `sdlc_methods`

| Kolom | Tipe | Arti |
|---|---|---|
| `id` | TEXT (UUID) | ID unik metode. |
| `name` | TEXT | Nama metode. |
| `slug` | TEXT (unik) | Identitas URL. |
| `description` | TEXT | Deskripsi. |
| `model_path` | TEXT | URL model GLB utama. |
| `marker_path` | TEXT | Path gambar marker (metadata). |
| `status` | TEXT | `draft`, `published`, `archived`. |
| `sort_order` | INTEGER | Urutan tampil. |
| `mind_target_index` | INTEGER | Index target di `targets.mind`. |
| `created_at`, `updated_at` | TIMESTAMP | Waktu dibuat/diubah. |

### 8.3 Tabel `method_steps`

| Kolom | Tipe | Arti |
|---|---|---|
| `id` | TEXT (UUID) | ID unik tahap. |
| `method_id` | TEXT (FK) | Relasi ke metode. `ON DELETE CASCADE`: hapus metode → tahap ikut terhapus. |
| `mesh_name` | TEXT (unik) | Nama mesh di GLB — **kunci penghubung**. |
| `title` | TEXT | Judul tahap. |
| `description` | TEXT | Deskripsi pendek. |
| `content` | TEXT | Materi panjang. |
| `image_url` | TEXT | URL gambar (opsional). |
| `audio_url` | TEXT | URL audio Cloudinary. |
| `stage_model_url` | TEXT | URL GLB diorama tahap (opsional). |
| `step_order` | INTEGER | Urutan tahap. |
| `created_at`, `updated_at` | TIMESTAMP | Waktu dibuat/diubah. |

### 8.4 Tiga jembatan antara 3D dan database

Ini konsep paling penting untuk dipahami:

#### Jembatan 1 — `meshName`

Saat pengguna mengetuk model, aplikasi membaca **nama mesh** yang terkena raycast. Nama itu dicocokkan dengan `method_steps.mesh_name`.

```text
Tidak ada kecocokan  -> "Mesh ... belum ada di data admin"
Ada kecocokan        -> tampilkan diorama + popup
```

Jadi, kalau nama mesh di GLB diubah tetapi database tidak diubah, fitur akan rusak. **Jangan mengganti nama mesh sembarangan.**

#### Jembatan 2 — `mindTargetIndex`

Satu file `targets.mind` berisi beberapa marker. `mindTargetIndex` menentukan marker mana yang dipakai untuk metode tersebut:

- `0` → Waterfall
- `1` → Agile
- `2` → RAD

Kalau nilai ini salah, model bisa muncul di marker yang salah atau tidak muncul.

#### Jembatan 3 — `stageModelUrl`

Jika admin mengunggah GLB diorama khusus untuk suatu tahap, URL-nya disimpan di `stage_model_url`. Saat mesh diketuk:

1. Kalau `stageModelUrl` ada → muat GLB itu.
2. Kalau tidak ada → pakai builder hardcode sesuai metode/tahap.
3. Kalau builder juga tidak ada → langsung buka popup teks.

### 8.5 Nama mesh produksi (harus sama dengan GLB)

| Metode | Nama mesh | Tahap | File builder |
|---|---|---|---|
| Waterfall | `WF_REQUIREMENT` | Requirements Analysis | `waterfall/requirements-analysis.js` |
| Waterfall | `WF_DESIGN` | Design | `waterfall/design.js` |
| Waterfall | `WF_DEVELOPMENT` | Development | `waterfall/development.js` |
| Waterfall | `WF_TEST` | Testing | `waterfall/testing.js` |
| Waterfall | `WF_MAINTENANCE` | Maintenance | `waterfall/maintenance.js` |
| Agile | `AG_PLAN` | Plan | `agile/plan.js` |
| Agile | `AG_DESIGN` | Design | `agile/design.js` |
| Agile | `AG_DEVELOP` | Develop | `agile/develop.js` |
| Agile | `AG_TEST` | Test | `agile/test.js` |
| Agile | `AG_DEPLOY` | Deploy | `agile/deploy.js` |
| Agile | `AG_REVIEW` | Review | `agile/review.js` |
| Agile | `AG_LAUNCH` | Launch | `agile/launch.js` |
| RAD | `RAD_REQUIREMENT` | Requirements Planning | `rad/requirements-planning.js` |
| RAD | `RAD_DESIGN` | User Design | `rad/user-design.js` |
| RAD | `RAD_DEVELOPMENT` | Construction | `rad/construction.js` |
| RAD | `RAD_IMPLEMENTATION` | Cutover | `rad/cutover.js` |

Pencocokan memakai pola kata, jadi variasi masih dikenali:

- `WF_TEST` / `WF_TESTING` → testing
- `AG_PLAN` / `AG_BACKLOG` → plan
- `AG_LAUNCH` / `AG_RELEASE` → launch
- `RAD_DEVELOPMENT` / `RAD_CONSTRUCTION` → construction

### 8.6 Migration dan seed

| File | Fungsi |
|---|---|
| `db/migrations/0000_heavy_skaar.sql` | Membuat tabel awal. |
| `db/migrations/0001_add_stage_model_url.sql` | Menambah kolom `stage_model_url`. |
| `db/migrate.ts` | Menjalankan migration. |
| `db/seed.ts` | Mengisi data contoh (admin, metode, tahap). |

**Penting:** `seed.ts` adalah **data contoh**, bukan sumber kebenaran produksi. Nama mesh/model di seed bisa tertinggal dari database produksi. Untuk melihat data sebenarnya, gunakan panel admin atau query Turso.

---

## 9. Daftar API (Route Handler)

| Endpoint | Method | Butuh login? | Fungsi | Dipakai oleh |
|---|---|---|---|---|
| `/api/methods` | GET | Tidak | Semua metode. | Admin, bisa juga publik. |
| `/api/methods` | POST | Tidak dicek di handler | Tambah metode. | `MethodsTable` |
| `/api/methods/[id]` | GET | Tidak | Satu metode. | Admin. |
| `/api/methods/[id]` | PUT | Tidak dicek di handler | Ubah metode. | `MethodsTable` |
| `/api/methods/[id]` | DELETE | Tidak dicek di handler | Hapus metode. | `MethodsTable` |
| `/api/methods/by-slug/[slug]` | GET | Tidak | Metode + tahap untuk AR. | `public/learn/ar.html` |
| `/api/steps` | GET | Tidak | Semua tahap + nama metode. | Admin. |
| `/api/steps` | POST | Tidak dicek di handler | Tambah tahap. | `StepsTable` |
| `/api/steps/[id]` | GET | Tidak | Satu tahap. | Admin. |
| `/api/steps/[id]` | PUT | Tidak dicek di handler | Ubah tahap. | `StepsTable` |
| `/api/steps/[id]` | DELETE | Tidak dicek di handler | Hapus tahap. | `StepsTable` |
| `/api/users` | GET | Tidak dicek di handler | Daftar user (tanpa hash). | `UsersTable` |
| `/api/users` | POST | Tidak dicek di handler | Tambah user. | `UsersTable` |
| `/api/users/[id]` | DELETE | Tidak dicek di handler | Hapus user (guard super admin). | `UsersTable` |
| `/api/dashboard/stats` | GET | Tidak | Jumlah metode/tahap/user. | `app/admin/page.tsx` |
| `/api/upload/audio` | GET | **Ya** (`auth()`) | Parameter upload Cloudinary. | `StepsTable` |
| `/api/auth/[...nextauth]` | GET/POST | — | Login/logout/session NextAuth. | `app/admin/login/page.tsx` |

> **Catatan keamanan (jujur untuk dokumentasi):** proteksi login saat ini dipasang di **middleware halaman `/admin`**, bukan di setiap route API. Artinya, endpoint API secara teknis bisa dipanggil langsung tanpa session. Untuk produksi yang lebih ketat, tambahkan pengecekan `auth()` di route yang melakukan `POST`/`PUT`/`DELETE` (metode, tahap, user). Ini tidak mengubah alur aplikasi, hanya menambah lapisan keamanan.

**Contoh response `GET /api/methods/by-slug/agile`:**

```json
{
  "id": "...",
  "name": "Agile",
  "slug": "agile",
  "modelPath": "https://.../agileD.glb",
  "markerPath": "/markers/agile.png",
  "status": "published",
  "sortOrder": 2,
  "mindTargetIndex": 1,
  "steps": [
    {
      "id": "...",
      "meshName": "AG_PLAN",
      "title": "Plan",
      "description": "...",
      "content": "...",
      "audioUrl": "https://res.cloudinary.com/...",
      "stageModelUrl": null,
      "stepOrder": 1
    }
  ]
}
```

---

## 10. Bagian Inti: Halaman AR

### 10.1 File yang terlibat

| File | Baris | Tanggung jawab |
|---|---|---|
| `public/learn/ar.html` | 1.583 | Halaman AR utama: UI, kamera, model, klik, gesture, popup, audio, cache. |
| `public/learn/stage-models.js` | 525 | Hub diorama: deteksi metode/tahap, registry builder, tampil/sembunyi model tahap, CTA. |
| `public/learn/stages/agile/*.js` | 91–125 | 7 builder diorama Agile. |
| `public/learn/stages/waterfall/*.js` | 89–128 | 5 builder diorama Waterfall. |
| `public/learn/stages/rad/*.js` | 111–341 | 4 builder diorama RAD. |
| `public/markers/targets.mind` | ±0,99 MB | File marker hasil kompilasi MindAR. |

Urutan pemuatan script di `ar.html` **penting**:

```text
baris 385-401:
  stage-models.js
  stages/agile/plan.js
  stages/agile/design.js
  ... (16 file)
baris 403-1581:
  script inline utama
```

`stage-models.js` harus dimuat **sebelum** file builder, karena file builder mengisi registry `STAGE_BUILDERS`. Script inline utama harus dimuat **setelah** semuanya.

### 10.2 Alur lengkap dari scan sampai audio

```text
1. Pengguna membuka /learn/ar.html?method=agile
        |
2. Layar awal "Siap Scan Marker AR?"
   Pengguna klik tombol mulai
        |
3. startAR()
   - cek HTTPS (kamera hanya jalan di HTTPS/localhost)
   - panggil MindAR: arSystem.start()
        |
4. Browser minta izin kamera
        |
5. MindAR memindai marker di public/markers/targets.mind
        |
6. Marker terdeteksi -> event "targetFound"
   - isTracking = true
   - model dimuat: loadModelFromCache(modelPath)
        |
7. Model 3D utama tampil di atas marker
        |
8. Pengguna mengetuk bagian model
   - findStageNameAt() melakukan raycast
   - resolveMeshName() mencari nama mesh
        |
9. Nama mesh dicocokkan ke stepsData (dari API)
   - tidak ada -> pesan "mesh belum ada di data admin"
   - ada -> highlight hijau + showStageModel()
        |
10. showStageModel()
    a. stageModelUrl ada? -> muat GLB tahap
    b. tidak -> builder hardcode sesuai metode/tahap
    c. tidak ada keduanya -> langsung openPopup()
        |
11. Model utama disembunyikan, diorama tahap tampil
    Tombol "📋 Lihat Penjelasan" muncul
        |
12. Pengguna klik tombol
    openPopup(step)
        |
13. Popup bottom-sheet tampil:
    - judul
    - deskripsi
    - konten
    - tombol audio
        |
14. Audio:
    a. audioUrl ada -> playAudioFile()
    b. kosong/gagal -> playTTS()
        |
15. Pengguna menutup popup:
    - geser ke bawah / klik Tutup / klik backdrop
    - popup hilang, diorama TETAP tampil
        |
16. Pengguna klik "✕" di tombol aksi
    -> backToMainModel()
    -> model utama kembali tampil
```

### 10.3 Fungsi penting di `ar.html`

#### Konfigurasi dan pemuatan data

| Baris | Fungsi | Tugas |
|---|---|---|
| 405–417 | — | Membaca `?method=`, menyiapkan `methodCfg`, `stepsData`, state. |
| 429 | `applyTargetIndex(idx)` | Memaksa MindAR memakai target marker tertentu. |
| 453 | `loadFromDB()` | `fetch /api/methods/by-slug/<slug>` (timeout 5 detik), mengisi `methodCfg` + `stepsData`. |
| 506 | `preloadModel(url)` | Pre-cache model (saat ini tidak dipanggil di AR; preload dilakukan dari `MethodCard`). |
| 584 | `loadModelFromCache(url)` | Cek Cache API `ar-models-v1` → jika ada, muat instan; jika tidak, fetch. |
| 658 | `startAR()` | Cek HTTPS, mulai MindAR. |
| 725 | `loadModelWithProgress(url)` | Muat GLB dengan overlay progres. |

#### Interaksi 3D

| Baris | Fungsi | Tugas |
|---|---|---|
| 787 | `getCameras()` | Mengambil kamera A-Frame untuk raycast. |
| 803 | `resolveMeshName(obj)` | Mencari nama mesh; naik ke parent jika perlu; prioritaskan yang ada di `stepsData`. |
| 819 | `highlightStage(stageName)` | Membuat mesh berkedip hijau sebentar. |
| 842 | `findStageNameAt(x, y, camera)` | Raycast dari titik klik; fallback ke bounding sphere terdekat. |
| 905 | `handleClick(x, y)` | Logika klik: cari mesh → cocokkan data → tampilkan diorama/popup. |
| 979–1063 | gesture | Deteksi tap, rotasi satu jari, pinch zoom, geser dua jari. |
| 1075 | `resetView()` | Mengembalikan rotasi/zoom/posisi ke default. |
| 1084 | `normalizeModel()` | Menormalkan ukuran model utama agar konsisten. |
| 1125 | `animateModel()` | Loop animasi smoothing (lerp + inertia). |
| 1150 | `setupGestures()` | Memasang event pointer/touch/mouse. |
| 1211 | `updateClickHint()` | Menampilkan/menyembunyikan petunjuk "ketuk model". |

#### Popup, tombol kembali, dan sheet

| Baris | Fungsi | Tugas |
|---|---|---|
| 1220 | `backToMainModel()` | Tutup popup, hentikan audio, sembunyikan diorama, tampilkan model utama. |
| 1234 | `handleTopBack(e)` | Jika tahap/popup terbuka → kembali ke model utama; jika tidak → navigasi biasa. |
| 1243 | `openPopup(step)` | Isi dan tampilkan popup. |
| 1258 | `closePopup()` | Tutup popup saja; diorama tetap. |
| 1271 | `setupPopupSheetDrag()` | Gestur geser bottom-sheet (turun untuk menutup). |

#### Audio

| Baris | Fungsi | Tugas |
|---|---|---|
| 1345 | `getIndonesianVoice()` | Memilih suara TTS Indonesia jika tersedia. |
| 1351 | `resetAudioButtons()` | Mengembalikan label tombol audio. |
| 1356 | `playTTS()` | Membacakan teks dengan SpeechSynthesis. |
| 1380 | `playAudioFile(url)` | Memutar file audio admin; gagal → fallback TTS. |
| 1403 | `toggleAudio()` | Play/pause audio file atau TTS. |
| 1438 | `stopAudio()` | Hentikan semua audio. |

#### Inisialisasi dan marker

| Baris | Fungsi | Tugas |
|---|---|---|
| 1450 | `init()` | Memasang semua event listener, memuat data, menyiapkan AR. |
| 1481 | `patchTargetFreeze()` | Membekukan pose terakhir saat marker hilang agar model tidak ikut hilang. |

### 10.4 Fungsi penting di `stage-models.js`

| Baris | Fungsi | Tugas |
|---|---|---|
| 37–38 | `stageToken`, `stageStep` | Token pembatalan async + menyimpan tahap yang aktif. |
| 41–52 | `showStageCTA()`, `hideStageCTA()`, `openDetailFromStage()` | Tombol "Lihat Penjelasan" dan aksinya. |
| 54 | `detectStageType(meshName)` | Menentukan tahap dari nama mesh (dengan urutan regex yang penting). |
| 83 | `detectMethod(meshName)` | Menentukan metode dari prefix `WF_`, `AG_`, `RAD_`. |
| 91–116 | `stageEntity()`, `stageBox()`, `stageWrap()` | Helper pembuat objek A-Frame; `stageWrap` membuat alas diorama **tanpa rotasi otomatis**. |
| 122 | `stageKit()` | "Kotak alat" bersama: papan, orang, gedung, kendaraan, callout, dll. |
| 420 | `STAGE_BUILDERS` | Registry `"<metode>/<tahap>"` yang diisi 16 file builder. |
| 423 | `hideStageModel()` | Hapus diorama, tampilkan model utama, sembunyikan CTA. |
| 437 | `activateStageSwap()` | Tukar model utama → diorama, reset view. |
| 444 | `fitStageGltf(el)` | Menormalkan ukuran GLB tahap agar pas marker. |
| 479 | `showStageModel(step, meshName)` | Titik masuk: pilih GLB / builder / popup. |

### 10.5 16 builder diorama

| Metode | File | Key builder | Isi diorama | Baris | Mesh pemicu |
|---|---|---|---|---|---|
| Waterfall | `requirements-analysis.js` | `waterfall/requirements-analysis` | Requirement Gathering, Feasibility Study, SRS | 89 | `WF_REQUIREMENT` |
| Waterfall | `design.js` | `waterfall/design` | System Architecture, Database Design, UI Design | 128 | `WF_DESIGN` |
| Waterfall | `development.js` | `waterfall/development` | Coding, Module Development, Integration | 99 | `WF_DEVELOPMENT` |
| Waterfall | `testing.js` | `waterfall/testing` | Test Case, Bug Reporting, System Testing | 94 | `WF_TEST` |
| Waterfall | `maintenance.js` | `waterfall/maintenance` | Bug Fixing, Updates, User Support | 126 | `WF_MAINTENANCE` |
| Agile | `plan.js` | `agile/plan` | Product Backlog, Prioritization, Stakeholder Meeting | 91 | `AG_PLAN` |
| Agile | `design.js` | `agile/design` | Wireframe, UI/UX Design, System Architecture | 110 | `AG_DESIGN` |
| Agile | `develop.js` | `agile/develop` | Coding, Version Control, Collaboration | 112 | `AG_DEVELOP` |
| Agile | `test.js` | `agile/test` | Unit Test, Bug Fixing, Quality Assurance | 96 | `AG_TEST` |
| Agile | `deploy.js` | `agile/deploy` | Staging Environment, Release Build, Cloud Server | 99 | `AG_DEPLOY` |
| Agile | `review.js` | `agile/review` | Demo, Feedback, Improvement Plan | 96 | `AG_REVIEW` |
| Agile | `launch.js` | `agile/launch` | Release, User Adoption, Monitoring | 125 | `AG_LAUNCH` |
| RAD | `requirements-planning.js` | `rad/requirements-planning` | Problem Identification, Scope, User Requirements, Approval | 112 | `RAD_REQUIREMENT` |
| RAD | `user-design.js` | `rad/user-design` | UI/UX, Mockup, Database Design, Architecture | 341 | `RAD_DESIGN` |
| RAD | `construction.js` | `rad/construction` | Coding, Integration, Testing, Feedback | 111 | `RAD_DEVELOPMENT` |
| RAD | `cutover.js` | `rad/cutover` | Data Conversion, Final Testing, Training, Go Live | 123 | `RAD_IMPLEMENTATION` |

**Anatomi satu builder:**

```js
// public/learn/stages/waterfall/requirements-analysis.js
STAGE_BUILDERS["waterfall/requirements-analysis"] = function () {
    var K = stageKit();                       // ambil kotak alat bersama
    var items = K.items;                      // daftar objek diorama

    K.platform();                             // alas diorama

    var A = K.frame(-0.35, -0.36, -0.16, 8); // satu zona
    K.board(A, 0.2, 0.15, { htxt: "NOTES" });
    K.person(A, -0.15, 0.05, { point: true });
    K.callout("Requirement Gathering");

    return stageWrap(items);                  // bungkus + alas
};
```

Semua builder memakai pola yang sama, sehingga menambah/mengubah tahap tidak perlu menyentuh `ar.html`.

### 10.6 Gestur dan konstanta interaksi

| Konstanta | Nilai | Arti |
|---|---|---|
| `FIT_SIZE` | `1.0` | Panjang sisi terbesar model = 1× lebar marker. |
| `ROT_SENS` | `0.010` | Sensitivitas rotasi per pixel. |
| `ROT_X_MIN` | `-0.45` rad | Batas lihat dari bawah (± -26°). |
| `ROT_X_MAX` | `0.90` rad | Batas lihat dari atas (± +52°). |
| `ZOOM_MIN` / `ZOOM_MAX` | `0.4` / `3.5` | Batas zoom. |
| `PAN_SPEED` | `0.003` | Kecepatan geser dua jari. |
| `PAN_LIMIT` | `1.5` | Batas geser dari tengah marker. |
| `LERP` | `0.2` | Kehalusan animasi (0–1). |
| `INERTIA_DECAY` | `0.92` | Penyusutan kecepatan setelah jari dilepas. |

**Gestur yang didukung:**

- **Tap** → pilih mesh (dibedakan dari drag dengan ambang 8 px).
- **Drag satu jari** → putar model (horizontal + vertikal terbatas).
- **Pinch dua jari** → zoom.
- **Geser dua jari** → pan/geser model.
- **Inertia** → model melanjutkan putaran sedikit setelah jari dilepas.

### 10.7 Perilaku popup (bottom sheet)

- Popup muncul dari bawah dengan `#popup-backdrop` + `#popup-wrap`.
- Drag handle ada di `#sheet-handle` dan header popup.
- Geser turun > 120 px **atau** fling cepat → tutup.
- Geser pendek/ke atas → kembali ke posisi semula (rubber-band maksimal -24 px).
- **Menutup popup tidak menghapus diorama.** Fungsi `closePopup()` hanya menyembunyikan popup dan menghentikan audio; `stageStep` tetap ada dan CTA muncul lagi.
- Untuk benar-benar kembali ke model utama: tombol **✕** pada CTA atau tombol **⬅ Kembali** di atas.

### 10.8 Perilaku tombol "⬅ Kembali" di atas

| Kondisi | Yang terjadi |
|---|---|
| Popup atau diorama tahap sedang terbuka | Kembali ke model utama 3D, **tetap di halaman AR**. |
| Sudah di model utama | Navigasi normal ke `/home/mulai-belajar`. |

Implementasi: `handleTopBack(event)` memanggil `event.preventDefault()` lalu `backToMainModel()` jika `stageStep || currentStep`.

### 10.9 Marker hilang dari kamera

Secara default, MindAR menyembunyikan target saat marker tidak terlihat. Di proyek ini perilaku itu **dipatch** oleh `patchTargetFreeze()`:

- Pose terakhir model **dibekukan**.
- Model, popup, dan tombol tetap terlihat serta bisa dipakai.
- Saat marker terlihat lagi, model kembali mengunci ke marker.

Ini penting untuk demo: pengguna tidak perlu memegang marker terus-menerus.

### 10.10 Audio: file admin vs TTS

Urutan prioritas di `toggleAudio()`:

```text
1. Jika audio file sedang diputar -> pause/play file
2. Jika TTS sedang berbicara     -> pause/resume TTS
3. Jika currentStep.audioUrl ada -> playAudioFile(audioUrl)
4. Jika tidak ada / gagal        -> playTTS()
```

`playAudioFile()` juga fallback ke TTS jika:

- file gagal dimuat (`onerror`), atau
- browser menolak `play()` (misalnya kebijakan autoplay).

TTS memilih suara Indonesia lewat `getIndonesianVoice()` bila tersedia.

### 10.11 Empat lapis cache/performa

| Lapis | Lokasi | Yang di-cache | Tujuan |
|---|---|---|---|
| 1. Cache halaman | `unstable_cache` di `app/home/mulai-belajar/page.tsx` | Daftar metode `published` (1 jam, tag `methods`) | Tidak query DB setiap buka halaman. |
| 2. Preload model | `MethodCard.tsx` | GLB di Cache API `ar-models-v1` saat kartu diklik | Unduh sekali dengan progres, lalu buka AR instan. |
| 3. Service worker | `app/sw.ts` | Aset PWA + `.glb` (cache-first) | Scan berikutnya cepat. |
| 4. Runtime AR | `loadModelFromCache()` di `ar.html` | Cek cache sebelum fetch | Model langsung tampil. |

Tambahan:

- `ModelPreloader.tsx` hanya mem-prefetch `targets.mind` (bukan semua GLB).
- Jika admin mengubah data, halaman daftar di-revalidate lewat `revalidateTag("methods")`; halaman AR mengambil data baru setiap kali dibuka.
- Jika model diganti di R2 dengan URL yang sama, cache browser mungkin masih menyimpan versi lama. Solusi: gunakan URL/versi baru atau bersihkan cache.

---

## 11. Alur Data (Siswa, Admin, AR)

### 11.1 Alur siswa

```text
Buka website
  -> splash
  -> /home
  -> /home/mulai-belajar
  -> pilih metode (klik kartu)
       -> cek cache model
       -> jika belum: unduh + progres + simpan cache
       -> buka /learn/ar.html?method=<slug>
  -> layar mulai -> izinkan kamera
  -> scan marker
  -> model 3D muncul
  -> ketuk bagian model
  -> diorama tahap + tombol "Lihat Penjelasan"
  -> baca popup + dengar audio
  -> tutup popup (diorama tetap)
  -> ✕ / Kembali ke model utama
```

### 11.2 Alur admin mengubah materi

```text
Login /admin/login
  -> dashboard
  -> /admin/steps
  -> tambah/edit tahap
       - pilih metode
       - isi meshName (harus sama dengan GLB)
       - isi judul, deskripsi, konten
       - upload audio (opsional)
       - isi stageModelUrl (opsional)
       - simpan
  -> data tersimpan di Turso
  -> pengguna membuka AR -> fetch data terbaru
```

### 11.3 Alur data AR

```text
ar.html
  |
  | GET /api/methods/by-slug/<slug>
  v
Next.js API
  |
  | Drizzle query
  v
Turso
  |
  | JSON: method + steps
  v
ar.html menyimpan stepsData[meshName] = step
  |
  | saat mesh diklik
  v
showStageModel(step, meshName)
  |
  +--> stageModelUrl -> GLB dari R2
  +--> builder -> public/learn/stages/*
  +--> popup -> teks + audio (Cloudinary / TTS)
```

---

## 12. Keamanan

### 12.1 Yang sudah diterapkan

| Aspek | Implementasi |
|---|---|
| **Login admin** | NextAuth Credentials + bcrypt hash (12 rounds). |
| **Session** | JWT; disimpan di cookie oleh NextAuth. |
| **Proteksi halaman** | `middleware.ts` menjaga semua `/admin/*`. |
| **Validasi input** | Zod untuk metode dan tahap. |
| **Validasi user** | Manual di `app/api/users/route.ts` (nama/email/password wajib, password minimal 6). |
| **SQL injection** | Drizzle memakai parameter binding, bukan string SQL mentah. |
| **XSS di popup AR** | Data dimasukkan dengan `textContent`, bukan `innerHTML`. |
| **Secret** | Disimpan di `.env.local` / environment Vercel, tidak di-commit. |
| **Upload audio** | Wajib login (`auth()`), tipe audio, maksimal 10 MB, folder khusus Cloudinary. |
| **Kamera** | Hanya aktif di HTTPS atau localhost. |

### 12.2 Catatan dan saran penguatan

1. **API mutasi belum mengecek session.** Middleware hanya melindungi halaman `/admin`. Sebaiknya tambahkan `const session = await auth(); if (!session) return 401` di `POST`/`PUT`/`DELETE` untuk methods, steps, users.
2. **Rate limiting** belum ada. Untuk produksi publik, pertimbangkan rate limit di endpoint API.
3. **CSP/header keamanan** bisa ditambahkan di `next.config.ts`.
4. **Upload preset Cloudinary** sebaiknya dibatasi (folder, format, ukuran) agar tidak disalahgunakan.
5. **Password default** saat seed (`admin123`) harus diganti sebelum produksi.

---

## 13. Environment Variable dan Cara Menjalankan

### 13.1 Variabel yang dibaca kode

| Variable | Wajib? | Fungsi |
|---|---|---|
| `TURSO_DATABASE_URL` | Ya | URL database Turso (atau `file:local.db` untuk lokal). |
| `TURSO_AUTH_TOKEN` | Ya (kecuali lokal) | Token akses Turso. |
| `AUTH_SECRET` | Ya | Kunci acak untuk menandatangani JWT NextAuth. |
| `AUTH_URL` | Ya di produksi | URL aplikasi (misal `https://ar-sdlc.vercel.app`). |
| `CLOUDINARY_URL` | Untuk upload audio | Format `cloudinary://<api_key>:<api_secret>@<cloud_name>`. |
| `CLOUDINARY_UPLOAD_PRESET` | Opsional | Nama preset unsigned; dipakai lebih dulu bila tersedia. |

### 13.2 Membuat `.env.local`

```env
TURSO_DATABASE_URL=libsql://your-database-name-your-org.turso.io
TURSO_AUTH_TOKEN=your-turso-auth-token

AUTH_SECRET=random-string-minimal-32-karakter
AUTH_URL=http://localhost:3000

CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
CLOUDINARY_UPLOAD_PRESET=
```

Untuk development lokal tanpa Turso:

```env
TURSO_DATABASE_URL=file:local.db
TURSO_AUTH_TOKEN=
```

### 13.3 Perintah npm

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Jalankan development server (Turbopack). |
| `npm run build` | Build produksi. |
| `npm start` | Jalankan hasil build. |
| `npm run lint` | Cek ESLint. |
| `npm run db:generate` | Generate migration dari schema. |
| `npm run db:migrate` | Jalankan migration. |
| `npm run db:push` | Push schema langsung ke database (hati-hati). |
| `npm run db:seed` | Isi data contoh. |
| `npm run db:studio` | Buka Drizzle Studio. |

### 13.4 Catatan untuk menguji kamera di HP

- Kamera **hanya** berjalan di `https://` atau `localhost`/`127.0.0.1`.
- Membuka lewat `http://192.168.x.x` dari HP **akan ditolak** browser.
- Solusi: deploy ke Vercel, gunakan tunnel HTTPS (ngrok/cloudflared), atau uji di desktop dengan localhost.

---

## 14. Cara Membaca Kode untuk Pemula

Kalau baru pertama kali membuka proyek, ikuti urutan ini:

### 14.1 Urutan 1 — pahami data

1. `db/schema/methods.ts` — tabel metode.
2. `db/schema/steps.ts` — tabel tahap.
3. `db/schema/auth.ts` — user/session.
4. `schemas/index.ts` — aturan validasi.
5. `db/seed.ts` — contoh data.

Setelah ini, Anda tahu "bentuk data" proyek.

### 14.2 Urutan 2 — pahami API

1. `app/api/methods/route.ts` — GET/POST metode.
2. `app/api/methods/[id]/route.ts` — GET/PUT/DELETE.
3. `app/api/methods/by-slug/[slug]/route.ts` — data untuk AR.
4. `app/api/steps/route.ts` dan `[id]/route.ts` — tahap.
5. `app/api/users/route.ts` dan `[id]/route.ts` — user.
6. `app/api/upload/audio/route.ts` — upload audio.

Setelah ini, Anda tahu "cara data masuk/keluar".

### 14.3 Urutan 3 — pahami admin

1. `app/admin/methods/page.tsx` → `MethodsTable.tsx`.
2. `app/admin/steps/page.tsx` → `StepsTable.tsx`.
3. `app/admin/users/page.tsx` → `UsersTable.tsx`.
4. `lib/auth.ts` dan `middleware.ts`.

Setelah ini, Anda bisa mengubah alur CRUD.

### 14.4 Urutan 4 — pahami AR

1. `app/learn/[slug]/page.tsx` — pintu masuk.
2. `public/learn/ar.html` — baca dari atas: CSS, HTML overlay, lalu script.
3. `public/learn/stage-models.js` — hub diorama.
4. Satu file builder, misal `public/learn/stages/agile/plan.js`.
5. `public/learn/stages/rad/user-design.js` — contoh builder paling lengkap (341 baris).

**Tips membaca `ar.html`:**

- Baris 1–300: head, CSS, HTML overlay (start screen, popup, tombol).
- Baris 300–402: scene A-Frame + daftar script.
- Baris 403–500: konfigurasi + load data.
- Baris 500–780: model + kamera + mulai AR.
- Baris 780–1200: klik + gesture + animasi.
- Baris 1200–1450: popup + audio.
- Baris 1450–1583: init + marker freeze.

### 14.5 Jalur cepat 30 menit

1. Baca `README.md` bagian arsitektur + database.
2. Buka `db/schema/methods.ts` + `steps.ts`.
3. Buka `app/api/methods/by-slug/[slug]/route.ts`.
4. Buka `public/learn/ar.html` bagian `handleClick()` dan `init()`.
5. Buka `public/learn/stage-models.js` bagian `showStageModel()`.
6. Buka satu builder.
7. Buka `StepsTable.tsx` bagian `handleSave()` + upload audio.

---

## 15. Skenario Demo untuk Sidang

Durasi yang disarankan: **7–10 menit**.

### Persiapan

- Marker sudah dicetak (Waterfall, Agile, RAD sesuai `targets.mind`).
- HP dengan kamera + browser (Chrome/Safari).
- Aplikasi sudah di-deploy HTTPS.
- Audio sudah diunggah untuk minimal satu tahap.
- Data tahap sudah benar (mesh name cocok).
- Kuota internet cukup untuk unduhan model pertama.

### Urutan demo

| Menit | Yang ditunjukkan | File/konsep yang dijelaskan |
|---|---|---|
| 0:00 | Splash + menu | Next.js App Router, React. |
| 0:30 | Daftar metode | Data dari Turso, hanya `published`, cache 1 jam. |
| 1:00 | Klik Agile | Preload model + progress + Cache API. |
| 1:30 | Scan marker | MindAR image tracking, `targetIndex`. |
| 2:30 | Model 3D muncul | A-Frame + Three.js + GLB. |
| 3:00 | Ketuk tahap | Raycast, `meshName`, `stepsData`. |
| 3:30 | Diorama tahap | 16 builder, prioritas `stageModelUrl` → builder → popup. |
| 4:30 | Klik "Lihat Penjelasan" | Popup bottom-sheet, data dari database. |
| 5:00 | Putar audio | Cloudinary → fallback TTS. |
| 5:30 | Geser popup turun | Diorama tetap, `closePopup()`. |
| 6:00 | Klik ✕ / Kembali | `backToMainModel()`, tetap di halaman AR. |
| 6:30 | Jauhkan marker | `patchTargetFreeze()`, model tetap. |
| 7:00 | Buka admin | Login NextAuth, middleware. |
| 7:30 | Tambah/edit tahap | Zod, Drizzle, audio upload. |
| 8:30 | Buka AR lagi | Data terbaru, cache. |

### Kalimat singkat untuk menjelaskan arsitektur

> "Aplikasi ini memisahkan aset statis dan konten dinamis. Model 3D dan marker adalah aset statis yang di-host di storage/CDN. Teks, audio, dan URL model tahap disimpan di database Turso. Halaman AR sengaja dibuat HTML statis karena A-Frame dan MindAR mengelola DOM dan render loop sendiri; kalau dipaksa di dalam React, scene 3D rawan rusak. Halaman React tetap dipakai untuk UI publik dan panel admin."

---

## 16. FAQ Teknis

### 16.1 Kenapa AR-nya HTML, bukan React?

Karena A-Frame/MindAR dan React sama-sama mengatur DOM dan lifecycle. Konfliknya bisa membuat scene 3D rusak, dobel, atau bocor memori. HTML statis memberi kontrol penuh dan performa lebih stabil. Detail ada di [Bagian 3.3](#33-kenapa-halaman-ar-tidak-dibuat-penuh-dengan-react).

### 16.2 Apa bedanya A-Frame dan Three.js?

- **Three.js** = mesin 3D low-level (renderer, kamera, objek, matematika).
- **A-Frame** = lapisan deklaratif di atas Three.js, memakai tag HTML.

Di proyek ini A-Frame menyusun scene, Three.js dipakai untuk raycast dan perhitungan.

### 16.3 Apa itu MindAR?

Library image tracking yang membaca marker dan mengunci posisi model 3D. Tanpa MindAR, model tidak tahu harus muncul di mana.

### 16.4 Kenapa memakai marker, bukan SLAM?

Marker lebih stabil, ringan, dan mudah diuji untuk media pembelajaran. SLAM (tanpa marker) lebih kompleks, lebih berat, dan kurang konsisten di HP kelas menengah.

### 16.5 Kenapa GLB tidak disimpan di database?

Karena GLB berukuran besar (bisa puluhan MB) dan tidak cocok untuk kolom database. Database hanya menyimpan URL. File di-host di R2/CDN.

### 16.6 Kenapa `meshName` harus huruf besar dan unik?

Karena nama itu harus **sama persis** dengan nama mesh di file GLB. Aturan Zod `^[A-Z0-9_]+$` mencegah salah ketik spasi/huruf kecil. Jika berbeda, mesh tidak akan menemukan data.

### 16.7 Kenapa ada 16 file builder?

Karena setiap metode punya tahap berbeda:

- Waterfall 5
- Agile 7
- RAD 4

Total 16. Memisahkan per file membuat kode mudah dicari dan diubah tanpa menyentuh file lain.

### 16.8 Kenapa audio di Cloudinary, bukan di server?

Karena upload audio bisa 10 MB, sedangkan Vercel membatasi body request sekitar 4,5 MB. Cloudinary juga memberi CDN dan penyimpanan khusus media.

### 16.9 Kenapa model tidak hilang saat marker keluar kamera?

Karena `patchTargetFreeze()` membekukan pose terakhir. Ini fitur yang diminta untuk kenyamanan demo.

### 16.10 Kenapa kamera tidak jalan di HP?

Kemungkinan besar halaman dibuka lewat `http://` (bukan HTTPS). Browser memblokir kamera di koneksi tidak aman. Gunakan Vercel/ngrok/localhost.

### 16.11 Kenapa data yang saya ubah di admin belum muncul di AR?

- Pastikan klik **Simpan**.
- Pastikan `status` metode `published` (untuk daftar publik).
- Halaman AR mengambil data saat dibuka; coba muat ulang.
- Jika model diganti dengan URL sama, cache browser bisa menyimpan versi lama.

### 16.12 Apa bedanya `markerPath` dan `mindTargetIndex`?

- `markerPath` = metadata path gambar marker (tidak dipakai langsung oleh runtime AR).
- `mindTargetIndex` = nomor target di dalam `targets.mind` yang benar-benar dipakai.

### 16.13 Apakah aplikasi bisa offline?

Tidak sepenuhnya. Service worker meng-cache aset dan model, tetapi data materi tetap diambil dari API/database. Untuk pengalaman penuh offline, perlu strategi cache data tambahan.

### 16.14 Apakah kuis sudah ada?

Belum. Tabel `quizzes` sudah ada di schema, tetapi belum ada UI/API yang memakainya. Ini rencana pengembangan.

### 16.15 Kenapa ada dua `ar.html`?

- `public/learn/ar.html` = **yang aktif**.
- `app/learn/ar.html` = prototipe lama "AR BumDes", **tidak dipakai**. Jangan diedit.

### 16.16 Kenapa ada folder `components/ar` kalau tidak dipakai?

Itu sisa percobaan React AR (ARViewer + StepPopup). Tidak diimpor halaman produksi. Bisa diarsipkan/dihapus di masa depan setelah dipastikan tidak dibutuhkan.

---

## 17. Kode Lama / Tidak Dipakai (Jangan Diedit)

| File | Status | Keterangan |
|---|---|---|
| `app/learn/ar.html` | **Stale** | Prototipe "AR BumDes" 413 baris, model lokal, tanpa API. Bukan halaman aktif. |
| `app/learn/[slug]/ScanPage.tsx` | **Tidak dipakai** | Komponen scan React lama; tidak ada importer. |
| `components/ar/ARViewer.tsx` | **Tidak dipakai** | Versi React dari AR engine. |
| `components/ar/StepPopup.tsx` | **Tidak dipakai** | Popup React lama. |
| `stores/ar-store.ts` | **Tidak dipakai** | Zustand untuk AR React lama. |
| `db/schema/quizzes.ts` | **Belum dipakai** | Schema kuis untuk masa depan. |
| `public/models/agile-2.glb` | **Arsip** | Model lokal lama; produksi memakai URL R2. |
| `public/markers/targets3.mind`, `targets4.mind` | **Arsip** | Marker versi lain; runtime memakai `targets.mind`. |

**Aturan aman:** sebelum menghapus file "tidak dipakai", cari dulu dengan `grep`/pencarian global apakah ada importer. Jangan hapus hanya karena namanya mirip.

---

## 18. Cheat Sheet — "Saya Mau Ubah X, Buka File Apa?"

| Kebutuhan | File / lokasi |
|---|---|
| Ubah teks judul/deskripsi/materi tahap | Panel admin `/admin/steps` → tabel `method_steps`. |
| Tambah metode baru | Panel admin `/admin/methods` → `sdlc_methods`. |
| Ubah model utama 3D | `modelPath` di admin → file GLB di R2. |
| Ubah marker/index marker | `mindTargetIndex` di admin + `public/markers/targets.mind`. |
| Ubah tampilan diorama tahap | File di `public/learn/stages/<metode>/<tahap>.js`. |
| Ubah daftar/label diorama | File builder terkait + `docs/Rancangan_Isi_Model_3D_Tahapan_SDLC.docx`. |
| Ubah warna/tombol/popup AR | CSS/HTML di `public/learn/ar.html` (baris 1–300). |
| Ubah perilaku klik mesh | `handleClick()` di `ar.html` (baris 905). |
| Ubah logika pilih model tahap | `showStageModel()` di `stage-models.js` (baris 479). |
| Ubah audio/TTS | `toggleAudio()`, `playAudioFile()`, `playTTS()` di `ar.html`. |
| Ubah batas zoom/rotasi | Konstanta di `ar.html` baris 948–958. |
| Ubah popup sheet | `setupPopupSheetDrag()` baris 1271. |
| Ubah tombol kembali atas | `handleTopBack()` baris 1234. |
| Ubah cache halaman metode | `getPublishedMethods` di `app/home/mulai-belajar/page.tsx`. |
| Ubah cache model | `MethodCard.tsx` + `app/sw.ts` + `loadModelFromCache()`. |
| Ubah validasi input | `schemas/index.ts`. |
| Ubah login/auth | `lib/auth.ts` + `middleware.ts`. |
| Ubah upload audio | `app/api/upload/audio/route.ts` + `StepsTable.tsx`. |
| Ubah tampilan admin | `components/admin/*` + `components/ui/*`. |
| Ubah struktur database | `db/schema/*.ts` → `npm run db:generate` → `npm run db:migrate`. |
| Deploy | Push ke Git → Vercel (env di dashboard Vercel). |

---

## 19. Ringkasan Satu Halaman untuk Sidang

**Apa yang dibangun:**
Website pembelajaran SDLC berbasis WebAR. Pengguna memindai marker, melihat model 3D, mengetuk tahap, melihat diorama, membaca materi, dan mendengar audio.

**Arsitektur:**
Next.js menangani halaman publik, panel admin, dan API. Database Turso menyimpan konten dinamis. Model GLB dan audio disimpan di storage/CDN. Halaman AR berupa HTML statis dengan A-Frame + MindAR + Three.js.

**Kenapa HTML statis untuk AR:**
A-Frame/MindAR mengelola DOM dan render loop sendiri. React juga mengelola DOM. Menyatukan keduanya berisiko konflik lifecycle, scene rusak, dan memory leak. HTML statis memberi kontrol penuh, performa stabil, dan pembersihan otomatis saat halaman ditutup.

**Bagian kode utama:**

- `public/learn/ar.html` — mesin AR + UI + gesture + popup + audio.
- `public/learn/stage-models.js` — hub diorama.
- `public/learn/stages/**` — 16 builder tahap.
- `app/admin/**` — CRUD.
- `app/api/**` — API JSON.
- `db/schema/**` — struktur database.

**Jembatan 3D ↔ data:**

- `meshName` → menghubungkan mesh GLB ke baris `method_steps`.
- `mindTargetIndex` → menghubungkan metode ke marker.
- `stageModelUrl` → model tahap opsional.

**Nilai kebaruan:**
Media pembelajaran SDLC yang interaktif, visual, dapat dijalankan di browser tanpa instalasi, dengan konten yang dapat dikelola admin tanpa mengubah kode 3D.

---

*Dokumen ini melengkapi `README.md`. Untuk detail instalasi, daftar dependency, dan tabel referensi yang lebih panjang, lihat `README.md`. Untuk detail perilaku AR, lihat `docs/AR_SYSTEM.md`; untuk arsitektur, lihat `docs/ARCHITECTURE.md`.*
