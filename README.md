# AR SDLC Learning Media

> **Media Pembelajaran Interaktif Software Development Life Cycle (SDLC) menggunakan Augmented Reality**

Aplikasi WebAR yang memungkinkan pengguna memindai marker AR untuk melihat model 3D SDLC, mengetuk bagian model untuk penjelasan detail, dan mendengar audio materi — file audio unggahan admin bila tersedia, atau Text-to-Speech (TTS) bawaan browser sebagai cadangan. Dibangun dengan Next.js, MindAR, A-Frame, dan Three.js.

> 📘 **Baru mengenal proyek ini?** Baca **[dokumentasi_teknis.md](./dokumentasi_teknis.md)** — penjelasan lengkap dengan bahasa sederhana: peta kode, letak CRUD, alasan pemilihan teknologi, dan istilah teknis (A-Frame, Three.js, MindAR, GLB, mesh, dll).

---

## Daftar Isi

- [Dokumentasi Teknis Ramah Pemula](./dokumentasi_teknis.md)
- [Tech Stack &amp; Alasan](#tech-stack--alasan)
- [Arsitektur](#arsitektur)
- [Kenapa Menggunakan Static HTML (bukan Next.js Component)?](#kenapa-menggunakan-static-html-bukan-nextjs-component)
- [Database](#database)
- [Alur Pengguna](#alur-pengguna)
- [AR Engine Detail](#ar-engine-detail)
- [Model 3D Tahapan (Stage Model)](#model-3d-tahapan-stage-model)
- [Caching Strategy](#caching-strategy)
- [Struktur Proyek](#struktur-proyek)
- [Peta Lengkap File &amp; Hubungan Antar-File](#peta-lengkap-file--hubungan-antar-file)
- [Peta Tampilan ke File](#peta-tampilan-ke-file)
- [Peta Fungsi ke File](#peta-fungsi-ke-file)
- [Glosarium Istilah](#glosarium-istilah)
- [Environment Variables](#environment-variables)
- [Instalasi &amp; Setup](#instalasi--setup)
- [Deploy ke Vercel](#deploy-ke-vercel)
- [API Endpoints](#api-endpoints)
- [Admin Panel](#admin-panel)
- [Troubleshooting](#troubleshooting)

---

## Tech Stack & Alasan

| Teknologi                 | Versi         | Alasan                                                                                                                                                                                                                                                                                                   |
| ------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Next.js**         | 16.2.12       | Framework React full-stack dengan App Router, SSR, dan API routes. Dipilih karena performa SSR yang baik, ecosystem yang mature, dan deploy ke Vercel yang seamless.                                                                                                                                     |
| **React**           | 19.2.4        | Library UI declarative. Digunakan untuk halaman web (home, admin, dll).**TIDAK** digunakan di halaman AR — lihat [penjelasan](#kenapa-menggunakan-static-html-bukan-nextjs-component).                                                                                                             |
| **MindAR**          | 1.2.5         | Library AR berbasis image tracking yang berjalan di browser (WebAR). Dipilih karena gratis, open-source, tidak perlu aplikasi native, dan mendukung multiple markers. Alternatif: AR.js (kurang stabil), 8thWall (berbayar).                                                                             |
| **A-Frame**         | 1.6.0         | Framework WebVR/WebAR declarative di atas Three.js. Dipilih karena integrasi native dengan MindAR, deklaratif (HTML-like), dan sudah handle rendering 3D + kamera.                                                                                                                                       |
| **Three.js**        | (via A-Frame) | Library 3D low-level. Tidak digunakan langsung, tapi diakses via`AFRAME.THREE` untuk raycaster, vector math, dan manipulasi mesh di `ar.html`.                                                                                                                                                       |
| **Turso (LibSQL)**  | -             | Database SQLite edge-compatible. Dipilih karena: (1) gratis untuk tier awal, (2) latensi rendah (replica di edge), (3) kompatibel dengan SQLite sehingga bisa dev lokal, (4) Drizzle ORM support native. Alternatif: PlanetScale (MySQL, lebih berat), Supabase (Postgres, overkill untuk use case ini). |
| **Drizzle ORM**     | 0.45.2        | TypeScript ORM type-safe untuk SQL. Dipilih karena: (1) type inference otomatis dari schema, (2) lightweight (no runtime overhead), (3) SQLite/Turso support, (4) migration tool built-in. Alternatif: Prisma (heavier, SQLite support terbatas).                                                        |
| **NextAuth v5**     | beta.32       | Authentication untuk admin panel. Dipilih karena integrasi native dengan Next.js App Router, mendukung Credentials provider (email/password), dan JWT strategy yang cocok untuk edge deployment.                                                                                                         |
| **Serwist (PWA)**   | 9.5.12        | Service worker library untuk Next.js. Dipilih untuk: (1) offline capability, (2) caching model 3D agar tidak download ulang, (3) integrasi dengan Next.js build. Alternatif: Workbox (manual setup, tidak Next.js-native).                                                                               |
| **Tailwind CSS v4** | 4.x           | Utility-first CSS. Dipilih untuk styling yang cepat, consistent design system, dan dark mode support.                                                                                                                                                                                                    |
| **shadcn/ui**       | 4.15.0        | Component library berbasis Radix/Tailwind. Dipilih karena: (1) copy-paste (bukan npm dependency yang terkunci), (2) fully customizable, (3) mendukung Base UI React.                                                                                                                                     |
| **Cloudflare R2**   | -             | Object storage untuk hosting file GLB model 3D. Dipilih karena: (1) gratis 10GB storage, (2) tidak ada egress fee, (3) cepat (CDN global), (4) S3-compatible API.                                                                                                                                        |

---

## Arsitektur

```
┌─────────────────────────────────────────────────────────────┐
│                    VERCEL (Edge + Serverless)                │
│                                                              │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌─────────┐ │
│  │ Next.js  │   │ Next.js  │   │ Next.js  │   │ Static  │ │
│  │  Pages   │   │   API    │   │  Auth    │   │  HTML   │ │
│  │ (SSR/SSG)│   │ Routes   │   │ NextAuth │   │ ar.html │ │
│  └──────────┘   └──────────┘   └──────────┘   └─────────┘ │
│       │              │                              │       │
│       └──────────────┼──────────────────────────────┘       │
│                      │                                       │
│              ┌───────┴───────┐                               │
│              │  Turso SQLite │                               │
│              │  (Edge Replicas)│                              │
│              └───────────────┘                               │
└─────────────────────────────────────────────────────────────┘
         │                              │
         │  Service Worker (SW)         │  Model 3D (.glb)
         │  Cache: app shell,          │  Source: Cloudflare R2
         │  API responses              │  Cache: SW CacheFirst
         │                             │
    ┌────┴────┐                  ┌─────┴─────┐
    │ Browser │                  │ R2 Bucket  │
    │ (User)  │                  │ models/    │
    └─────────┘                  └───────────┘
```

### Komunikasi Data

1. **Next.js Pages** ↔ **Turso** (via Drizzle ORM, server-side)
2. **API Routes** ↔ **Turso** (via Drizzle ORM, serverless functions)
3. **ar.html** → **API Routes** (fetch `/api/methods/by-slug/[slug]`)
4. **ar.html** → **R2/CDN** (download model `.glb`)
5. **Service Worker** intercepts `.glb` requests → cache-first strategy

---

## Kenapa Menggunakan Static HTML (bukan Next.js Component)?

Ini adalah **keputusan arsitektural terpenting** dalam proyek ini.

### Masalah

A-Frame dan MindAR membuat **custom elements** (`<a-scene>`, `<a-entity>`, dll) yang mengontrol DOM secara langsung. React (Next.js) juga mengontrol DOM. Ketika keduanya berjalan di elemen yang sama:

1. **DOM Conflict** — React akan overwrite/reconcile DOM nodes yang sudah di-setup A-Frame, menghancurkan scene 3D
2. **Lifecycle Mismatch** — A-Frame menginisialisasi scene di `connectedCallback()`, React bisa unmount/remount kapan saja (re-render, route change, strict mode double-mount)
3. **Memory Leak** — A-Frame scene tidak di-cleanup saat React unmount, menyebabkan WebGL context leak
4. **Event System Clash** — A-Frame menggunakan event emitter sendiri, React menggunakan SyntheticEvent — keduanya tidak kompatibel

### Solusi: Static HTML (`public/learn/ar.html`)

Dengan menempatkan AR experience sebagai **static HTML file** di `public/`:

- ✅ A-Frame punya **kontrol penuh** atas DOM — tidak ada React interference
- ✅ **Lifecycle terpisah** — AR scene hidup dan mati bersama halaman, bukan React component
- ✅ **Zero memory leak** — saat user navigasi keluar, halaman di-destroy seluruhnya
- ✅ **Performance optimal** — tidak ada React r	untime overhead di halaman AR
- ✅ **Service Worker tetap aktif** — SW bekerja di seluruh origin, termasuk static files

### Trade-off

- ❌ Tidak bisa menggunakan React components di halaman AR (tapi tidak dibutuhkan)
- ❌ Data harus di-fetch via API (bukan server-side props) — ditangani dengan `fetch()` ke API routes
- ❌ Routing manual — navigasi ke halaman AR menggunakan `<a href>` bukan `<Link>`

> **Catatan:** Percobaan menggunakan `<Link>` dari Next.js ke `ar.html` menyebabkan bug — Next.js client-side routing match ke `/learn/[slug]` route dan redirect ke `/learn/ar.html?method=ar.html` (slug salah). **Solusi:** gunakan `<a>` tag untuk navigasi ke halaman AR.

---

## Database

### Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────┐
│  sdlc_methods   │       │  method_steps   │
├─────────────────┤       ├─────────────────┤
│ id (PK, UUID)   │──┐    │ id (PK, UUID)   │
│ name            │  │    │ method_id (FK)  │
│ slug (UNIQUE)   │  └──<>│ mesh_name (UQ)  │
│ description     │       │ title           │
│ model_path      │       │ description     │
│ marker_path     │       │ content         │
│ status          │       │ image_url       │
│ sort_order      │       │ audio_url       │
│ mind_target_idx │       │ stage_model_url │
│ created_at      │       │ step_order      │
│ updated_at      │       │ created_at      │
│                 │       │ updated_at      │
└─────────────────┘       └─────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     users        │       │    sessions     │       │    accounts     │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK, UUID)   │──┐    │ id (PK, UUID)   │       │ id (PK, UUID)   │
│ name            │  │    │ user_id (FK)    │──<>   │ user_id (FK)    │
│ email (UNIQUE)  │  └──<>│ session_token   │       │ type            │
│ password_hash   │       │ expires_at      │       │ provider        │
│ role            │       └─────────────────┘       │ provider_acc_id│
│ created_at      │                                 └─────────────────┘
│ updated_at      │
└─────────────────┘
```

### Penjelasan Tabel

| Tabel            | Fungsi                                                                                                                                                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sdlc_methods` | Metode SDLC (Agile, Waterfall, RAD, dll). Menyimpan info, status (draft/published/archived), path ke model 3D dan marker AR, serta`mindTargetIndex` untuk mapping ke marker di file `.mind`.                            |
| `method_steps` | Tahapan dalam setiap metode.**`meshName`** adalah kunci yang menghubungkan data penjelasan dengan mesh 3D di file GLB. Ketika user mengetuk mesh, `meshName` di-lookup di tabel ini untuk mendapatkan penjelasan. Kolom opsional **`stageModelUrl`** menyimpan alamat GLB model 3D tahap (fitur stage model) — file GLB-nya sendiri tetap di R2, bukan di database. |
| `users`        | Admin users. Password di-hash dengan bcryptjs (12 rounds).                                                                                                                                                                  |
| `sessions`     | Session tokens untuk NextAuth.                                                                                                                                                                                              |
| `accounts`     | OAuth provider accounts (jika digunakan).                                                                                                                                                                                   |

### Koneksi: `meshName` ↔ GLB Mesh

Ini adalah **hubungan paling kritis** dalam arsitektur:

```
File GLB (3D Model)              Database (method_steps)
┌──────────────────┐             ┌──────────────────┐
│ Mesh: AG_PLAN    │────────────>│ meshName: AG_PLAN│ → title: "Requirement"
│ Mesh: AG_DESIGN  │────────────>│ meshName: AG_DESIGN│ → title: "Design"  
│ Mesh: AG_LAUNCH  │────────────>│ meshName: AG_LAUNCH│ → title: "Development"
│ Mesh: AG_DEPLOY  │────────────>│ meshName: AG_DEPLOY│ → title: "Deployment"
│ Mesh: AG_REVIEW  │────────────>│ meshName: AG_REVIEW│ → title: "Review"
└──────────────────┘             └──────────────────┘
```

- Nama mesh di GLB **harus sama persis** dengan `meshName` di database
- Jika tidak match, mesh bisa diklik tapi tidak ada penjelasan yang muncul
- Mesh names mengikuti konvensi: `[METODE]_[TAHAP]` (contoh: `AG_PLAN`, `WF_REQUIREMENT`)

---

## Alur Pengguna

```
/ (root)
  │
  ▼
/home ──── Halaman utama (hero + CTA)
  │
  ▼
/home/mulai-belajar ──── Pilih metode SDLC
  │                         │
  │                    ┌────┴────┐
  │                    │         │
  │              <a href>    <a href>
  │                    │         │
  │                    ▼         ▼
  │         /learn/ar.html?method=agile
  │         /learn/ar.html?method=waterfall
  │                    │
  │                    ▼
  │         ┌──────────────────────┐
  │         │   ar.html (static)   │
  │         │                      │
  │         │  1. fetch API → load │
  │         │     method + steps   │
  │         │  2. User klik        │
  │         │     "Mulai Kamera"   │
  │         │  3. MindAR scan      │
  │         │     marker           │
  │         │  4. Target found →   │
  │         │     download model   │
  │         │     dari R2/cache    │
  │         │  5. Model muncul →   │
  │         │     siap diketuk     │
  │         │  6. User ketuk mesh  │
  │         │     → model tahap    │
  │         │     → tombol aksi    │
  │         │     → popup detail   │
  │         │     → audio materi   │
  │         └──────────────────────┘
  │
/home/panduan ──── Halaman panduan

/admin/login ──── Login admin
/admin/methods ──── CRUD metode SDLC
/admin/steps ──── CRUD tahapan
/admin/users ──── CRUD users (halaman lama — tak lagi ada di menu)
```

---

## AR Engine Detail

### File: `public/learn/ar.html`

File ini adalah **inti aplikasi AR** (1583 baris) yang berisi sebagian besar logic AR. Logika model 3D tahap (stage model) dipecah jadi dua pendukung: **`public/learn/stage-models.js`** (525 baris, hub + `stageKit()` + registry) dan **`public/learn/stages/<metode>/<tahap>.js`** (16 file sesuai rancangan client: `rad/` 4 tahap, `agile/` 7 tahap, `waterfall/` 5 tahap). Ke-17 file itu dimuat lewat `<script>` berurutan (baris 385–401) sebelum script inline ar.html (baris 403–1581).

#### Komponen Utama

| Bagian                         | Fungsi                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------- |
| **MindAR Scene**         | `<a-scene mindar-image="...">` — inisialisasi AR engine dengan image tracking        |
| **Target Entity**        | `<a-entity mindar-image-target="targetIndex: N">` — menempelkan model ke marker ke-N |
| **Model Entity**         | `<a-entity id="model-entity" scale="0.35 0.35 0.35">` — container model 3D           |
| **Stage Entity**         | `<a-entity id="stage-entity" visible="false">` — model 3D tahap (stage model); menggantikan model utama saat mesh diklik, hilang saat mode tahap selesai |
| **Stage CTA**            | `<div id="stage-cta">` — tombol aksi **"📋 Lihat Penjelasan"** + **"✕"** (fixed, bottom 126px); popup baru terbuka saat tombol "📋 Lihat Penjelasan" diklik; **"✕"** → kembali ke model utama |
| **Petunjuk Klik**        | `<div id="click-hint">` — tulisan **"👆 Klik bagian tahapan di model ini untuk lihat penjelasan"** (fixed, atas). Tampil hanya saat model utama siap, hilang setelah tahap dipilih |
| **Loading Overlay**      | Progress bar saat download model                                                        |
| **Start Screen**         | Layar "Mulai Kamera" sebelum AR aktif                                                   |
| **Popup Detail**         | Modal penjelasan (*bottom sheet*, bisa digeser turun untuk menutup); tombol **"Tutup"** / backdrop / geser turun → menutup deskripsi saja, **diorama 3D tahap tetap terlihat** |
| **Audio**                | File audio unggahan admin (Cloudinary) — kalau kosong, fallback ke Text-to-Speech browser |

#### Flow Inisialisasi

```javascript
init()
  ├── 1. Pasang event listeners (AR scene events)
  │     ├── "arReady" → AR engine siap
  │     ├── "loaded" → setupGestures() (rotate, zoom, pinch)
  │     └── targetFound/targetLost → tracking state
  ├── 2. loadFromDB() [NON-BLOCKING, background]
  │     ├── fetch /api/methods/by-slug/{slug}
  │     ├── Update methodCfg (modelPath, targetIndex, name)
  │     ├── Build stepsData map (meshName → step data)
  │     └── Fallback ke hardcoded config jika timeout 5 detik
  └── 3. Register service worker
```

> **Penting:** `loadFromDB()` dijalankan **tanpa await** agar tidak mem-block event listener attachment. Jika scene A-Frame sudah "loaded" sebelum listener terpasang, gestures tidak akan berfungsi.

#### Gesture System

| Gesture              | Implementasi                   | Detail                                                     |
| -------------------- | ------------------------------ | ---------------------------------------------------------- |
| **Rotate**     | 1-finger drag                  | `rotation.y += dx * 0.025`, `rotation.x += dy * 0.025` |
| **Pinch Zoom** | 2-finger pinch                 | Scale clamp:`0.08` – `3.0`                            |
| **Tap**        | Pointer event + drag detection | Drag threshold:`8px` (di bawah = tap, di atas = drag)    |

#### Mesh Click Detection

1. **Raycaster** (primary) — Cast ray dari kamera ke titik klik, cari intersect mesh. Recursive (`intersectObjects(meshes, true)`).
2. **Bounding Sphere Fallback** — Jika raycaster gagal (model kecil/sudut aneh), project bounding sphere setiap mesh ke layar dan cari yang terdekat dengan klik.

```javascript
resolveMeshName(object)
  → traverse ke parent sampai nemu node yang punya .name
  → return name (e.g. "AG_PLAN")
  → lookup stepsData["AG_PLAN"]
  → showStageModel(step, name) → boolean
        true  → model tahap tampil + tombol aksi ("📋 Lihat Penjelasan" + "✕")
        false → popup terbuka langsung (tanpa model tahap)
  → klik "📋 Lihat Penjelasan" → popup + audio materi (file admin / TTS)
```

---

## Model 3D Tahapan (Stage Model)

### Apa itu Stage Model?

Saat pengguna memindai marker, yang muncul pertama adalah **model utama** — satu file
GLB per metode (mis. `waterfallD.glb`, `agileD.glb`, `RAD2.glb` di Cloudflare R2; URL
finalnya diatur dari admin) yang berisi seluruh tahapan metode itu.

Ketika salah satu bagian model diketuk, aplikasi **menyembunyikan model utama** dan
menampilkan **diorama khusus untuk tahap tersebut** di atas marker. Diorama itulah yang
disebut **stage model**.

```
Model utama (1 GLB per metode)          Stage model (1 diorama per tahap)
┌───────────────────────────┐           ┌───────────────────────────┐
│  WF_REQUIREMENT            │  diketuk  │  meja wawancara +          │
│  WF_DESIGN                 │  ───────▶ │  timbangan studi kelayakan │
│  WF_DEVELOPMENT            │           │  + dokumen SRS             │
│  WF_TEST                   │           │                           │
│  WF_MAINTENANCE            │           │  (dibangun dari kode,      │
└───────────────────────────┘           │   bukan file GLB)          │
                                        └───────────────────────────┘
```

### Kenapa filenya dipisah-pisah?

| Alasan | Penjelasan |
|---|---|
| **Mudah diedit** | Mau ubah diorama "Cutover"? Cukup buka `stages/rad/cutover.js`. Tahap lain tidak tersentuh. |
| **`ar.html` tidak membengkak** | Semua kode 16 diorama kalau digabung akan jadi ±1.900 baris tambahan di `ar.html`. |
| **Tidak ada duplikasi** | Bagian yang berulang (palet warna, platform, callout, ikon) disatukan di `stageKit()` — dipakai semua tahap. |
| **Satu tahap = satu file** | Memudahkan pengecekan/review per tahap sesuai dokumen rancangan klien. |
| **Bisa beda per metode** | Waterfall, Agile, dan RAD punya tahapan yang tidak sama, jadi tidak bisa dipaksa satu file generik. |

### Struktur file

```
public/learn/
├── stage-models.js                  ← HUB / mesin bersama (525 baris)
│     • detectMethod()   → WF_ / AG_ / RAD_
│     • detectStageType()→ nama tahap dari nama mesh
│     • stageKit()       → alat gambar diorama (dipakai 16 file)
│     • showStageModel() → memilih sumber model & menampilkannya
│     • hideStageModel() → kembali ke model utama
│     • tombol aksi "📋 Lihat Penjelasan" / "✕"
│
└── stages/
    ├── waterfall/                  5 file (sesuai tahapan Waterfall)
    │   ├── requirements-analysis.js
    │   ├── design.js
    │   ├── development.js
    │   ├── testing.js
    │   └── maintenance.js
    │
    ├── agile/                      7 file (sesuai tahapan Agile)
    │   ├── plan.js
    │   ├── design.js
    │   ├── develop.js
    │   ├── test.js
    │   ├── deploy.js
    │   ├── review.js
    │   └── launch.js
    │
    └── rad/                        4 file (sesuai tahapan RAD)
        ├── requirements-planning.js
        ├── user-design.js
        ├── construction.js
        └── cutover.js
```

**Total: 1 hub + 16 builder = 17 file**, dimuat `ar.html` lewat `<script>` berurutan
di baris **385–401** — semuanya **harus** dimuat sebelum script inline utama
(baris **403–1581**). Urutannya penting: hub mendeklarasikan `STAGE_BUILDERS`,
lalu 16 file mengisi registry itu.

### Daftar 16 file builder

Setiap file mendaftarkan dirinya dengan **key `<metode>/<tahap>`**:

| Metode | File | Key builder | Diorama berisi (label callout) | Baris | Mesh pemicu (nama di GLB) |
|---|---|---|---|---|---|
| Waterfall | `requirements-analysis.js` | `waterfall/requirements-analysis` | Requirement Gathering, Feasibility Study, SRS Document | 89 | `WF_REQUIREMENT` |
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
| RAD | `requirements-planning.js` | `rad/requirements-planning` | Problem Identification, Project Scope, User Requirements, Approval | 112 | `RAD_REQUIREMENT` |
| RAD | `user-design.js` | `rad/user-design` | UI/UX Design, Application Mockup, Database Design, System Architecture | 341 | `RAD_DESIGN` |
| RAD | `construction.js` | `rad/construction` | Coding, Integration, Testing, User Feedback | 111 | `RAD_DEVELOPMENT` |
| RAD | `cutover.js` | `rad/cutover` | Data Conversion, Final Testing, User Training, Go Live | 123 | `RAD_IMPLEMENTATION` |

> Pencocokan memakai pola kata, jadi variasi nama tetap kena: `WF_TEST`/`WF_TESTING` →
> `testing`, `AG_PLAN`/`AG_BACKLOG` → `plan`, `AG_LAUNCH`/`AG_RELEASE` → `launch`,
> `RAD_DEVELOPMENT`/`RAD_CONSTRUCTION` → `construction`. Kalau tahap tidak dikenali →
> aplikasi membuka popup teks biasa (tanpa diorama). Isi/label diorama mengikuti
> `docs/Rancangan_Isi_Model_3D_Tahapan_SDLC.docx`.

### Anatomi satu file builder

Semua builder memakai pola yang sama — inilah kenapa menambah/mengubah tahap tidak
rumit:

```javascript
// public/learn/stages/waterfall/requirements-analysis.js
STAGE_BUILDERS["waterfall/requirements-analysis"] = function () {
    var K = stageKit();                       // 1. ambil "kotak alat" bersama
    var items = K.items, B = K.B, W = K.W;    //    items = daftar objek diorama

    K.platform();                             // 2. alas diorama (ukuran sama semua tahap)

    var A = K.frame(-0.35, -0.36, -0.16, 8);  // 3. satu zona/tema = satu frame
    K.board(A, 0.2, 0.15, { htxt: "NOTES" });          //    isi zona: papan catatan
    K.person(A, -0.15, 0.05, { point: true });          //    orang yang sedang presentasi
    K.callout("Requirement Gathering",                  //    label + garis penunjuk
        -0.35, 0.12, -0.20, [-0.42, 0.02, -0.16]);
        //  ^ teks label   ^ posisi label (x,y,z)   ^ ujung panah

    return stageWrap(items);                  // 4. bungkus + platform dasar
};
```

Intinya: **satu file = satu fungsi** yang mengembalikan kumpulan objek 3D A-Frame.
Tidak ada logika AR di sini — semua urusan marker, gesture, raycast, dan popup tetap
di `ar.html`.

### Mesin bersama: `stage-models.js`

| Fungsi | Tugas |
|---|---|
| `detectMethod(meshName)` | Menebak metode dari nama mesh: `WF_…` → waterfall, `AG_…` → agile, `RAD_…` → rad |
| `detectStageType(meshName)` | Menerjemahkan nama mesh jadi nama tahap (mis. `WF_TEST` → `testing`) |
| `stageKit()` | Menyediakan palet warna + semua alat gambar diorama (lihat tabel di bawah) |
| `stageWrap(children)` | Membungkus diorama + alas dasar. **Statis** — tidak ada putar otomatis; model hanya bergerak lewat gesture pengguna |
| `showStageModel(step, meshName)` | Titik masuk: tentukan sumber model (GLB / builder), tampilkan, pasang token pembatal |
| `hideStageModel()` | Hapus isi diorama, tampilkan lagi model utama, sembunyikan tombol aksi |
| `activateStageSwap()` | Sembunyikan model utama, tampilkan `#stage-entity`, kembalikan sudut pandang |
| `fitStageGltf(el)` | Menyesuaikan skala/posisi GLB tahap agar ukurannya standar |
| `showStageCTA()` / `hideStageCTA()` | Menampilkan/menyembunyikan tombol "📋 Lihat Penjelasan" + "✕" |
| `openDetailFromStage()` | Membuka popup materi dari tombol aksi |

#### Alat gambar di `stageKit()`

| Kelompok | Fungsi | Kegunaan |
|---|---|---|
| Dasar | `platform()` | Alas diorama navy + garis cyan (konsisten di semua tahap) |
| Bingkai | `frame(x, y, z, rotY)`, `sub(frame, …)` | Mengelompokkan objek per zona/tema |
| Bentuk dasar | `B(w,h,d,warna,x,y,z,opsi)`, `C(...)`, `Sp(...)` | Kotak, silinder, bola |
| Detail | `part()`, `seg()`, `glow()`, `mv()` | Potongan kecil, garis, efek cahaya, animasi geser halus |
| Label | `callout()`, `tag()` | Label teks + garis penunjuk ke objek |
| Ikon siap pakai | `person`, `board`, `screen`, `doc`, `bubble`, `server`, `cloud`, `check`, `rocket`, `bug`, `arrow` | Figur orang, papan, layar, dokumen, server, awan, centang, roket, bug, panah |

Karena semua builder memakai kit ini, **warna, gaya label, dan ukuran platform selalu
sama** di 16 tahap — tidak ada lagi kode helper yang diduplikasi 16 kali.

### Alur lengkap saat mesh diketuk

```
Pengguna mengetuk mesh (mis. WF_TEST)
      ↓
ar.html: handleClick()
      ↓
mesh "WF_TEST" ada di langkah DB?
      ├── TIDAK ──▶ toast "⚠ Mesh ... belum ada di data admin" (selesai)
      ↓ ADA
highlightStage() + toast hijau "✓ <judul tahap>"
      ↓
showStageModel(step, "WF_TEST")
      ↓
┌─────────────────────────────────────────────────────────┐
│ Prioritas sumber diorama:                               │
│  1. step.stageModelUrl  → GLB khusus tahap dari R2      │
│  2. STAGE_BUILDERS["waterfall/testing"] → file builder  │
│  3. keduanya tidak ada → popup teks langsung (tanpa     │
│     diorama)                                             │
└─────────────────────────────────────────────────────────┘
      ↓
Model utama disembunyikan  →  diorama tahap tampil di atas marker
      ↓
Tombol aksi muncul:  [📋 Lihat Penjelasan]  [✕]
      ↓                                    ↓
Klik "📋 Lihat Penjelasan"              Klik "✕"
      ↓                                    ↓
Popup materi + audio (file admin/TTS)   Kembali ke model utama
      ↓ tombol "Tutup" / backdrop / geser turun
Tutup deskripsi → popup hilang, DIORAMA TAHAP tetap tampil
                  (tombol "📋 Lihat Penjelasan" muncul lagi)
```

Kalau marker hilang dari kamera, model **tetap tampil** di posisi terakhir
(`patchTargetFreeze()` di `ar.html`), sehingga pengguna bisa terus membaca/mendengar
materi tanpa harus menahan kamera tepat di marker.

Selama mode tahap aktif, ketukan pada mesh lain diabaikan. Untuk **kembali ke model
utama**, tekan **✕** pada tombol aksi tahap. Menutup deskripsi (tombol **Tutup** /
backdrop / geser panel ke bawah) hanya menyembunyikan panel — **model 3D tahap tetap
terlihat** dan tombol **"📋 Lihat Penjelasan"** muncul lagi. Petunjuk
**"👆 Klik bagian tahapan…"** muncul otomatis saat model utama siap dan hilang begitu
tahap dipilih.

### Cara menambah / mengubah model tahap

| Ingin… | Yang dilakukan |
|---|---|
| **Mengubah tampilan** satu tahap | Edit file di `stages/<metode>/<tahap>.js`, lalu refresh. Tidak perlu menyentuh `ar.html`. |
| **Menambah tahap baru** | 1) Buat file baru di folder metode yang sesuai; 2) daftarkan `STAGE_BUILDERS["<metode>/<tahap>"]`; 3) tambahkan `<script src>` di `ar.html` (baris 385–401); 4) tambahkan data tahap di admin dengan `meshName` yang sama dengan mesh GLB. |
| **Memakai GLB khusus** | Isi kolom **Stage Model URL** pada tahap di `/admin/steps`. GLB otomatis di-fit. |
| **Mengganti nama file/key** | Wajib sekaligus: ubah `STAGE_BUILDERS[...]`, `<script src>` di `ar.html`, dan `detectStageType()` bila nama tahap berubah. |

### Aturan penting

- **Jangan mengubah nama key** (`<metode>/<tahap>`) tanpa memperbarui
  `detectStageType()` dan tag `<script>` — kalau tidak, diorama tidak akan muncul.
- **Tanpa animasi putar otomatis.** Diorama harus diam sampai pengguna menggeser/zoom
  sendiri (model dibuat statis lewat `stageWrap`).
- **Jangan menaruh logika AR** (marker, gesture, raycast, popup) di file builder —
  file builder hanya berisi bentuk dan label.
- **Satu tahap satu file.** Jangan menggabungkan beberapa tahap dalam satu file.

---

## Caching Strategy

### Service Worker (`app/sw.ts`)

```
┌─────────────────────────────────────┐
│        Service Worker Flow          │
├─────────────────────────────────────┤
│                                     │
│  1. Serwist precache                │
│     → App shell (HTML, JS, CSS)     │
│     → Auto-updated on deploy        │
│                                     │
│  2. GLB Model Cache (CacheFirst)   │
│     → Cache: ar-models-v1          │
│     → Max age: 30 hari             │
│     → Max entries: 10              │
│                                     │
│     Request .glb                    │
│       ├── Ada di cache? → Serve    │
│       └── Tidak? → Fetch + Cache   │
│                                     │
└─────────────────────────────────────┘
```

### Scenarios

| Skenario                               | Pertama Kali                       | Kedua Kali                 |
| -------------------------------------- | ---------------------------------- | -------------------------- |
| **Buka AR page**                 | Download model (~30MB) + cache     | Load dari cache (<1 detik) |
| **Admin ganti model (URL beda)** | Download baru + cache              | Cache baru                 |
| **Admin ganti model (URL sama)** | Tetap dari cache (file lama!)      | ⚠️ Perlu ganti URL       |
| **PWA offline**                  | ❌ Tidak bisa (butuh kamera HTTPS) | ✅ Model dari cache        |

> **Penting untuk admin:** Jika update model 3D, **WAJIB ganti URL modelPath** (misal `agile-new.glb` → `agile-v2.glb`). URL baru = cache miss = download otomatis. URL sama = service worker serve dari cache (file lama).

---

## Struktur Proyek

```
sdlc-ar/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (fonts, metadata, PWA)
│   ├── globals.css               # Global styles + shadcn import
│   ├── sw.ts                     # Service worker (precache + GLB cache)
│   │
│   ├── home/                     # Halaman publik
│   │   ├── page.tsx              # Home page (hero + CTA)
│   │   ├── loading.tsx           # Skeleton loading
│   │   ├── mulai-belajar/
│   │   │   ├── page.tsx          # Pilih metode SDLC
│   │   │   └── loading.tsx
│   │   └── panduan/
│   │       └── page.tsx          # Panduan penggunaan
│   │
│   ├── learn/
│   │   ├── [slug]/
│   │   │   └── page.tsx          # Redirect ke ar.html?method={slug}
│   │   └── ar.html               # [STALE - jangan edit ini]
│   │
│   ├── admin/                    # Admin panel (auth required)
│   │   ├── login/page.tsx
│   │   ├── methods/
│   │   │   ├── page.tsx          # Server component
│   │   │   └── MethodsTable.tsx  # Client component (CRUD)
│   │   ├── steps/
│   │   │   ├── page.tsx
│   │   │   └── StepsTable.tsx
│   │   └── users/
│   │       ├── page.tsx
│   │       └── UsersTable.tsx
│   │
│   └── api/                      # API Routes
│       ├── auth/[...nextauth]/route.ts
│       ├── dashboard/stats/route.ts
│       ├── methods/
│       │   ├── route.ts          # GET all, POST
│       │   ├── [id]/route.ts     # GET, PUT, DELETE
│       │   └── by-slug/[slug]/route.ts  # GET by slug (dipakai ar.html)
│       ├── steps/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── upload/
│       │   └── audio/route.ts    # parameter upload audio ke Cloudinary (wajib login)
│       └── users/
│           ├── route.ts
│           └── [id]/route.ts
│
├── components/
│   ├── ui/                       # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   ├── table.tsx
│   │   └── ...
│   ├── admin/                    # Admin shared components
│   │   ├── AdminLayout.tsx
│   │   ├── AdminSidebar.tsx
│   │   ├── FormField.tsx
│   │   └── ...
│   ├── ar/                       # AR components (unused in prod)
│   │   ├── ARViewer.tsx
│   │   └── StepPopup.tsx
│   └── ModelPreloader.tsx        # <link rel="prefetch"> marker (GLB on-demand)
│
├── db/
│   ├── index.ts                  # Drizzle + Turso connection
│   ├── migrate.ts                # Migration runner
│   ├── seed.ts                   # Seed data (admin + methods + steps)
│   ├── schema/
│   │   ├── index.ts              # Schema barrel export
│   │   ├── methods.ts            # sdlc_methods table
│   │   ├── steps.ts              # method_steps table
│   │   ├── auth.ts               # users, sessions, accounts
│   │   └── relations.ts          # Drizzle relations
│   └── migrations/               # Generated SQL migrations
│
├── lib/
│   ├── auth.ts                   # NextAuth config (Credentials + JWT)
│   ├── api-error.ts              # Error handler helper
│   └── utils.ts                  # cn() utility
│
├── public/
│   ├── learn/
│   │   ├── ar.html               # ⭐ AR experience (static HTML, 1583 baris)
│   │   ├── stage-models.js       # hub model 3D tahap + tombol aksi (525 baris)
│   │   └── stages/               # 16 model per tahap (rancangan client): waterfall/ (5) agile/ (7) rad/ (4)
│   │       ├── waterfall/        # requirements-analysis, design, development, testing, maintenance
│   │       ├── agile/            # plan, design, develop, test, deploy, review, launch
│   │       └── rad/              # requirements-planning, user-design, construction, cutover
│   ├── models/
│   │   ├── agile-2.glb           # Compressed model (Draco + WebP)
│   │   └── agile-new-original-backup.glb  # [gitignored] Original 33MB
│   ├── markers/
│   │   └── targets.mind          # MindAR compiled marker targets
│   ├── images/
│   │   ├── ar1.png               # PWA icon 192x192
│   │   └── ar2.png               # PWA icon 512x512
│   ├── manifest.json             # PWA manifest
│   └── sw.js                     # [generated] Service worker
│
├── docs/                        # Dokumentasi proyek
│   ├── PRD.md                   # Kebutuhan produk
│   ├── ARCHITECTURE.md          # Keputusan arsitektur
│   ├── DATABASE.md              # Desain database & ERD
│   ├── CODING_GUIDELINES.md     # Standar kode
│   ├── AR_SYSTEM.md             # Detail sistem AR
│   ├── CODEBASE_MAP.md          # ⭐ Peta per-file + alur + hubungan
│   ├── ROADMAP.md               # Roadmap pengembangan
│   └── UI_UX.md                 # Pedoman desain
│
├── middleware.ts                 # NextAuth middleware (/admin protection)
├── next.config.ts                # Next.js + Serwist config
├── drizzle.config.ts             # Drizzle Kit config
├── tsconfig.json
├── package.json
└── .gitignore
```

### File Penting

| File                                        | Penjelasan                                                                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `public/learn/ar.html`                    | **File paling penting.** Inti logic AR (scene, gesture, popup, audio). 1583 baris. Edit dengan hati-hati. |
| `public/learn/stage-models.js`            | **Hub** model 3D tahap + tombol aksi (525 baris); `stageKit()` (helper bersama) + registry `STAGE_BUILDERS` (key `<metode>/<tahap>`). Dimuat pertama dari 17 `<script>` berurutan di ar.html. |
| `public/learn/stages/<metode>/<tahap>.js` (16 file) | Isi model tahap sesuai rancangan client — `rad/` (4), `agile/` (7), `waterfall/` (5), 89–341 baris; mendaftarkan diri ke `STAGE_BUILDERS["<metode>/<tahap>"]`. Wajib dimuat setelah hub, sebelum script inline. |
| `app/sw.ts`                               | Service worker — caching model 3D.                                                            |
| `app/api/methods/by-slug/[slug]/route.ts` | API yang dipanggil oleh`ar.html` untuk load data.                                            |
| `db/seed.ts`                              | Data awal (admin account + methods + steps).                                                   |

> 📖 Penjelasan lengkap soal 16 file model tahap (fungsi tiap file, isi diorama,
> helper `stageKit`, dan alur tampilnya) ada di bagian
> **[Model 3D Tahapan (Stage Model)](#model-3d-tahapan-stage-model)** di atas.

---

## Peta Lengkap File & Hubungan Antar-File

Penjelasan **per-file** — fungsi tiap file, alur sistem, dan hubungan
"siapa memanggil siapa" ada di:

> 📄 **[`docs/CODEBASE_MAP.md`](docs/CODEBASE_MAP.md)**

Isinya:

1. **Cara baca** — urutan baca untuk developer baru
2. **Peta dependensi antar-lapisan** — presentation → AR → API → database
3. **Alur utama** — pengguna, data dinamis, caching (4 lapis), admin/auth, runtime AR
4. **Struktur folder annotated** — tiap folder dengan fungsi
5. **Referensi file per folder** — SEMUA file: fungsi, tipe, hubungan ke file lain
6. **Tabel hubungan file ↔ file** — termasuk 2 "jembatan" kritis (`meshName` & `mindTargetIndex`)
7. **Kode mati & catatan teknis** — file yang tidak dipakai + 10 catatan penting

---

## Peta Tampilan ke File

Referensi cepat untuk laporan: **setiap tampilan/halaman aplikasi dan file
tempat kodenya berada.**

### Aplikasi Pengguna

| No | Tampilan | Route | File Kode |
|----|----------|-------|-----------|
| 1 | Splash / landing (judul + tombol Mulai) | `/` | `app/page.tsx` |
| 2 | Menu utama (2 kartu: Mulai Belajar & Panduan) | `/home` | `app/home/page.tsx` |
| 3 | Daftar metode (kartu Waterfall/Agile/RAD + dialog unduh model) | `/home/mulai-belajar` | `app/home/mulai-belajar/page.tsx`, `app/home/mulai-belajar/MethodCard.tsx`, `components/ModelPreloader.tsx` |
| 4 | Halaman panduan (6 langkah pemakaian) | `/home/panduan` | `app/home/panduan/page.tsx` |
| 5 | **Halaman AR** — scan marker, model 3D, gesture, klik tahap, popup materi + audio (file admin / TTS), tombol aksi | `/learn/ar.html?method=...` (dibuka via `/learn/<slug>`) | `public/learn/ar.html` (scene, raycaster, gesture, popup, tombol aksi) |
| 6 | Redirect metode → halaman AR | `/learn/<slug>` | `app/learn/[slug]/page.tsx` |
| 7 | **Model 3D per tahap** (diorama pengganti model utama saat tahap diklik) | — (dimuat oleh ar.html) | `public/learn/stage-models.js` (hub + `stageKit()` + deteksi tipe aware metode) dan `public/learn/stages/<metode>/<tahap>.js` (16 file sesuai `docs/Rancangan_Isi_Model_3D_Tahapan_SDLC.docx`: rad requirements-planning/user-design/construction/cutover, agile plan/design/develop/test/deploy/review/launch, waterfall requirements-analysis/design/development/testing/maintenance) |

### Panel Admin

| No | Tampilan | Route | File Kode |
|----|----------|-------|-----------|
| 8 | Login admin | `/admin/login` | `app/admin/login/page.tsx` |
| 9 | Layout admin (sidebar navigasi) | semua route `/admin/*` | `app/admin/layout.tsx`, `components/admin/AdminLayout.tsx`, `components/admin/AdminSidebar.tsx` |
| 10 | Dashboard (statistik + quick actions) | `/admin` | `app/admin/page.tsx` |
| 11 | Kelola Metode (tabel + form tambah/edit) | `/admin/methods` | `app/admin/methods/page.tsx`, `app/admin/methods/MethodsTable.tsx` |
| 12 | Kelola Tahapan (tabel + form, termasuk field Stage Model URL) | `/admin/steps` | `app/admin/steps/page.tsx`, `app/admin/steps/StepsTable.tsx` |

> **Catatan:** menu **Users** sudah dihapus dari sidebar dan dashboard admin.
> Halaman lama `/admin/users` (`app/admin/users/`) masih ada di repo tetapi
> tidak lagi ditautkan dari menu mana pun.

### Komponen Pendukung

| Kelompok | File | Fungsi |
|----------|------|--------|
| Komponen admin bersama | `components/admin/PageHeader.tsx`, `StatCard.tsx`, `FormField.tsx`, `StatusBadge.tsx`, `EmptyState.tsx`, `DeleteDialog.tsx`, `DataTablePagination.tsx`, `SearchInput.tsx`, `Toolbar.tsx`, `AdminNavbar.tsx` | Header halaman, kartu statistik, field form, badge status, dialog — dipakai halaman Methods & Steps |
| Komponen UI dasar (shadcn/Tailwind) | `components/ui/*.tsx` (button, dialog, table, input, select, badge, dll.) | Building block UI panel admin |
| Kode AR React lama (**tidak dipakai di produksi**) | `components/ar/ARViewer.tsx`, `components/ar/StepPopup.tsx`, `ar/`, `stores/` | Sisa implementasi lama — AR produksi memakai `public/learn/ar.html` |

---

## Peta Fungsi ke File

Referensi cepat: **mau ubah fungsi X → edit file mana.**
(Versi "tampilan → file" ada di atas; ini versi **fungsi → file**.)

### 1. Pindah Halaman (Navigasi)

| Dari → Ke | Lokasi kode | Catatan |
|-----------|-------------|---------|
| `/` → `/home` | `app/page.tsx` (tombol `href="/home"`) | landing page |
| `/home` → `/home/mulai-belajar` & `/home/panduan` | `app/home/page.tsx` | menu utama |
| `/home/panduan` → `/home` | `app/home/panduan/page.tsx` (tombol "⬅ Kembali") | |
| Pilih metode → halaman AR | `app/home/mulai-belajar/MethodCard.tsx` — `window.location.href = "/learn/ar.html?method=" + slug` | langsung ke HTML statis |
| `/learn/<slug>` → `/learn/ar.html?method=…` | `app/learn/[slug]/page.tsx` (`redirect()`) | akses langsung via URL |
| Tombol "⬅ Kembali" di halaman AR | `public/learn/ar.html` (`#ui-top`, `handleTopBack()`) | Saat popup/tahap terbuka → kembali ke **3D metode**; saat sudah di 3D metode → `/home/mulai-belajar` |
| Navigasi panel admin (sidebar) | `components/admin/AdminSidebar.tsx` + `app/admin/layout.tsx` | |
| Jaga route `/admin/*` (wajib login) | `middleware.ts` + `lib/auth.ts` | redirect ke `/admin/login` |
| Proses login admin | `app/admin/login/page.tsx` → `app/api/auth/[...nextauth]/route.ts` → `lib/auth.ts` | NextAuth credentials |

### 2. Ngambil Data (API → Database)

| Kebutuhan | Lokasi kode | Alur |
|-----------|-------------|------|
| Halaman AR ambil data metode + tahapan | `public/learn/ar.html` → `loadFromDB()` | `fetch("/api/methods/by-slug/" + slug)` → disimpan di `methodCfg` & `stepsData` |
| Endpoint data yang dipakai AR | `app/api/methods/by-slug/[slug]/route.ts` | validasi → query Drizzle |
| Admin kelola metode (tabel + CRUD) | `app/admin/methods/MethodsTable.tsx` | `fetch("/api/methods")` + POST/PUT/DELETE `/api/methods[/{id}]` |
| Admin kelola tahapan (tabel + CRUD) | `app/admin/steps/StepsTable.tsx` | `fetch("/api/steps")` + `/api/steps[/{id}]` |
| Statistik dashboard admin | `app/admin/page.tsx` | `fetch("/api/dashboard/stats")` |
| Semua endpoint CRUD lain | `app/api/methods/`, `app/api/steps/`, `app/api/users/`, `app/api/dashboard/stats/` | validasi Zod (`schemas/index.ts`) + `handleApiError` (`lib/api-error.ts`) + status HTTP benar |
| Koneksi database (Turso) + schema Drizzle | `db/index.ts`, `db/schema/*.ts` | `db/schema/steps.ts` berisi `mesh_name` & `stage_model_url` — jembatan mesh 3D ↔ konten |
| Seed data awal (admin + metode + tahapan) | `db/seed.ts` | dijalankan saat setup |
| Migrasi schema | `db/migrate.ts` | |

### 3. Scan & Baca AR (kamera, marker, klik mesh)

Semua fungsi di bawah berada di **`public/learn/ar.html`** kecuali ditandai lain.

| Fungsi | Lokasi kode |
|--------|-------------|
| Tombol "Mulai Kamera" → nyalakan MindAR | `startAR()` — cek HTTPS dulu, lalu `mindar-image-system.start()` |
| Konfigurasi engine MindAR (CDN 1.2.5) + path marker | atribut `<a-scene mindar-image="...">` |
| Berkas marker (yang di-print) | `public/markers/targets.mind` — cara membuatnya: bagian *Setup MindAR Markers* di bawah |
| Pilih marker sesuai metode (field DB `mindTargetIndex`) | `applyTargetIndex(idx)` |
| Event marker ketemu / hilang | listener `targetFound` & `targetLost` di `init()`; **`patchTargetFreeze()`** membekukan pose terakhir saat marker hilang → model tetap tampil walau kamera menjauh |
| Muat model 3D utama (lazy, setelah marker terdeteksi) | `loadModelFromCache()` → cache `ar-models-v1` → event `model-loaded` → `normalizeModel()` |
| Deteksi ketukan di bagian mesh | `findStageNameAt()` (posisi layar vs bounding-sphere) → `handleClick()` |
| Nama mesh → konten tahap | `stepsData[meshName]` → `showStageModel()` di `public/learn/stage-models.js` |
| Model 3D per tahap (diorama) | `public/learn/stages/<metode>/<tahap>.js` (16 builder) + hub `public/learn/stage-models.js` |

### 4. Interaksi di Halaman AR

| Fungsi | Lokasi kode |
|--------|-------------|
| Gesture putar / zoom / geser | `setupGestures()` — **kode milik user, jangan diubah tanpa izin** |
| Tombol "⟲ Reset" tampilan | `resetView()` |
| Popup materi (buka / tutup / geser) | `openPopup()` / `closePopup()` — tutup = sembunyikan deskripsi saja (tahap tetap); drag turun via `setupPopupSheetDrag()` |
| **Kembali ke model utama** (tombol ✕ tahap) | `backToMainModel()` → `hideStageModel()` di `public/learn/stage-models.js` |
| **Tombol "⬅ Kembali" atas** | `handleTopBack()` — saat popup/tahap terbuka → `backToMainModel()` (tetap di halaman AR); saat sudah di 3D metode → pindah ke `/home/mulai-belajar` |
| Petunjuk "klik tahapan" | `updateClickHint()` — `#click-hint` tampil saat model utama siap |
| Audio materi (file admin / TTS cadangan) | `toggleAudio()` / `stopAudio()` / `playAudioFile()` / `playTTS()` — file dari `audioUrl`, fallback `window.speechSynthesis` |
| Tombol aksi model tahap ("📋 Lihat Penjelasan" / "✕") | `showStageCTA()` / `hideStageCTA()` / `openDetailFromStage()` di `public/learn/stage-models.js` |

### 5. Caching & Service Worker

| Fungsi | Lokasi kode |
|--------|-------------|
| Sumber Service Worker (precache app shell + cache GLB 30 hari) | `app/sw.ts` (Serwist) — di-build ke `public/sw.js` |
| Pendaftaran SW di halaman AR | `public/learn/ar.html` — `navigator.serviceWorker.register("/sw.js")` |
| Cache model AR (`ar-models-v1`) | `public/learn/ar.html` — `caches.open(...)` di `loadFromDB()` + `loadModelFromCache()` |

---

## Glosarium Istilah

Istilah teknis yang dipakai di dokumentasi ini, dijelaskan sederhana. Penjelasan
lebih dalam soal A-Frame ada di [`docs/AR_SYSTEM.md`](docs/AR_SYSTEM.md) bagian
*2.1 Apa itu A-Frame?*, dan istilah lain di [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### AR & 3D

| Istilah | Penjelasan sederhana |
|---------|----------------------|
| **AR (Augmented Reality)** | Menampilkan objek digital (3D) di atas dunia nyata lewat kamera. |
| **WebAR** | AR yang berjalan di browser web — tanpa instal aplikasi, cukup buka link. |
| **Marker** | Gambar cetak yang dipindai kamera; saat dikenali, model 3D muncul di atasnya. |
| **Image Tracking** | Teknologi mengenali & mengikuti posisi marker terus-menerus lewat kamera. |
| **MindAR** | Pustaka open-source untuk image tracking di browser — "jantung" sistem AR aplikasi ini (versi 1.2.5). |
| **A-Frame** | Kerangka kerja untuk membuat ruang 3D di browser cukup dengan tag HTML (`<a-scene>`, `<a-entity>`, dst.), berjalan di atas Three.js; dasar halaman `ar.html` (versi 1.6.0, dari CDN). |
| **Three.js** | Pustaka grafis 3D di balik layar A-Frame (rendering, kamera, posisi objek). |
| **WebGL** | Teknologi bawaan browser untuk menggambar grafis 3D. |
| **Mesh** | Satu bagian permukaan objek 3D. Di aplikasi ini **setiap tahapan SDLC = satu mesh** yang bisa diketuk. |
| **GLB (.glb)** | Format file model 3D — satu file berisi bentuk, tekstur, dan nama mesh (mirip JPG untuk foto). |
| **Stage Model** | Model 3D khusus satu tahapan yang menggantikan model utama di atas marker saat tahap diketuk. |
| **Raycaster** | Teknik menentukan objek 3D mana yang disentuh — seperti "sinar tak terlihat" dari titik ketukan. |
| **Gesture** | Interaksi sentuh: putar (drag), zoom (cubit), geser (pan). |
| **Audio materi** | File audio per tahap yang diunggah admin dari panel admin (disimpan di Cloudinary). |
| **TTS (Text-to-Speech)** | Fitur browser mengubah teks jadi suara (tombol "▶ Dengarkan") — dipakai otomatis bila audio belum diunggah. |
| **Cloudinary** | Layanan penyimpanan media di cloud tempat file audio admin disimpan. |

### Web, Data & Umum

| Istilah | Penjelasan sederhana |
|---------|----------------------|
| **Next.js** | Kerangka kerja web yang menyediakan halaman (frontend) sekaligus API (backend). |
| **React** | Pustaka untuk menyusun antarmuka halaman web dari komponen. |
| **TypeScript** | JavaScript ditambah pemeriksaan tipe data, agar kesalahan terdeteksi lebih awal. |
| **API / Endpoint** | Alamat layanan data (contoh `/api/methods`) yang mengembalikan data berformat JSON. |
| **Database** | Tempat penyimpanan data terstruktur (mirip tabel Excel); proyek ini memakai Turso. |
| **Turso** | Layanan database SQLite berbasis cloud untuk data produksi. |
| **Drizzle ORM** | Pustaka agar kode TypeScript bisa membaca/menulis database tanpa menulis query SQL manual. |
| **Migration** | Berkas perubahan struktur database agar tabel selalu sesuai kode. |
| **Seed** | Data awal yang dimasukkan ke database (admin + metode + tahapan). |
| **Zod** | Pustaka validasi: memeriksa format data yang masuk sebelum diproses. |
| **Slug** | Potongan alamat web yang mudah dibaca, contoh `/learn/waterfall`. |
| **CRUD** | Create, Read, Update, Delete — tambah, lihat, ubah, hapus data. |
| **ISR / Revalidate** | Menyimpan hasil data sementara di server, lalu menyegarkan saat ada perubahan. |
| **Service Worker** | Program kecil di browser yang menyimpan aset (mis. GLB) agar tidak diunduh ulang. |
| **Cache** | Penyimpanan sementara di browser/server agar tampilan lebih cepat. |
| **CDN** | Server publik cepat untuk mengambil pustaka/file (MindAR, A-Frame). |
| **Cloudflare R2** | Penyimpanan file di cloud tempat model GLB di-host. |
| **Middleware** | Kode yang berjalan sebelum halaman dilayani — di sini menjaga halaman admin wajib login. |
| **JWT** | Token digital penanda sesi login pengguna. |

---

## Environment Variables

Buat file `.env.local` di root proyek:

```env
# Database (Turso)
TURSO_DATABASE_URL=libsql://your-database-name-your-org.turso.io
TURSO_AUTH_TOKEN=your-turso-auth-token

# Auth
AUTH_SECRET=your-random-secret-min-32-chars
AUTH_URL=https://your-domain.vercel.app

# Optional: Local SQLite for development
# TURSO_DATABASE_URL=file:local.db
# TURSO_AUTH_TOKEN=

# Cloudinary (unggah audio materi dari panel admin)
# Format: cloudinary://<api_key>:<api_secret>@<cloud_name>
CLOUDINARY_URL=cloudinary://123456789:abcdef@your-cloud-name
# Opsional: upload preset unsigned (dipakai lebih dulu bila diisi)
CLOUDINARY_UPLOAD_PRESET=
```

### Cara Mendapatkan Values

| Variable               | Cara                                                        |
| ---------------------- | ----------------------------------------------------------- |
| `TURSO_DATABASE_URL` | Buat database di[turso.tech](https://turso.tech) → copy URL |
| `TURSO_AUTH_TOKEN`   | Turso dashboard → create auth token                        |
| `AUTH_SECRET`        | Generate:`openssl rand -base64 32`                        |
| `AUTH_URL`           | URL production (misal:`https://ar-sdlc.vercel.app`)       |
| `CLOUDINARY_URL`     | Cloudinary dashboard → *API Keys* → **API environment variable** (format `cloudinary://key:secret@cloud`) |
| `CLOUDINARY_UPLOAD_PRESET` | Opsional — nama upload preset **unsigned** (Cloudinary → Settings → Upload → Upload presets). Dipakai bila API key restricted. |

---

## Instalasi & Setup

### Prerequisites

- **Node.js** 18+ (direkomendasikan 20+)
- **npm** 9+ (atau pnpm/yarn)
- **Git**
- Akun [Turso](https://turso.tech) (gratis)
- Akun [Vercel](https://vercel.com) (gratis)

### 1. Clone Repository

```bash
git clone git@github-byvictech:byvictechlabs/AR-sdlc.git
cd AR-sdlc
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment Variables

```bash
cp .env.local.example .env.local
# Edit .env.local dengan values yang benar
```

### 4. Setup Database

```bash
# Generate migration files dari schema
npm run db:generate

# Push schema ke Turso (atau local SQLite)
npm run db:push

# Jalankan migrations
npm run db:migrate

# Seed data awal (admin + methods + steps)
npm run db:seed
```

**Default admin account setelah seed:**

- Email: `admin@sdlc-ar.com`
- Password: `admin123`

### 5. Setup MindAR Markers

Marker images harus di-compile ke file `.mind` menggunakan [MindAR Image Compiler](https://hiukim.github.io/mind-ar-js-doc/mindarkit/image-targets/):

1. Siapkan gambar marker (1 per metode, resolusi tinggi, kontras tinggi)
2. Upload ke [MindAR compiler](https://hiukim.github.io/mind-ar-js-doc/mindarkit/image-targets/)
3. Download file `.mind` hasil compile
4. Taruh di `public/markers/targets.mind`
5. Urutan marker harus sesuai `mindTargetIndex` di database

### 6. Setup Model 3D

Opsi A: **Host di Cloudflare R2** (direkomendasikan untuk file besar)

1. Buat R2 bucket di Cloudflare dashboard
2. Upload file `.glb` ke bucket
3. Set `modelPath` di admin panel ke public URL (misal: `https://models.byvictech.site/models/agile-new.glb`)

Opsi B: **Host di `public/models/`** (untuk file kecil <5MB)

1. Taruh file `.glb` di `public/models/`
2. Set `modelPath` di admin panel ke path lokal (misal: `/models/agile-new.glb`)

**Tips kompresi model:**

```bash
# Install gltf-transform
npm install -g @gltf-transform/cli

# Kompres: Draco geometry + WebP textures + Simplify
gltf-transform optimize input.glb output.glb \
  -- Draco \
  --texture-compress webp,quality=256 \
  --simplify ratio=0.1
```

### 7. Jalankan Development Server

```bash
npm run dev
```

Buka `http://localhost:3000`

### 8. Build Production

```bash
npm run build
```

> **Catatan:** Build menggunakan `--webpack` flag (bukan Turbopack) karena Serwist belum kompatibel dengan Turbopack.

---

## Deploy ke Vercel

### 1. Via Vercel Dashboard

1. Buka [vercel.com](https://vercel.com)
2. Import repository `byvictechlabs/AR-sdlc`
3. Branch: `main`
4. Framework: **Next.js** (auto-detected)
5. Build Command: `next build --webpack`
6. Set **Environment Variables**:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
   - `AUTH_SECRET`
   - `AUTH_URL` → `https://your-app.vercel.app`
7. Deploy

### 2. Via Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```

### Environment Variables di Vercel

Pastikan semua variable sudah diset di **Vercel Dashboard → Settings → Environment Variables**:

```
TURSO_DATABASE_URL = libsql://...
TURSO_AUTH_TOKEN   = eyJ...
AUTH_SECRET        = random-32-char-secret
AUTH_URL           = https://ar-sdlc.vercel.app
CLOUDINARY_URL     = cloudinary://<api_key>:<api_secret>@<cloud_name>
CLOUDINARY_UPLOAD_PRESET = <nama-preset-unsigned>   # opsional
```

> ⚠️ **Tanpa `AUTH_URL`, NextAuth akan gagal redirect setelah login (CredentialsSignin error).**

---

## API Endpoints

### Methods

| Method     | Endpoint                        | Deskripsi                       |
| ---------- | ------------------------------- | ------------------------------- |
| `GET`    | `/api/methods`                | List semua methods              |
| `POST`   | `/api/methods`                | Buat method baru                |
| `GET`    | `/api/methods/[id]`           | Get method by ID                |
| `PUT`    | `/api/methods/[id]`           | Update method                   |
| `DELETE` | `/api/methods/[id]`           | Delete method (+ cascade steps) |
| `GET`    | `/api/methods/by-slug/[slug]` | Get method by slug + steps ⭐   |

### Steps

| Method     | Endpoint            | Deskripsi        |
| ---------- | ------------------- | ---------------- |
| `GET`    | `/api/steps`      | List semua steps |
| `POST`   | `/api/steps`      | Buat step baru   |
| `GET`    | `/api/steps/[id]` | Get step by ID   |
| `PUT`    | `/api/steps/[id]` | Update step      |
| `DELETE` | `/api/steps/[id]` | Delete step      |

### Users

| Method     | Endpoint            | Deskripsi        |
| ---------- | ------------------- | ---------------- |
| `GET`    | `/api/users`      | List semua users |
| `POST`   | `/api/users`      | Buat user baru   |
| `GET`    | `/api/users/[id]` | Get user by ID   |
| `PUT`    | `/api/users/[id]` | Update user      |
| `DELETE` | `/api/users/[id]` | Delete user      |

### Auth

| Method   | Endpoint                    | Deskripsi                              |
| -------- | --------------------------- | -------------------------------------- |
| `POST` | `/api/auth/[...nextauth]` | NextAuth handler (login, session, dll) |

### Dashboard

| Method  | Endpoint                 | Deskripsi                 |
| ------- | ------------------------ | ------------------------- |
| `GET` | `/api/dashboard/stats` | Statistik admin dashboard |

### Upload Audio

| Method  | Endpoint             | Deskripsi                                                                 |
| ------- | -------------------- | ------------------------------------------------------------------------- |
| `GET` | `/api/upload/audio` | Menyiapkan parameter upload Cloudinary untuk admin (wajib login). Mendukung **unsigned preset** (`CLOUDINARY_UPLOAD_PRESET`) atau signed upload (`CLOUDINARY_URL`). Browser lalu mengunggah file **langsung ke Cloudinary**, bukan lewat server Vercel. |

> ⭐ `/api/methods/by-slug/[slug]` — Endpoint khusus yang dipanggil oleh `ar.html` untuk mendapatkan konfigurasi metode + semua steps. Response format:
>
> ```json
> {
>   "id": "...",
>   "name": "Agile",
>   "slug": "agile",
>   "modelPath": "https://models.byvictech.site/models/agile-new.glb",
>   "mindTargetIndex": 1,
>   "steps": [
>     { "meshName": "AG_PLAN", "title": "Requirement", "description": "...", "content": "...", "stageModelUrl": null },
>     ...
>   ]
> }
> ```

---

## Admin Panel

### Akses

1. Buka `/admin/login`
2. Login dengan email/password
3. Redirect ke `/admin/methods`

### Fitur

| Halaman            | Fitur                                                                              |
| ------------------ | ---------------------------------------------------------------------------------- |
| `/admin/methods` | CRUD metode SDLC, search, filter status, edit modelPath/markerPath/mindTargetIndex |
| `/admin/steps`   | CRUD tahapan, search, filter by method, edit meshName/title/description/content/**audioUrl** (bisa **Upload Audio** ke Cloudinary, atau isi URL manual), **stageModelUrl** (field *"Stage Model URL (opsional — GLB 3D tahap di R2)"*) |
| `/admin/users`   | CRUD users, assign roles (admin/super_admin)                                       |

### Edit Dialog

Form edit dialog mendukung scrolling (`max-h-[70vh] overflow-y-auto`) sehingga tombol Simpan selalu terlihat meskipun konten form panjang.

---

## Troubleshooting

### Blank White Page

**Gejala:** Halaman putih kosong, tidak ada konten.

**Penyebab umum:**

1. `shadcn` package tidak ada di `package.json` → `npm install shadcn`
2. `@import "shadcn/tailwind.css"` tidak ada di `globals.css` → tambahkan
3. Console Ninja VS Code extension inject script → disable extension atau clean `npm install`

### CredentialsSignin Error

**Gejala:** Error saat login admin.

**Fix:** Pastikan `AUTH_SECRET` dan `AUTH_URL` sudah diset di environment variables.

### URL Menjadi `ar.html?method=ar.html`

**Gejala:** Parameter method salah.

**Penyebab:** Next.js `<Link>` component melakukan client-side routing yang match ke `/learn/[slug]` route.

**Fix:** Gunakan `<a>` tag (bukan `<Link>`) untuk navigasi ke `ar.html`. Sudah ada safety net: `cleanSlug` yang strip `.html` dari parameter.

### Model Tidak Muncul

**Gejala:** Marker terdeteksi tapi model tidak muncul.

**Cek:**

1. `modelPath` di database benar (buka `/api/methods/by-slug/agile` di browser)
2. URL model bisa diakses (buka langsung di browser)
3. CORS header dari R2 sudah benar
4. File `.mind` sudah di-compile dengan marker yang benar

### Mesh Tidak Bisa Diklik

**Gejala:** Ketuk tahapan tapi model 3D tahap tidak muncul (hanya toast ✓, atau popup langsung terbuka).

**Debug:**

1. Buka devtools console → lihat `[Click] Detected mesh:` dan log `[Stage]`
2. Log `[Stage] Tanpa model (URL kosong & builder tak ditemukan)` → nama mesh tidak cocok `detectStageType()`/`detectMethod()` di `stage-models.js`
3. Log error `appendChild ... not of type 'Node'` → builder di `stages/<metode>/<tahap>.js` tidak mengembalikan entity (wajib `return stageWrap(...)`)
4. Bandingkan `[Model] Mesh names in GLB:` dengan `[Model] Steps in DB:` — jika mesh name di GLB tidak ada di DB, update `meshName` di admin panel
5. Jika mesh tidak terdeteksi sama sekali, cek scale model (terlalu kecil = raycaster susah)

### Gestures Tidak Berfungsi (Rotate/Zoom)

**Gejala:** Tidak bisa rotate atau zoom model.

**Penyebab:** `setupGestures()` tidak terpanggil karena event listener terlambat dipasang.

**Fix:** Pastikan `loadFromDB()` dipanggil **tanpa await** agar tidak blocking event listener attachment.

### Model Selalu Download Ulang

**Gejala:** Setiap buka AR, model download dari awal.

**Cek:**

1. Service worker ter-registrasi: devtools → Application → Service Workers
2. Cache `ar-models-v1` ada: devtools → Application → Cache Storage
3. Jika SW tidak aktif, cek `app/sw.ts` dan `next.config.ts` (Serwist config)

### Update Model Tidak Tereffect

**Gejala:** Admin sudah ganti modelPath tapi user masih lihat model lama.

**Fix:** Ganti URL modelPath ke URL baru (misal `agile-v2.glb`). URL sama = cache lama yang di-serve. URL baru = cache miss = download baru.

---

## Build Info

| Item                      | Value                                     |
| ------------------------- | ----------------------------------------- |
| **Framework**       | Next.js 16.2.12 (App Router)              |
| **Build command**   | `next build --webpack`                  |
| **Node**            | 18.x+                                     |
| **Package manager** | npm                                       |
| **Deploy**          | Vercel (auto-deploy dari`main` branch)  |
| **Domain**          | `ar-sdlc.vercel.app`                    |
| **Model hosting**   | Cloudflare R2 (`models.byvictech.site`) |
| **Database**        | Turso SQLite (edge replicas)              |

---

*Dokumen terakhir diperbarui: September 2026*
