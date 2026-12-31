import "dotenv/config";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";
import { eq } from "drizzle-orm";
import bcryptjs from "bcryptjs";

async function main() {
  const adminOnly = process.argv.includes("--admin-only");
  const url = process.env.TURSO_DATABASE_URL;
  const token = process.env.TURSO_AUTH_TOKEN;

  if (!url || !token) {
    console.error("Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .env");
    process.exit(1);
  }

  console.log("Connecting to:", url.substring(0, 40) + "...");

  const client = createClient({ url, authToken: token });
  const db = drizzle(client, { schema });

  console.log("Seeding database...");

  const passwordHash = await bcryptjs.hash("admin123", 12);

  await db
    .insert(schema.users)
    .values({
      name: "Super Admin",
      email: "admin@sdlc-ar.com",
      passwordHash,
      role: "super_admin",
    })
    .onConflictDoNothing();

  if (adminOnly) {
    const usersCount = await db.select().from(schema.users);
    console.log(`Seed completed (admin only). Total users: ${usersCount.length}`);
    process.exit(0);
  }

  const methodsData = [
    {
      name: "Waterfall",
      slug: "waterfall",
      description:
        "A linear sequential software development life cycle model where each phase must be completed before the next phase begins.",
      modelPath: "https://models.byvictech.site/models/waterfall1.glb",
      markerPath: "/markers/waterfall.png",
      status: "published" as const,
      sortOrder: 1,
      mindTargetIndex: 0,
    },
    {
      name: "Agile",
      slug: "agile",
      description:
        "An iterative approach to software development that focuses on collaboration, flexibility, and delivering working software in short cycles called sprints.",
      modelPath: "https://models.byvictech.site/models/agile-new.glb",
      markerPath: "/markers/agile.png",
      status: "published" as const,
      sortOrder: 2,
      mindTargetIndex: 1,
    },
    {
      name: "RAD",
      slug: "rad",
      description:
        "Rapid Application Development is a type of incremental software development model that focuses on rapid prototyping and iterative delivery.",
      modelPath: "https://models.byvictech.site/models/RAD.glb",
      markerPath: "/markers/rad.png",
      status: "published" as const,
      sortOrder: 3,
      mindTargetIndex: 2,
    },
  ];

  for (const m of methodsData) {
    await db.insert(schema.sdlcMethods).values(m).onConflictDoNothing().execute();
  }

  const waterfall = await db.select().from(schema.sdlcMethods).where(eq(schema.sdlcMethods.slug, "waterfall")).limit(1);
  const agile = await db.select().from(schema.sdlcMethods).where(eq(schema.sdlcMethods.slug, "agile")).limit(1);
  const rad = await db.select().from(schema.sdlcMethods).where(eq(schema.sdlcMethods.slug, "rad")).limit(1);

  if (waterfall[0]) {
    const steps = [
      {
        meshName: "WF_REQUIREMENTS",
        title: "Requirements",
        description: "Tahap pengumpulan dan analisis kebutuhan sistem.",
        content: "Pada tahap Requirements, tim pengembang bekerja sama dengan stakeholder untuk mengidentifikasi dan mendokumentasikan semua kebutuhan sistem. Proses ini meliputi wawancara pengguna, observasi lapangan, analisis dokumentasi yang ada, serta pembuatan dokumen formal seperti Software Requirements Specification (SRS). Hasil dari tahap ini menjadi dasar untuk seluruh siklus pengembangan.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 1,
      },
      {
        meshName: "WF_DESIGN",
        title: "Design",
        description: "Tahap perancangan sistem berdasarkan persyaratan yang telah dikumpulkan.",
        content: "Tahap Design mengubah kebutuhan yang telah terkumpul menjadi rancangan sistem. Tim merancang arsitektur sistem, struktur database, antarmuka pengguna (UI/UX), dan komponen perangkat lunak. Dokumen yang dihasilkan meliputi High-Level Design (HLD), Low-Level Design (LLD), diagram ERD, dan wireframe. Setiap elemen dirancang untuk memenuhi persyaratan fungsional dan non-fungsional.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 2,
      },
      {
        meshName: "WF_IMPLEMENTATION",
        title: "Implementation",
        description: "Tahap implementasi kode program berdasarkan desain yang telah dibuat.",
        content: "Pada tahap Implementation, para developer mulai menulis kode program sesuai dengan spesifikasi dan desain yang telah ditetapkan. Proses coding mengikuti standar dan guideline yang berlaku, termasuk penulisan kode yang bersih, terdokumentasi, dan mudah dipelihara. Setiap modul dikembangkan dan diuji secara individual sebelum diintegrasikan ke dalam sistem utama.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 3,
      },
      {
        meshName: "WF_TESTING",
        title: "Testing",
        description: "Tahap pengujian untuk memastikan sistem berfungsi sesuai persyaratan.",
        content: "Tahap Testing bertujuan untuk memverifikasi dan memvalidasi bahwa sistem yang telah dikembangkan memenuhi semua persyaratan yang telah ditetapkan. Jenis pengujian yang dilakukan meliputi unit testing, integration testing, system testing, dan acceptance testing. Bug dan defect yang ditemukan dicatat dan diperbaiki sebelum sistem diserahkan ke pengguna.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 4,
      },
      {
        meshName: "WF_DEPLOYMENT",
        title: "Deployment",
        description: "Tahap penyebaran sistem ke lingkungan produksi.",
        content: "Tahap Deployment meliputi proses instalasi dan penyebaran sistem ke lingkungan produksi yang sebenarnya. Tim memastikan semua komponen berfungsi dengan baik di lingkungan production, termasuk konfigurasi server, migrasi data, dan pengaturan jaringan. Pengguna akhir mulai menggunakan sistem dan dokumentasi pelatihan diserahkan.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 5,
      },
      {
        meshName: "WF_MAINTENANCE",
        title: "Maintenance",
        description: "Tahap pemeliharaan sistem setelah deployment.",
        content: "Tahap Maintenance adalah fase terakhir yang berlangsung terus-menerus setelah sistem di-deploy. Kegiatan meliputi perbaikan bug yang ditemukan oleh pengguna, penambahan fitur baru sesuai kebutuhan, optimasi performa sistem, dan pembaruan keamanan. Tim memantau sistem secara berkala dan memberikan dukungan teknis kepada pengguna.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 6,
      },
    ];

    for (const step of steps) {
      await db
        .insert(schema.methodSteps)
        .values({ methodId: waterfall[0].id, ...step })
        .onConflictDoNothing()
        .execute();
    }
  }

  if (agile[0]) {
    const steps = [
      {
        meshName: "AG_REQUIREMENT",
        title: "Requirement",
        description: "Tahap pengumpulan dan analisis kebutuhan pengguna.",
        content: "Pada tahap Requirement, tim bekerja sama dengan Product Owner dan stakeholder untuk mengumpulkan serta memprioritaskan kebutuhan pengguna. Hasil dari tahap ini adalah Product Backlog yang berisi daftar kebutuhan (user stories) yang akan dikerjakan dalam sprint-sprint mendatang. Tim memastikan setiap kebutuhan memiliki kriteria penerimaan yang jelas sebelum masuk ke tahap desain.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 1,
      },
      {
        meshName: "AG_DESIGN",
        title: "Design",
        description: "Tahap perancangan solusi berdasarkan kebutuhan yang telah ditentukan.",
        content: "Tahap Design berfokus pada perancangan arsitektur dan desain teknis untuk setiap user story yang akan dikerjakan. Tim mendiskusikan pendekatan teknis, membuat sketsa antarmuka, dan menentukan struktur data yang sesuai. Desain yang dihasilkan cukup detail untuk memandu implementasi namun tetap fleksibel terhadap perubahan yang mungkin muncul selama pengembangan.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 2,
      },
      {
        meshName: "AG_DEVELOPMENT",
        title: "Development",
        description: "Tahap implementasi kode program sesuai dengan desain yang telah disepakati.",
        content: "Pada tahap Development, para developer mulai menulis kode program untuk setiap user story yang telah didesain. Pengembangan dilakukan secara iteratif dengan siklus sprint yang pendek (biasanya 1-4 minggu). Setiap fitur dikerjakan hingga selesai termasuk unit testing dan code review sebelum dianggap siap untuk tahap pengujian.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 3,
      },
      {
        meshName: "AG_TESTING",
        title: "Testing",
        description: "Tahap pengujian untuk memastikan kualitas perangkat lunak.",
        content: "Tahap Testing meliputi berbagai jenis pengujian seperti unit testing, integration testing, dan acceptance testing. Tim QA bekerja sama dengan developer untuk memastikan setiap fitur berfungsi sesuai kriteria penerimaan. Bug yang ditemukan dicatat dan diperbaiki dalam sprint yang sama sebelum fitur dianggap selesai (done).",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 4,
      },
      {
        meshName: "AG_DEPLOYMENT",
        title: "Deployment",
        description: "Tahap penyebaran fitur ke lingkungan produksi.",
        content: "Tahap Deployment meliputi proses rilis fitur-fitur yang telah selesai diuji ke lingkungan produksi. Tim menggunakan praktik CI/CD untuk mengotomatiskan proses build, pengujian, dan deployment. Setiap rilis dilakukan secara bertahap untuk meminimalkan risiko dan memungkinkan rollback cepat jika terjadi masalah.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 5,
      },
      {
        meshName: "AG_REVIEW",
        title: "Review",
        description: "Tahap evaluasi hasil kerja dan feedback dari stakeholder.",
        content: "Sprint Review diadakan di akhir sprint untuk mendemonstrasikan hasil kerja yang telah selesai kepada stakeholder. Tim menunjukkan fitur-fitur baru yang telah berfungsi dan menerima feedback langsung. Feedback ini menjadi masukan berharga untuk perencanaan sprint berikutnya dan penyesuaian Product Backlog.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 6,
      },
    ];

    for (const step of steps) {
      await db
        .insert(schema.methodSteps)
        .values({ methodId: agile[0].id, ...step })
        .onConflictDoNothing()
        .execute();
    }
  }

  if (rad[0]) {
    const steps = [
      {
        meshName: "RAD_REQUIREMENT",
        title: "Requirement Planning",
        description: "Tahap identifikasi kebutuhan proyek secara awal.",
        content: "Requirement Planning dalam RAD adalah tahap awal di mana stakeholder dan pengembang melakukan brainstorming untuk mengidentifikasi kebutuhan proyek. Berbeda dengan Waterfall, tahap ini dilakukan secara singkat dan fokus pada kebutuhan inti. Tim membuat daftar kebutuhan utama tanpa terlalu mendetail, karena detail akan dikembangkan melalui prototipe interaktif.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 1,
      },
      {
        meshName: "RAD_DESIGN",
        title: "User Design",
        description: "Tahap desain prototipe interaktif dengan feedback pengguna.",
        content: "User Design adalah tahap kunci dalam RAD di mana pengembang dan pengguna akhir bekerja sama secara intensif untuk mendesain prototipe. Prototipe ini terus dimodifikasi berdasarkan feedback langsung dari pengguna. Pendekatan ini memungkinkan identifikasi masalah dan perubahan kebutuhan secara dini, sehingga mengurangi risiko kesalahan desain yang costly.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 2,
      },
      {
        meshName: "RAD_CONSTRUCTION",
        title: "Construction",
        description: "Tahap pembangunan sistem final dengan tools otomatisasi.",
        content: "Construction adalah tahap di mana prototipe yang telah divalidasi dikembangkan menjadi sistem production-ready. Pengembangan dilakukan secara cepat menggunakan rapid application development tools, code generators, dan framework yang mempercepat proses coding. Iterasi pembangunan dilakukan dalam siklus pendek untuk memastikan kualitas tetap terjaga.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 3,
      },
      {
        meshName: "RAD_CUTOVER",
        title: "Cutover",
        description: "Tahap penyebaran sistem ke lingkungan produksi.",
        content: "Cutover adalah tahap akhir di mana sistem yang telah selesai dibangun dan diuji disebarkan ke lingkungan produksi. Proses ini meliputi migrasi data, pelatihan pengguna, dan transisi dari sistem lama ke sistem baru. Tim memastikan tidak ada gangguan terhadap operasi bisnis selama proses transisi berlangsung.",
        imageUrl: null,
        audioUrl: null,
        stepOrder: 4,
      },
    ];

    for (const step of steps) {
      await db
        .insert(schema.methodSteps)
        .values({ methodId: rad[0].id, ...step })
        .onConflictDoNothing()
        .execute();
    }
  }

  const stepsCount = await db.select().from(schema.methodSteps);
  console.log(`Seed completed. Total steps: ${stepsCount.length}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
