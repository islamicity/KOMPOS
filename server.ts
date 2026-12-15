import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
} from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type {
  AssistantExecutedAction,
  AssistantPersona,
  AssistantReasoningDepth,
  BudgetLineItem,
  CareTask,
  CommunityPartner,
  DevelopmentStage,
  FarmFinanceEntry,
  HarvestRecord,
  KomposCloudState,
  MarketPriceItem,
  NavSection,
  OfflineMutation,
  OrderStatus,
  SdgFeatureItem,
  WeatherForecast,
} from './src/types/kompos.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/m4a',
]);
const ALLOWED_TASK_TYPES = new Set<CareTask['type']>([
  'Penyiraman',
  'Pemupukan',
  'Kompos',
  'Inspeksi',
]);
const ALLOWED_FINANCE_CATEGORIES = new Set<FarmFinanceEntry['category']>([
  'Penjualan Panen',
  'Penjualan Kompos',
  'Bibit & Media',
  'Pupuk & Organik',
  'Irigasi & Listrik IoT',
  'APD & Kesehatan',
  'Distribusi',
]);
const ALLOWED_SECTIONS: Record<Exclude<NavSection, 'assistant'>, string> = {
  overview: 'Beranda & Arsitektur',
  sdgs: 'Dampak SDGs & K3',
  reports: 'Proposal & PDF',
  iot: 'Lahan, IoT & Cuaca',
  scanner: 'Pemindai AI & Panduan',
  calendar: 'Kalender & Kalkulator',
  marketplace: 'Marketplace & Harga',
  analytics: 'Analitik & Ekspor',
  community: 'Forum & Galeri',
};

const ASSISTANT_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'toggle_drip_irrigation',
    description:
      'Mengaktifkan atau mematikan katup irigasi tetes otomatis (drip irrigation) pada lahan KOMPOS tertentu saat diminta pengguna.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        plotId: {
          type: Type.STRING,
          description: 'ID lahan (contoh: plot-01, plot-02, plot-03) atau nama lahannya.',
        },
        active: {
          type: Type.BOOLEAN,
          description: 'true untuk menyalakan irigasi, false untuk mematikan irigasi.',
        },
        reason: {
          type: Type.STRING,
          description: 'Alasan singkat tindakan irigasi.',
        },
      },
      required: ['plotId', 'active'],
    },
  },
  {
    name: 'toggle_fertigation',
    description:
      'Mengaktifkan atau mematikan fertigasi pupuk organik cair (POC) otomatis pada lahan tertentu.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        plotId: {
          type: Type.STRING,
          description: 'ID lahan (contoh: plot-01, plot-02, plot-03) atau nama lahannya.',
        },
        active: {
          type: Type.BOOLEAN,
          description: 'true untuk mengaktifkan fertigasi, false untuk mematikan.',
        },
        reason: {
          type: Type.STRING,
          description: 'Alasan singkat perubahan fertigasi.',
        },
      },
      required: ['plotId', 'active'],
    },
  },
  {
    name: 'update_moisture_threshold',
    description:
      'Mengubah ambang batas kelembapan tanah pemicu irigasi otomatis (dalam persen, 25 sampai 85).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        plotId: {
          type: Type.STRING,
          description: 'ID lahan (contoh: plot-01, plot-02, plot-03) atau nama lahannya.',
        },
        thresholdPct: {
          type: Type.NUMBER,
          description: 'Ambang kelembapan tanah baru dalam persen (25 hingga 85).',
        },
        reason: {
          type: Type.STRING,
          description: 'Alasan penyesuaian ambang batas.',
        },
      },
      required: ['plotId', 'thresholdPct'],
    },
  },
  {
    name: 'create_care_task',
    description:
      'Menambahkan jadwal tugas perawatan baru (penyiraman, pemupukan, kompos, atau inspeksi) ke kalender KOMPOS.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        plotId: {
          type: Type.STRING,
          description: 'ID lahan atau nama lahan target.',
        },
        title: {
          type: Type.STRING,
          description: 'Judul tugas yang singkat dan jelas.',
        },
        type: {
          type: Type.STRING,
          description: 'Salah satu dari: Penyiraman, Pemupukan, Kompos, Inspeksi.',
        },
        date: {
          type: Type.STRING,
          description: 'Tanggal format YYYY-MM-DD. Jika tidak disebut, gunakan hari ini.',
        },
        time: {
          type: Type.STRING,
          description: 'Jam format HH:mm, misalnya 07:00 atau 16:30.',
        },
        dosageNote: {
          type: Type.STRING,
          description: 'Catatan dosis, durasi, atau panduan kerja praktis.',
        },
      },
      required: ['plotId', 'title', 'type', 'dosageNote'],
    },
  },
  {
    name: 'record_finance_entry',
    description:
      'Mencatat transaksi pemasukan atau pengeluaran baru pada buku kas usaha tani kelompok tani KOMPOS.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          description: 'Salah satu dari: Pemasukan atau Pengeluaran.',
        },
        category: {
          type: Type.STRING,
          description:
            'Salah satu dari: Penjualan Panen, Penjualan Kompos, Bibit & Media, Pupuk & Organik, Irigasi & Listrik IoT, APD & Kesehatan, Distribusi.',
        },
        description: {
          type: Type.STRING,
          description: 'Uraian singkat transaksi.',
        },
        amountIdr: {
          type: Type.NUMBER,
          description: 'Nominal uang dalam Rupiah (angka positif tanpa titik/koma).',
        },
        plotName: {
          type: Type.STRING,
          description: 'Nama lahan terkait (opsional).',
        },
      },
      required: ['type', 'category', 'description', 'amountIdr'],
    },
  },
  {
    name: 'log_hydration_break',
    description:
      'Mencatat tambahan konsumsi air minum bersih & jeda istirahat teduh petani hari ini (kesehatan kerja SDG 3).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        glassesToAdd: {
          type: Type.INTEGER,
          description: 'Jumlah gelas air minum yang ditambahkan (1 sampai 4).',
        },
      },
      required: ['glassesToAdd'],
    },
  },
  {
    name: 'add_sdg_feature',
    description:
      'Menambahkan inisiatif/fitur pengembangan baru ke Peta Jalan SDGs KOMPOS (Validator SDGs) lengkap dengan kode SDGs dan metrik dampak terukur.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Nama fitur atau program kerja pengembangan KOMPOS.',
        },
        sdgCodes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Daftar kode SDGs terkait, contoh ["SDG 2", "SDG 6", "SDG 12"].',
        },
        evidenceMetric: {
          type: Type.STRING,
          description: 'Indikator dampak nyata yang dapat diukur (contoh: penghematan air >= 40%).',
        },
        beneficiaryGroup: {
          type: Type.STRING,
          description: 'Kelompok petani atau penerima manfaat sasaran.',
        },
        stage: {
          type: Type.STRING,
          description: 'Tahap pengembangan: Ideasi, Prototipe, atau Uji Coba Lapangan.',
        },
      },
      required: ['name', 'sdgCodes', 'evidenceMetric', 'beneficiaryGroup'],
    },
  },
  {
    name: 'advance_sdg_feature_stage',
    description:
      'Memperbarui tahap pengembangan fitur SDGs yang sudah ada (Ideasi, Prototipe, atau Uji Coba Lapangan).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        featureIdOrName: {
          type: Type.STRING,
          description: 'ID fitur (misal sdgf-2) atau potongan nama fiturnya.',
        },
        stage: {
          type: Type.STRING,
          description: 'Tahap tujuan: Ideasi, Prototipe, atau Uji Coba Lapangan.',
        },
      },
      required: ['featureIdOrName', 'stage'],
    },
  },
  {
    name: 'register_community_partner',
    description:
      'Mendaftarkan mitra baru ke ekosistem Kemitraan SDG 17 KOMPOS (penyuluh, lembaga keuangan mikro, akademisi, offtaker, atau KWT perempuan).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Nama institusi, komunitas, atau mitra.',
        },
        category: {
          type: Type.STRING,
          description:
            'Salah satu dari: Penyuluh Pertanian, Keuangan Mikro, Akademisi & Riset, Offtaker & Pasar, Kelompok Tani Perempuan.',
        },
        region: {
          type: Type.STRING,
          description: 'Wilayah operasional mitra.',
        },
        roleNote: {
          type: Type.STRING,
          description: 'Peran strategis mitra dalam pengembangan KOMPOS.',
        },
        contact: {
          type: Type.STRING,
          description: 'Nomor telepon atau email kontak mitra.',
        },
      },
      required: ['name', 'category', 'region', 'roleNote'],
    },
  },
  {
    name: 'draft_proposal_studio',
    description:
      'Mengisi atau memperbarui draf proposal pendanaan & Rencana Anggaran Biaya (RAB) di modul Proposal & PDF KOMPOS agar siap diunduh menjadi dokumen PDF resmi.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        proposalTitle: {
          type: Type.STRING,
          description: 'Judul resmi proposal pendanaan atau laporan koperasi.',
        },
        recipientName: {
          type: Type.STRING,
          description: 'Nama mitra/donatur/lembaga tujuan proposal.',
        },
        executiveSummary: {
          type: Type.STRING,
          description: 'Ringkasan eksekutif 1–2 paragraf berbasis angka aktual KOMPOS.',
        },
        budgetItems: {
          type: Type.ARRAY,
          description: 'Daftar pos anggaran RAB baru (opsional jika ingin memperbarui RAB).',
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              sdgTag: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              unit: { type: Type.STRING },
              unitCostIdr: { type: Type.NUMBER },
            },
            required: ['title', 'sdgTag', 'quantity', 'unit', 'unitCostIdr'],
          },
        },
      },
      required: ['proposalTitle', 'executiveSummary'],
    },
  },
  {
    name: 'record_harvest_log',
    description:
      'Mencatat laporan hasil panen baru pada lahan koperasi KOMPOS.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        plotId: {
          type: Type.STRING,
          description: 'ID lahan atau nama lahan asal panen.',
        },
        commodity: {
          type: Type.STRING,
          description: 'Nama komoditas yang dipanen.',
        },
        weightKg: {
          type: Type.NUMBER,
          description: 'Bobot hasil panen dalam kilogram.',
        },
        grade: {
          type: Type.STRING,
          description: 'Mutu panen: Grade A, Grade B, atau Grade C.',
        },
        revenueIdr: {
          type: Type.NUMBER,
          description: 'Estimasi nilai panen dalam Rupiah.',
        },
        notes: {
          type: Type.STRING,
          description: 'Catatan kondisi panen.',
        },
      },
      required: ['plotId', 'commodity', 'weightKg', 'grade', 'revenueIdr'],
    },
  },
  {
    name: 'navigate_module',
    description:
      'Membuka halaman modul tertentu di aplikasi KOMPOS saat pengguna ingin melihat atau menuju modul tersebut.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        section: {
          type: Type.STRING,
          description:
            'Salah satu dari: overview, sdgs, reports, iot, scanner, calendar, marketplace, analytics, community.',
        },
        reason: {
          type: Type.STRING,
          description: 'Alasan singkat membuka modul tersebut.',
        },
      },
      required: ['section'],
    },
  },
];

function formatAiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || 'Terjadi kesalahan layanan AI.');
  const upper = raw.toUpperCase();
  if (
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API KEY NOT VALID')
  ) {
    return {
      status: 403,
      message:
        'Akses kunci API belum valid atau ditolak. Silakan periksa pengaturan kunci pada panel Settings > Secrets.',
    };
  }
  if (upper.includes('RESOURCE_EXHAUSTED') || upper.includes('429') || upper.includes('QUOTA')) {
    return {
      status: 429,
      message:
        'Kuota permintaan sementara sedang penuh. Coba beberapa saat lagi atau periksa paket kunci API di Settings > Secrets.',
    };
  }
  if (upper.includes('NOT_FOUND') || upper.includes('404')) {
    return {
      status: 404,
      message: 'Konfigurasi layanan tidak ditemukan di server. Silakan muat ulang atau coba kembali.',
    };
  }
  return {
    status: 500,
    message: raw.length > 260 ? `${raw.slice(0, 260)}...` : raw,
  };
}

function stripMarkdownForSpeech(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\|/g, ', ')
    .replace(/[*_~>-]{1,3}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const TODAY = new Date().toISOString().slice(0, 10);

const seedState: KomposCloudState = {
  lastSyncedAt: new Date().toISOString(),
  plots: [
    {
      id: 'plot-01',
      name: 'Greenhouse Merapi Blok A',
      owner: 'Budi Santoso',
      location: 'Sleman, DI Yogyakarta',
      areaSqm: 420,
      commodity: 'Cabai Rawit Merah & Tomat Organik',
      phase: 'Generatif',
      soilMoisturePct: 64,
      moistureThresholdPct: 55,
      microTempC: 26.4,
      airHumidityPct: 71,
      soilPh: 6.4,
      ecNutrientMs: 1.85,
      dripIrrigationOn: true,
      fertigationOn: false,
      compostRatioPct: 78,
      waterSavedLiters: 1480,
      lastUpdated: new Date().toISOString(),
      sharedWith: [
        {
          id: 'mem-1',
          name: 'Siti Aminah',
          role: 'Agronom',
          location: 'Koperasi Tani Sleman',
        },
        {
          id: 'mem-2',
          name: 'Dedi Kurniawan',
          role: 'Operator Irigasi',
          location: 'Blok Timur',
        },
      ],
      growthLogs: [
        {
          id: 'gl-1',
          date: '2026-11-10',
          heightCm: 48,
          leafCount: 24,
          healthIndex: 88,
          note: 'Fase vegetatif akhir, aplikasi kompos vermikultur 2 kg/bedeng.',
          recordedBy: 'Budi Santoso',
        },
        {
          id: 'gl-2',
          date: '2026-11-18',
          heightCm: 62,
          leafCount: 34,
          healthIndex: 92,
          note: 'Muncul bakal bunga serempak, irigasi tetes otomatis stabil 2x/hari.',
          recordedBy: 'Siti Aminah',
        },
        {
          id: 'gl-3',
          date: '2026-11-26',
          heightCm: 74,
          leafCount: 42,
          healthIndex: 95,
          note: 'Buah muda sehat tanpa bercak daun, fertigasi POC organik aktif.',
          recordedBy: 'Budi Santoso',
        },
      ],
    },
    {
      id: 'plot-02',
      name: 'Kebun Urban Pakcoy Lembang',
      owner: 'Rina Kusuma',
      location: 'Lembang, Bandung Barat',
      areaSqm: 180,
      commodity: 'Pakcoy Organik & Selada Romaine',
      phase: 'Siap Panen',
      soilMoisturePct: 43,
      moistureThresholdPct: 58,
      microTempC: 22.8,
      airHumidityPct: 76,
      soilPh: 6.6,
      ecNutrientMs: 1.55,
      dripIrrigationOn: false,
      fertigationOn: false,
      compostRatioPct: 85,
      waterSavedLiters: 920,
      lastUpdated: new Date().toISOString(),
      sharedWith: [
        {
          id: 'mem-3',
          name: 'Agus Pratama',
          role: 'Pemantau',
          location: 'Komunitas Kebun Rumah',
        },
      ],
      growthLogs: [
        {
          id: 'gl-4',
          date: '2026-11-12',
          heightCm: 11,
          leafCount: 8,
          healthIndex: 84,
          note: 'Pindah tanam bibit ke media kompos kokopit.',
          recordedBy: 'Rina Kusuma',
        },
        {
          id: 'gl-5',
          date: '2026-11-20',
          heightCm: 18,
          leafCount: 14,
          healthIndex: 90,
          note: 'Daun melebar hijau pekat, bebas ulat grayak.',
          recordedBy: 'Rina Kusuma',
        },
        {
          id: 'gl-6',
          date: '2026-11-28',
          heightCm: 24,
          leafCount: 19,
          healthIndex: 94,
          note: 'Siap panen Grade A, bobot rata-rata 210g per rumpun.',
          recordedBy: 'Agus Pratama',
        },
      ],
    },
    {
      id: 'plot-03',
      name: 'Sirkular Bioflok & Kompos Batu',
      owner: 'Hendra Wijaya',
      location: 'Kota Batu, Jawa Timur',
      areaSqm: 310,
      commodity: 'Tomat Cherry & Kompos Mandiri',
      phase: 'Vegetatif',
      soilMoisturePct: 68,
      moistureThresholdPct: 60,
      microTempC: 24.1,
      airHumidityPct: 74,
      soilPh: 6.3,
      ecNutrientMs: 1.92,
      dripIrrigationOn: true,
      fertigationOn: true,
      compostRatioPct: 92,
      waterSavedLiters: 1750,
      lastUpdated: new Date().toISOString(),
      sharedWith: [],
      growthLogs: [
        {
          id: 'gl-7',
          date: '2026-11-15',
          heightCm: 32,
          leafCount: 16,
          healthIndex: 89,
          note: 'Pemanfaatan air buangan kolam lele bioflok sebagai nutrisi fertigasi.',
          recordedBy: 'Hendra Wijaya',
        },
        {
          id: 'gl-8',
          date: '2026-11-25',
          heightCm: 49,
          leafCount: 28,
          healthIndex: 93,
          note: 'Pertumbuhan batang kokoh, efisiensi pupuk kimia turun 72%.',
          recordedBy: 'Hendra Wijaya',
        },
      ],
    },
  ],
  harvests: [
    {
      id: 'harv-1',
      plotId: 'plot-01',
      plotName: 'Greenhouse Merapi Blok A',
      commodity: 'Cabai Rawit Merah Organik',
      weightKg: 84.5,
      grade: 'Grade A',
      date: '2026-11-24',
      revenueIdr: 4056000,
      photoUrl: '/src/assets/images/kompos_harvest_chili_1795952209355.jpg',
      aiNotes: 'Kematangan seragam 96%, kadar air kulit optimal, bebas bercak antraknosa.',
      farmerName: 'Budi Santoso',
    },
    {
      id: 'harv-2',
      plotId: 'plot-02',
      plotName: 'Kebun Urban Pakcoy Lembang',
      commodity: 'Pakcoy Hidro-Kompos',
      weightKg: 52.0,
      grade: 'Grade A',
      date: '2026-11-27',
      revenueIdr: 1300000,
      photoUrl: '/src/assets/images/kompos_leaf_sample_1795952209937.jpg',
      aiNotes: 'Daun renyah segar, klorofil merata, memenuhi standar ritel koperasi.',
      farmerName: 'Rina Kusuma',
    },
    {
      id: 'harv-3',
      plotId: 'plot-03',
      plotName: 'Sirkular Bioflok & Kompos Batu',
      commodity: 'Kompos Vermikultur Matang',
      weightKg: 320.0,
      grade: 'Grade A',
      date: '2026-11-28',
      revenueIdr: 1920000,
      photoUrl: '/src/assets/images/kompos_compost_circular_1795952209547.jpg',
      aiNotes: 'Rasio C/N seimbang, tekstur remah gelap, pH netral 6.8.',
      farmerName: 'Hendra Wijaya',
    },
  ],
  products: [
    {
      id: 'prod-1',
      title: 'Cabai Rawit & Tomat Organik Segar',
      category: 'Hasil Panen',
      sellerName: 'Budi Santoso',
      originPlot: 'Greenhouse Merapi Blok A',
      priceIdr: 46000,
      unit: 'kg',
      stock: 64,
      grade: 'Grade A Koperasi',
      farmerSharePct: 88,
      coopFeePct: 7,
      socialFundPct: 5,
      imageUrl: '/src/assets/images/kompos_harvest_chili_1795952209355.jpg',
      description: 'Dipanen pagi hari dari rumah kaca irigasi tetes, bebas residu pestisida sintetis.',
    },
    {
      id: 'prod-2',
      title: 'Pakcoy Organik Media Kompos',
      category: 'Hasil Panen',
      sellerName: 'Rina Kusuma',
      originPlot: 'Kebun Urban Pakcoy Lembang',
      priceIdr: 24000,
      unit: 'kg',
      stock: 42,
      grade: 'Grade A Segar',
      farmerSharePct: 88,
      coopFeePct: 7,
      socialFundPct: 5,
      imageUrl: '/src/assets/images/kompos_leaf_sample_1795952209937.jpg',
      description: 'Sayuran daun segar dipupuk dengan pupuk organik cair fermentasi mandiri.',
    },
    {
      id: 'prod-3',
      title: 'Kompos Vermikultur Sirkular (25 kg)',
      category: 'Kompos & Media',
      sellerName: 'Hendra Wijaya',
      originPlot: 'Sirkular Bioflok & Kompos Batu',
      priceIdr: 75000,
      unit: 'karung',
      stock: 38,
      grade: 'Standar SNI Organik',
      farmerSharePct: 86,
      coopFeePct: 8,
      socialFundPct: 6,
      imageUrl: '/src/assets/images/kompos_compost_circular_1795952209547.jpg',
      description: 'Media tanam kaya mikroba pengurai dari daur ulang limbah pasar dan serasah kebun.',
    },
    {
      id: 'prod-4',
      title: 'Paket Node IoT Irigasi Tetes KOMPOS',
      category: 'Sarana IoT & Bibit',
      sellerName: 'Unit Teknik Koperasi',
      originPlot: 'Bengkel Otomatisasi KOMPOS',
      priceIdr: 485000,
      unit: 'unit',
      stock: 15,
      grade: 'Teruji Lapangan',
      farmerSharePct: 82,
      coopFeePct: 10,
      socialFundPct: 8,
      imageUrl: '/src/assets/images/kompos_hero_smartfarm_1795952210147.jpg',
      description: 'Sensor kelembapan tanah + katup solenoid 12V + modul Wi-Fi/offline buffer untuk lahan 200 m².',
    },
  ],
  orders: [
    {
      id: 'ORD-2611-01',
      productId: 'prod-1',
      productTitle: 'Cabai Rawit & Tomat Organik Segar',
      quantity: 12,
      totalIdr: 552000,
      paymentMethod: 'QRIS Koperasi',
      status: 'Dalam Pengiriman',
      buyerName: 'Warung Segar Nusantara',
      createdAt: '2026-11-28T07:15:00Z',
      updatedAt: '2026-11-28T11:30:00Z',
      distributionEfficiencyPct: 94,
    },
    {
      id: 'ORD-2611-02',
      productId: 'prod-3',
      productTitle: 'Kompos Vermikultur Sirkular (25 kg)',
      quantity: 4,
      totalIdr: 300000,
      paymentMethod: 'Saldo Anggota KOMPOS',
      status: 'Selesai',
      buyerName: 'Rina Kusuma',
      createdAt: '2026-11-27T14:20:00Z',
      updatedAt: '2026-11-28T09:00:00Z',
      distributionEfficiencyPct: 97,
    },
  ],
  tasks: [
    {
      id: 'task-1',
      plotId: 'plot-01',
      plotName: 'Greenhouse Merapi Blok A',
      title: 'Irigasi Tetes Pagi Otomatis',
      type: 'Penyiraman',
      date: TODAY,
      time: '06:30',
      dosageNote: 'Durasi 18 menit · 1.2 L/titik',
      weatherAdjusted: true,
      completed: true,
    },
    {
      id: 'task-2',
      plotId: 'plot-02',
      plotName: 'Kebun Urban Pakcoy Lembang',
      title: 'Penyiraman Koreksi Kelembapan (43%)',
      type: 'Penyiraman',
      date: TODAY,
      time: '16:00',
      dosageNote: 'Target naik ke 60% · 0.8 L/titik',
      weatherAdjusted: true,
      completed: false,
    },
    {
      id: 'task-3',
      plotId: 'plot-01',
      plotName: 'Greenhouse Merapi Blok A',
      title: 'Fertigasi Pupuk Organik Cair (KNO3 Alami)',
      type: 'Pemupukan',
      date: TODAY,
      time: '08:00',
      dosageNote: '15 mL POC / 10 L air irigasi',
      weatherAdjusted: false,
      completed: false,
    },
    {
      id: 'task-4',
      plotId: 'plot-03',
      plotName: 'Sirkular Bioflok & Kompos Batu',
      title: 'Pembalikan Tumpukan Kompos & Cek Suhu Inti',
      type: 'Kompos',
      date: TODAY,
      time: '10:30',
      dosageNote: 'Pastikan suhu inti 52–58°C & kelembapan 55%',
      weatherAdjusted: false,
      completed: false,
    },
  ],
  posts: [
    {
      id: 'post-1',
      author: 'Budi Santoso',
      location: 'Sleman, DIY',
      topic: 'Irigasi & IoT',
      title: 'Penghematan air 42% setelah pasang solenoid otomatis berbasis ambang 55%',
      body: 'Sebelumnya kami menyiram terjadwal pagi-sore tanpa melihat kelembapan tanah. Setelah memakai sensor KOMPOS, pompa hanya aktif saat sensor membaca di bawah 55%, tagihan listrik turun dan akar cabai jauh lebih sehat.',
      likes: 28,
      createdAt: '2026-11-27T08:40:00Z',
      replies: [
        {
          id: 'rep-1',
          author: 'Siti Aminah',
          role: 'Agronom Koperasi',
          content: 'Setuju Pak Budi! Jangan lupa bersihkan filter cakram drip setiap 2 minggu supaya mampat tidak terjadi saat pakai POC.',
          createdAt: '2026-11-27T09:15:00Z',
        },
      ],
    },
    {
      id: 'post-2',
      author: 'Rina Kusuma',
      location: 'Lembang, Bandung Barat',
      topic: 'Pemula',
      title: 'Tips pemula berkebun pakcoy di halaman rumah dengan kompos mandiri',
      body: 'Untuk teman-teman yang baru mulai berkebun di rumah: campurkan 2 bagian kompos matang dengan 1 bagian sekam bakar dan 1 bagian tanah gembur. Gunakan kalkulator dosis KOMPOS agar tidak kelebihan nutrisi di minggu pertama.',
      likes: 19,
      createdAt: '2026-11-28T13:10:00Z',
      replies: [],
    },
  ],
  financeEntries: [
    {
      id: 'fin-1',
      date: '2026-12-02',
      type: 'Pemasukan',
      category: 'Penjualan Panen',
      description: 'Penjualan cabai rawit organik via Koperasi KOMPOS (84,5 kg)',
      amountIdr: 4056000,
      plotName: 'Greenhouse Merapi Blok A',
    },
    {
      id: 'fin-2',
      date: '2026-12-04',
      type: 'Pengeluaran',
      category: 'Pupuk & Organik',
      description: 'Bahan dekomposer EM4, molase, dan sekam bakar sirkular',
      amountIdr: 340000,
      plotName: 'Greenhouse Merapi Blok A',
    },
    {
      id: 'fin-3',
      date: '2026-12-06',
      type: 'Pengeluaran',
      category: 'Irigasi & Listrik IoT',
      description: 'Token listrik pompa tetes & filter cakram cadangan',
      amountIdr: 185000,
      plotName: 'Kebun Urban Pakcoy Lembang',
    },
    {
      id: 'fin-4',
      date: '2026-12-08',
      type: 'Pengeluaran',
      category: 'APD & Kesehatan',
      description: 'Sarung tangan nitril, masker respirator, & kacamata semprot',
      amountIdr: 220000,
      plotName: 'Greenhouse Merapi Blok A',
    },
    {
      id: 'fin-5',
      date: '2026-12-09',
      type: 'Pemasukan',
      category: 'Penjualan Kompos',
      description: 'Penjualan 320 kg kompos vermikultur matang ke petani mitra',
      amountIdr: 1920000,
      plotName: 'Sirkular Bioflok & Kompos Batu',
    },
    {
      id: 'fin-6',
      date: '2026-12-10',
      type: 'Pemasukan',
      category: 'Penjualan Panen',
      description: 'Panen pakcoy hidro-kompos Grade A (52 kg)',
      amountIdr: 1300000,
      plotName: 'Kebun Urban Pakcoy Lembang',
    },
  ],
  safetyChecklist: [
    { id: 'saf-1', label: 'Masker respirator / kain berlapis terpasang saat meracik pupuk cair atau pestisida nabati', category: 'APD', checked: true },
    { id: 'saf-2', label: 'Sarung tangan nitril atau karet tahan bahan kimia dipakai tanpa sobek', category: 'APD', checked: true },
    { id: 'saf-3', label: 'Sepatu bot tertutup, baju lengan panjang, dan kacamata pelindung lengkap', category: 'APD', checked: false },
    { id: 'saf-4', label: 'Arah angin diperiksa sebelum penyemprotan (tidak melawan arah angin)', category: 'Pestisida', checked: false },
    { id: 'saf-5', label: 'Botol air minum bersih terpisah dari wadah pupuk/pestisida & siap di area teduh', category: 'Lapangan', checked: true },
    { id: 'saf-6', label: 'Sabun dan air mengalir tersedia untuk cuci tangan & ganti pakaian pascakerja', category: 'Lapangan', checked: false },
  ],
  hydrationCountToday: 4,
  lastRestBreakAt: '09:30',
  sdgFeatures: [
    {
      id: 'sdgf-1',
      name: 'Irigasi Tetes Otomatis Berbasis Ambang Kelembapan',
      sdgCodes: ['SDG 2', 'SDG 6', 'SDG 9'],
      evidenceMetric: 'Penghematan air >= 40% & penurunan gagal panen akibat kekeringan',
      beneficiaryGroup: 'Petani lahan hortikultura & petani urban',
      stage: 'Uji Coba Lapangan',
    },
    {
      id: 'sdgf-2',
      name: 'Checklist APD, Pengingat Hidrasi & Akses Puskesmas',
      sdgCodes: ['SDG 3'],
      evidenceMetric: 'Kepatuhan APD >= 85% sesi semprot & jeda hidrasi rutin tiap 2 jam',
      beneficiaryGroup: 'Seluruh petani lapangan & operator penyemprotan',
      stage: 'Prototipe',
    },
    {
      id: 'sdgf-3',
      name: 'Marketplace Koperasi Bagi Hasil 88% & Buku Untung-Rugi',
      sdgCodes: ['SDG 1', 'SDG 5', 'SDG 8'],
      evidenceMetric: 'Kenaikan margin bersih petani +20%–35% & keterlibatan petani perempuan >= 40%',
      beneficiaryGroup: 'Anggota koperasi, petani perempuan & generasi muda tani',
      stage: 'Uji Coba Lapangan',
    },
    {
      id: 'sdgf-4',
      name: 'Kalkulator Kompos Mandiri & Peringatan Cuaca Ekstrem',
      sdgCodes: ['SDG 12', 'SDG 13', 'SDG 15'],
      evidenceMetric: 'Limbah organik terolah >= 300 kg/bulan & pengurangan pupuk kimia >= 60%',
      beneficiaryGroup: 'Klaster bank kompos & kelompok tani desa',
      stage: 'Uji Coba Lapangan',
    },
    {
      id: 'sdgf-5',
      name: 'Mode Hemat Data, Multibahasa Daerah & Panduan Suara',
      sdgCodes: ['SDG 10', 'SDG 5'],
      evidenceMetric: 'Dapat diakses tanpa sinyal (offline-first) dalam 4 bahasa lokal/nasional',
      beneficiaryGroup: 'Petani wilayah terpencil, pemula & pengguna literasi digital beragam',
      stage: 'Prototipe',
    },
  ],
  partners: [
    {
      id: 'prt-1',
      name: 'BPP Penyuluhan Pertanian Sleman',
      category: 'Penyuluh Pertanian',
      region: 'Sleman, DI Yogyakarta',
      roleNote: 'Pendampingan sekolah lapang kompos organik & kalibrasi dosis fertigasi.',
      contact: '(0274) 868-412',
    },
    {
      id: 'prt-2',
      name: 'BMT Tani Sejahtera Mandiri',
      category: 'Keuangan Mikro',
      region: 'Bandung Barat & DIY',
      roleNote: 'Skema pembiayaan mikro ringan tanpa agunan berat untuk paket IoT & bibit.',
      contact: '0812-2900-4410',
    },
    {
      id: 'prt-3',
      name: 'Kelompok Wanita Tani (KWT) Lestari',
      category: 'Kelompok Tani Perempuan',
      region: 'Lembang, Bandung Barat',
      roleNote: 'Produksi pakcoy organik, penyemaian bibit, dan pelatihan keuangan rumah tangga tani.',
      contact: '0813-9411-7822',
    },
    {
      id: 'prt-4',
      name: 'Lab Teknik Pertanian & IoT Terapan',
      category: 'Akademisi & Riset',
      region: 'Kota Batu, Jawa Timur',
      roleNote: 'Pengujian ketahanan sensor kelembapan tanah hemat biaya & kompos bioflok.',
      contact: 'riset.agrotek@kompos-mitra.id',
    },
    {
      id: 'prt-5',
      name: 'Jaringan Warung Segar Nusantara',
      category: 'Offtaker & Pasar',
      region: 'Jabodetabek & Jawa',
      roleNote: 'Serapan rutin hasil panen Grade A koperasi dengan kontrak harga adil mingguan.',
      contact: 'pengadaan@warungsegar.id',
    },
  ],
};

const cloudState: KomposCloudState = structuredClone(seedState);

const baseMarketPrices: MarketPriceItem[] = [
  {
    id: 'mp-1',
    commodity: 'Cabai Rawit Merah',
    unit: 'kg',
    priceIdr: 46500,
    previousPriceIdr: 43000,
    changePct: 8.1,
    marketCenter: 'Pasar Induk Kramat Jati',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mp-2',
    commodity: 'Tomat Organik',
    unit: 'kg',
    priceIdr: 18500,
    previousPriceIdr: 17800,
    changePct: 3.9,
    marketCenter: 'Pasar Induk Caringin',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mp-3',
    commodity: 'Pakcoy Hidro-Kompos',
    unit: 'kg',
    priceIdr: 24000,
    previousPriceIdr: 24500,
    changePct: -2.0,
    marketCenter: 'Sentra Sayur Lembang',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mp-4',
    commodity: 'Bawang Merah Brebes',
    unit: 'kg',
    priceIdr: 36000,
    previousPriceIdr: 34200,
    changePct: 5.3,
    marketCenter: 'Pasar Induk Brebes',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mp-5',
    commodity: 'Kompos Vermikultur SNI',
    unit: '25 kg',
    priceIdr: 75000,
    previousPriceIdr: 75000,
    changePct: 0.0,
    marketCenter: 'Koperasi KOMPOS Pusat',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mp-6',
    commodity: 'Ikan Lele Bioflok Segar',
    unit: 'kg',
    priceIdr: 26500,
    previousPriceIdr: 25500,
    changePct: 3.9,
    marketCenter: 'Sentra Perikanan Batu',
    updatedAt: new Date().toISOString(),
  },
];

function applyMutation(mut: OfflineMutation) {
  const p = mut.payload;
  switch (mut.type) {
    case 'toggle_irrigation': {
      const plot = cloudState.plots.find((item) => item.id === p.plotId);
      if (plot) {
        const wasActive = plot.dripIrrigationOn;
        plot.dripIrrigationOn = Boolean(p.active);
        if (!wasActive && plot.dripIrrigationOn) {
          plot.soilMoisturePct = Math.min(82, plot.soilMoisturePct + 6);
          plot.waterSavedLiters += 24;
        }
        plot.lastUpdated = new Date().toISOString();
      }
      break;
    }
    case 'toggle_fertigation': {
      const plot = cloudState.plots.find((item) => item.id === p.plotId);
      if (plot) {
        plot.fertigationOn = Boolean(p.active);
        plot.lastUpdated = new Date().toISOString();
      }
      break;
    }
    case 'update_threshold': {
      const plot = cloudState.plots.find((item) => item.id === p.plotId);
      if (plot && typeof p.threshold === 'number') {
        plot.moistureThresholdPct = p.threshold;
        plot.lastUpdated = new Date().toISOString();
      }
      break;
    }
    case 'calibrate_ph': {
      const plot = cloudState.plots.find((item) => item.id === p.plotId);
      if (plot && typeof p.soilPh === 'number') {
        plot.soilPh = Math.min(8.8, Math.max(4.2, Number(p.soilPh.toFixed(2))));
        plot.lastUpdated = new Date().toISOString();
      }
      break;
    }
    case 'add_growth_log': {
      const plot = cloudState.plots.find((item) => item.id === p.plotId);
      if (plot && p.log) {
        const log = p.log as KomposCloudState['plots'][number]['growthLogs'][number];
        if (!plot.growthLogs.some((g) => g.id === log.id)) {
          plot.growthLogs.push(log);
          plot.lastUpdated = new Date().toISOString();
        }
      }
      break;
    }
    case 'add_harvest': {
      const harvest = p.harvest as KomposCloudState['harvests'][number] | undefined;
      if (harvest && !cloudState.harvests.some((h) => h.id === harvest.id)) {
        cloudState.harvests.unshift(harvest);
      }
      break;
    }
    case 'share_plot': {
      const plot = cloudState.plots.find((item) => item.id === p.plotId);
      const member = p.member as KomposCloudState['plots'][number]['sharedWith'][number] | undefined;
      if (plot && member && !plot.sharedWith.some((m) => m.id === member.id)) {
        plot.sharedWith.push(member);
      }
      break;
    }
    case 'add_task': {
      const task = p.task as KomposCloudState['tasks'][number] | undefined;
      if (task && !cloudState.tasks.some((t) => t.id === task.id)) {
        cloudState.tasks.unshift(task);
      }
      break;
    }
    case 'toggle_task': {
      const task = cloudState.tasks.find((t) => t.id === p.taskId);
      if (task) {
        task.completed = Boolean(p.completed);
      }
      break;
    }
    case 'create_order': {
      const order = p.order as KomposCloudState['orders'][number] | undefined;
      if (order && !cloudState.orders.some((o) => o.id === order.id)) {
        cloudState.orders.unshift(order);
        const prod = cloudState.products.find((pr) => pr.id === order.productId);
        if (prod) {
          prod.stock = Math.max(0, prod.stock - order.quantity);
        }
      }
      break;
    }
    case 'advance_order': {
      const order = cloudState.orders.find((o) => o.id === p.orderId);
      if (order && typeof p.status === 'string') {
        order.status = p.status as OrderStatus;
        order.updatedAt = new Date().toISOString();
      }
      break;
    }
    case 'add_post': {
      const post = p.post as KomposCloudState['posts'][number] | undefined;
      if (post && !cloudState.posts.some((item) => item.id === post.id)) {
        cloudState.posts.unshift(post);
      }
      break;
    }
    case 'add_reply': {
      const post = cloudState.posts.find((item) => item.id === p.postId);
      const reply = p.reply as KomposCloudState['posts'][number]['replies'][number] | undefined;
      if (post && reply && !post.replies.some((r) => r.id === reply.id)) {
        post.replies.push(reply);
      }
      break;
    }
    case 'add_finance_entry': {
      const entry = p.entry as KomposCloudState['financeEntries'][number] | undefined;
      if (entry && !cloudState.financeEntries.some((f) => f.id === entry.id)) {
        cloudState.financeEntries.unshift(entry);
      }
      break;
    }
    case 'delete_finance_entry': {
      if (typeof p.entryId === 'string') {
        cloudState.financeEntries = cloudState.financeEntries.filter((f) => f.id !== p.entryId);
      }
      break;
    }
    case 'toggle_safety_item': {
      const item = cloudState.safetyChecklist.find((s) => s.id === p.itemId);
      if (item) {
        item.checked = Boolean(p.checked);
      }
      break;
    }
    case 'reset_safety_checklist': {
      cloudState.safetyChecklist = cloudState.safetyChecklist.map((s) => ({
        ...s,
        checked: false,
      }));
      break;
    }
    case 'log_hydration': {
      if (typeof p.count === 'number') {
        cloudState.hydrationCountToday = p.count;
      }
      if (typeof p.timeLabel === 'string') {
        cloudState.lastRestBreakAt = p.timeLabel;
      }
      break;
    }
    case 'add_sdg_feature': {
      const feature = p.feature as KomposCloudState['sdgFeatures'][number] | undefined;
      if (feature && !cloudState.sdgFeatures.some((f) => f.id === feature.id)) {
        cloudState.sdgFeatures.unshift(feature);
      }
      break;
    }
    case 'cycle_sdg_feature': {
      const feature = cloudState.sdgFeatures.find((f) => f.id === p.featureId);
      if (feature && typeof p.stage === 'string') {
        feature.stage = p.stage as KomposCloudState['sdgFeatures'][number]['stage'];
      }
      break;
    }
    case 'add_partner': {
      const partner = p.partner as KomposCloudState['partners'][number] | undefined;
      if (partner && !cloudState.partners.some((pt) => pt.id === partner.id)) {
        cloudState.partners.unshift(partner);
      }
      break;
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.use((req, res, next) => {
    if (req.path === '/sw.js') {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'kompos-platform', time: new Date().toISOString() });
  });

  app.get('/api/state', (_req, res) => {
    res.json(cloudState);
  });

  app.get('/api/iot/telemetry', (req, res) => {
    const plotId = typeof req.query.plotId === 'string' ? req.query.plotId : '';
    const plot =
      cloudState.plots.find((item) => item.id === plotId) || cloudState.plots[0];
    if (!plot) {
      res.status(404).json({ error: 'Lahan tidak ditemukan.' });
      return;
    }
    const phDrift = (Math.random() - 0.5) * 0.08;
    const moistureDrift = (Math.random() - 0.5) * 1.2;
    const livePh = Math.min(
      8.8,
      Math.max(4.2, Number((plot.soilPh + phDrift).toFixed(2)))
    );
    const liveMoisture = Math.min(
      95,
      Math.max(20, Number((plot.soilMoisturePct + moistureDrift).toFixed(1)))
    );
    const liveEc = Math.min(
      3.5,
      Math.max(0.5, Number((plot.ecNutrientMs + (Math.random() - 0.5) * 0.06).toFixed(2)))
    );
    res.json({
      plotId: plot.id,
      plotName: plot.name,
      soilPh: livePh,
      baselinePh: plot.soilPh,
      soilMoisturePct: liveMoisture,
      ecNutrientMs: liveEc,
      microTempC: Number((plot.microTempC + (Math.random() - 0.5) * 0.3).toFixed(1)),
      probeStatus: 'Aktif · Terkalibrasi',
      sampledAt: new Date().toISOString(),
    });
  });

  app.post('/api/sync', (req, res) => {
    const mutations = Array.isArray(req.body?.mutations)
      ? (req.body.mutations as OfflineMutation[])
      : [];
    for (const mut of mutations) {
      applyMutation(mut);
    }
    cloudState.lastSyncedAt = new Date().toISOString();
    res.json({
      syncedCount: mutations.length,
      state: cloudState,
    });
  });

  app.get('/api/market-prices', (req, res) => {
    const refresh = req.query.refresh === '1';
    const items = baseMarketPrices.map((item) => {
      if (!refresh) return item;
      const deltaFactor = (Math.random() - 0.48) * 0.035;
      const nextPrice = Math.max(5000, Math.round((item.priceIdr * (1 + deltaFactor)) / 500) * 500);
      const changePct = Number((((nextPrice - item.previousPriceIdr) / item.previousPriceIdr) * 100).toFixed(1));
      item.priceIdr = nextPrice;
      item.changePct = changePct;
      item.updatedAt = new Date().toISOString();
      return item;
    });
    res.json({
      source: 'API Harga Pangan & Koperasi KOMPOS',
      updatedAt: new Date().toISOString(),
      items,
    });
  });

  app.get('/api/weather', async (req, res) => {
    const lat = Number(req.query.lat) || -7.7156;
    const lon = Number(req.query.lon) || 110.3556;
    const locationName =
      typeof req.query.location === 'string' && req.query.location.trim()
        ? req.query.location.trim()
        : 'Sleman, DI Yogyakarta';

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&hourly=precipitation_probability&forecast_days=1&timezone=auto`;
      const response = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!response.ok) {
        throw new Error(`Open-Meteo HTTP ${response.status}`);
      }
      const data = (await response.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          wind_speed_10m?: number;
          precipitation?: number;
        };
        hourly?: {
          precipitation_probability?: number[];
        };
      };
      const temp = Number(data.current?.temperature_2m ?? 27.5);
      const humidity = Number(data.current?.relative_humidity_2m ?? 74);
      const wind = Number(data.current?.wind_speed_10m ?? 9.5);
      const precip = Number(data.current?.precipitation ?? 0);
      const rainProb = Number(data.hourly?.precipitation_probability?.[0] ?? (precip > 0 ? 80 : 25));

      let conditionLabel = 'Cerah Berawan';
      if (precip > 2 || rainProb >= 70) conditionLabel = 'Hujan Sedang–Lebat';
      else if (rainProb >= 40) conditionLabel = 'Berawan Potensi Hujan';

      let extremeAlert: string | null = null;
      if (wind > 35) {
        extremeAlert = `Peringatan Angin Kencang (${wind} km/j): Amankan paranet greenhouse & ajir tanaman.`;
      } else if (temp > 34) {
        extremeAlert = `Peringatan Suhu Tinggi (${temp}°C): Aktifkan irigasi tetes pendingin mikro.`;
      } else if (precip > 8 || rainProb >= 85) {
        extremeAlert = `Peringatan Hujan Lebat (Peluang ${rainProb}%): Tunda penyiraman luar ruangan & cek drainase.`;
      }

      const irrigationAdvice =
        rainProb >= 65
          ? 'Tunda irigasi lahan terbuka karena curah hujan tinggi terdeteksi.'
          : temp >= 30
            ? 'Tambah siklus irigasi tetes 10 menit pada siang hari untuk cegah stres panas.'
            : 'Jalankan jadwal irigasi tetes standar sesuai ambang sensor kelembapan tanah.';

      const payload: WeatherForecast = {
        locationName,
        temperatureC: temp,
        humidityPct: humidity,
        windKmh: wind,
        rainProbabilityPct: rainProb,
        conditionLabel,
        extremeAlert,
        irrigationAdvice,
        fetchedAt: new Date().toISOString(),
        source: 'live',
      };
      res.json(payload);
    } catch {
      const fallback: WeatherForecast = {
        locationName,
        temperatureC: 27.2,
        humidityPct: 73,
        windKmh: 11.4,
        rainProbabilityPct: 35,
        conditionLabel: 'Cerah Berawan (Cache Lokal)',
        extremeAlert: null,
        irrigationAdvice: 'Gunakan ambang sensor kelembapan tanah lokal sebagai acuan utama pompa tetes.',
        fetchedAt: new Date().toISOString(),
        source: 'cached',
      };
      res.json(fallback);
    }
  });

  app.post('/api/ai/analyze-photo', async (req, res) => {
    try {
      const { imageBase64, mimeType, mode, language, commodityHint } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        mode?: 'health' | 'harvest';
        language?: string;
        commodityHint?: string;
      };

      if (!imageBase64 || !mimeType) {
        res.status(400).json({ error: 'Gambar dan tipe MIME wajib disediakan.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum terkonfigurasi di lingkungan server. Silakan periksa Settings > Secrets.',
        });
        return;
      }

      const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const langMap: Record<string, string> = {
        id: 'Bahasa Indonesia yang jelas dan ramah petani',
        en: 'Clear, practical English',
        jv: 'Basa Jawa Ngoko/Krama yang sopan dan mudah dipahami petani',
        su: 'Basa Sunda yang halus dan mudah dipahami petani',
      };
      const targetLang = langMap[language || 'id'] || langMap.id;
      const analysisMode = mode === 'harvest' ? 'harvest' : 'health';

      const promptText =
        analysisMode === 'harvest'
          ? `Analisis foto hasil panen pertanian ini (${commodityHint || 'komoditas pertanian/perkebunan'}). Nilai kualitas fisik, kematangan, keseragaman, potensi cacat/hama pascapanen, klasifikasi grade pasar (Grade A/B/C), estimasi daya simpan, dan saran pengemasan koperasi. Jawab dalam ${targetLang}.`
          : `Analisis foto tanaman/daun ini (${commodityHint || 'tanaman budidaya'}). Deteksi kesehatan klorofil, gejala hama, penyakit jamur/bakteri, atau defisiensi nutrisi (N/P/K/Mg), serta berikan langkah perawatan segera dan rekomendasi pemupukan organik/fertigasi. Jawab dalam ${targetLang}.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction:
            'Anda adalah agronom ahli dan inspektur kualitas koperasi pertanian KOMPOS. Berikan diagnosis yang jujur berdasarkan visual foto, praktis, aman untuk petani pemula maupun profesional.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: {
                type: Type.STRING,
                description:
                  'Pilih salah satu: "Sehat Optimal", "Perlu Perhatian", "Kritis / Terinfeksi", atau "Layak Pasar Premium"',
              },
              grade: {
                type: Type.STRING,
                description: 'Misal: Grade A, Grade B, Grade C, atau Skor Kesehatan 90%',
              },
              confidencePct: {
                type: Type.INTEGER,
                description: 'Persentase keyakinan analisis 0-100',
              },
              summary: {
                type: Type.STRING,
                description: 'Ringkasan kondisi tanaman atau kualitas panen dalam 2 kalimat.',
              },
              issuesDetected: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar temuan visual atau gejala yang terlihat.',
              },
              immediateActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3-4 langkah tindakan praktis di lapangan.',
              },
              fertilizerAdvice: {
                type: Type.STRING,
                description: 'Saran nutrisi, kompos, atau fertigasi yang spesifik.',
              },
              shelfLifeOrRecovery: {
                type: Type.STRING,
                description: 'Estimasi masa simpan pascapanen atau estimasi waktu pemulihan.',
              },
            },
            required: [
              'status',
              'grade',
              'confidencePct',
              'summary',
              'issuesDetected',
              'immediateActions',
              'fertilizerAdvice',
              'shelfLifeOrRecovery',
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json({
        mode: analysisMode,
        ...parsed,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menganalisis foto tanaman.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/care-guide', async (req, res) => {
    try {
      const { cropName, phase, soilMoisturePct, temperatureC, weatherLabel, level, language } =
        req.body as {
          cropName?: string;
          phase?: string;
          soilMoisturePct?: number;
          temperatureC?: number;
          weatherLabel?: string;
          level?: 'pemula' | 'lapangan';
          language?: string;
        };

      if (!cropName) {
        res.status(400).json({ error: 'Nama tanaman wajib diisi.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum terkonfigurasi di lingkungan server. Silakan periksa Settings > Secrets.',
        });
        return;
      }

      const langMap: Record<string, string> = {
        id: 'Bahasa Indonesia',
        en: 'English',
        jv: 'Basa Jawa',
        su: 'Basa Sunda',
      };
      const targetLang = langMap[language || 'id'] || 'Bahasa Indonesia';
      const userLevel = level === 'lapangan' ? 'lapangan' : 'pemula';

      const prompt = `Buat panduan perawatan tanaman interaktif langkah demi langkah untuk tanaman "${cropName}" pada fase "${phase || 'Vegetatif'}".
Konteks sensor & cuaca saat ini:
- Kelembapan tanah: ${soilMoisturePct ?? 55}%
- Suhu lingkungan: ${temperatureC ?? 27}°C
- Cuaca lokal: ${weatherLabel || 'Cerah Berawan'}
- Profil pengguna: ${userLevel === 'pemula' ? 'Pemula / berkebun di rumah (butuh instruksi sederhana tanpa jargon rumit)' : 'Petani lapangan KOMPOS (irigasi tetes, kompos & fertigasi terukur)'}.
Tulis seluruh panduan dalam ${targetLang}.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Anda adalah penyuluh pertanian cerdas KOMPOS. Berikan panduan langkah demi langkah yang konkret, terukur, ramah pemula maupun petani lapangan.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              cropName: { type: Type.STRING },
              dailyWateringSchedule: { type: Type.STRING },
              fertilizerPlan: { type: Type.STRING },
              weatherAdjustmentNote: { type: Type.STRING },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    instruction: { type: Type.STRING },
                    timing: { type: Type.STRING },
                  },
                  required: ['stepNumber', 'title', 'instruction', 'timing'],
                },
              },
              warningSigns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'cropName',
              'dailyWateringSchedule',
              'fertilizerPlan',
              'weatherAdjustmentNote',
              'steps',
              'warningSigns',
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json({
        level: userLevel,
        ...parsed,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menyusun panduan AI.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/assistant', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum terkonfigurasi di lingkungan server. Silakan periksa Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as {
      message?: string;
      history?: { role?: string; content?: string }[];
      imageBase64?: string;
      imageMimeType?: string;
      language?: string;
      persona?: AssistantPersona;
      reasoningDepth?: AssistantReasoningDepth;
      useWebSearch?: boolean;
      activeSection?: NavSection;
      contextSnapshot?: {
        plots?: KomposCloudState['plots'];
        tasks?: KomposCloudState['tasks'];
        harvests?: KomposCloudState['harvests'];
        orders?: KomposCloudState['orders'];
        financeEntries?: KomposCloudState['financeEntries'];
        safetyChecklist?: KomposCloudState['safetyChecklist'];
        hydrationCountToday?: number;
        lastRestBreakAt?: string | null;
        sdgFeatures?: KomposCloudState['sdgFeatures'];
        partners?: KomposCloudState['partners'];
        weather?: WeatherForecast | null;
        marketPrices?: MarketPriceItem[];
      };
    };

    const userText = typeof body.message === 'string' ? body.message.trim().slice(0, 6000) : '';
    const hasImage = typeof body.imageBase64 === 'string' && body.imageBase64.length > 0;
    const rawMime = typeof body.imageMimeType === 'string' ? body.imageMimeType.toLowerCase().trim() : '';

    if (!userText && !hasImage) {
      res.status(400).json({ error: 'Tulis pertanyaan atau lampirkan foto terlebih dahulu.' });
      return;
    }

    if (hasImage && !ALLOWED_IMAGE_MIMES.has(rawMime)) {
      res.status(400).json({ error: 'Format gambar harus JPG, PNG, atau WEBP.' });
      return;
    }

    const cleanImageBase64 = hasImage
      ? (body.imageBase64!.includes(',') ? body.imageBase64!.split(',')[1] : body.imageBase64!)
      : '';
    if (cleanImageBase64.length > 10_000_000) {
      res.status(400).json({ error: 'Ukuran lampiran foto terlalu besar (maksimal ~7 MB).' });
      return;
    }

    const langMap: Record<string, string> = {
      id: 'Bahasa Indonesia yang hangat, jernih, praktis, dan mudah dipahami petani',
      en: 'Clear, warm, practical English suitable for farmers and cooperative managers',
      jv: 'Basa Jawa Ngoko/Krama alus sing sopan, cetha, lan gampang ditindakake petani',
      su: 'Basa Sunda anu lemes, jelas, sareng gampang kahartos ku patani',
    };
    const targetLang = langMap[body.language || 'id'] || langMap.id;

    const personaDirectives: Record<AssistantPersona, string> = {
      general:
        'Mode Koordinator Terpadu: kuasai agronomi, irigasi IoT, komposting sirkular, pemasaran koperasi, pembukuan keuangan, kesehatan kerja (K3), serta pengembangan roadmap & proposal SDGs KOMPOS.',
      developer:
        'Mode Arsitek & Pengembang KOMPOS: fokus pada pengembangan ekosistem KOMPOS (arsitektur platform digital, peta jalan fitur SDGs, tata kelola koperasi, skema kemitraan SDG 17, struktur RAB, dan proposal pendanaan). Dapat langsung menambahkan fitur ke Roadmap SDGs, mendaftarkan mitra, maupun menyusun draf Proposal & RAB PDF.',
      agronomy:
        'Mode Agronom & Proteksi Tanaman: fokus pada diagnosis gejala daun/buah/akar, pengendalian hama terpadu ramah lingkungan, dosis pupuk organik cair (POC), fertigasi, pH/EC, dan racikan kompos sirkular.',
      iot:
        'Mode Teknisi Otomatisasi & Irigasi: fokus pada kalibrasi sensor kelembapan tanah, penentuan ambang solenoid irigasi tetes, jadwal fertigasi otomatis, efisiensi listrik/air, perawatan filter drip, dan adaptasi cuaca.',
      finance:
        'Mode Analis Koperasi & Proposal SDGs: fokus pada analisis arus kas, margin keuntungan, strategi penetapan harga marketplace, penyusunan RAB terukur, pemetaan dampak SDGs, dan draf narasi proposal CSR/hibah siap pakai.',
      safety:
        'Mode Pendamping Kesehatan & K3 Tani (SDG 3): fokus pada kepatuhan APD, pencegahan paparan pestisida, keamanan arah angin saat penyemprotan, hidrasi & pencegahan heat-stress, ergonomi panen, dan rujukan faskes awal bila muncul gejala keracunan.',
    };
    const activePersona: AssistantPersona =
      body.persona && body.persona in personaDirectives ? body.persona : 'general';

    const reasoningDepth: AssistantReasoningDepth =
      body.reasoningDepth === 'fast' || body.reasoningDepth === 'deep'
        ? body.reasoningDepth
        : 'balanced';
    const thinkingLevel =
      reasoningDepth === 'fast'
        ? ThinkingLevel.LOW
        : reasoningDepth === 'deep'
          ? ThinkingLevel.XHIGH
          : ThinkingLevel.HIGH;
    const useWebSearch = Boolean(body.useWebSearch);

    const snap = body.contextSnapshot || {};
    const livePlots = Array.isArray(snap.plots) && snap.plots.length > 0 ? snap.plots : cloudState.plots;
    const liveTasks = Array.isArray(snap.tasks) ? snap.tasks : cloudState.tasks;
    const liveHarvests = Array.isArray(snap.harvests) ? snap.harvests : cloudState.harvests;
    const liveOrders = Array.isArray(snap.orders) ? snap.orders : cloudState.orders;
    const liveFinance = Array.isArray(snap.financeEntries) ? snap.financeEntries : cloudState.financeEntries;
    const liveSafety = Array.isArray(snap.safetyChecklist) ? snap.safetyChecklist : cloudState.safetyChecklist;
    const liveHydration =
      typeof snap.hydrationCountToday === 'number'
        ? snap.hydrationCountToday
        : cloudState.hydrationCountToday;
    const liveRestAt =
      typeof snap.lastRestBreakAt === 'string' || snap.lastRestBreakAt === null
        ? snap.lastRestBreakAt
        : cloudState.lastRestBreakAt;
    const liveFeatures = Array.isArray(snap.sdgFeatures) ? snap.sdgFeatures : cloudState.sdgFeatures;
    const livePartners = Array.isArray(snap.partners) ? snap.partners : cloudState.partners;
    const livePrices =
      Array.isArray(snap.marketPrices) && snap.marketPrices.length > 0
        ? snap.marketPrices
        : baseMarketPrices;

    const totalIncome = liveFinance
      .filter((f) => f.type === 'Pemasukan')
      .reduce((acc, f) => acc + f.amountIdr, 0);
    const totalExpense = liveFinance
      .filter((f) => f.type === 'Pengeluaran')
      .reduce((acc, f) => acc + f.amountIdr, 0);
    const safetyDone = liveSafety.filter((s) => s.checked).length;

    const compactContext = {
      tanggalHariIni: new Date().toISOString().slice(0, 10),
      modulAktif: body.activeSection || 'assistant',
      cuaca: snap.weather
        ? {
            lokasi: snap.weather.locationName,
            suhuC: snap.weather.temperatureC,
            kelembapanUdaraPct: snap.weather.humidityPct,
            anginKmh: snap.weather.windKmh,
            peluangHujanPct: snap.weather.rainProbabilityPct,
            kondisi: snap.weather.conditionLabel,
            peringatanEkstrem: snap.weather.extremeAlert,
          }
        : 'Belum ada data cuaca terbaru',
      lahan: livePlots.map((p) => ({
        id: p.id,
        nama: p.name,
        pemilik: p.owner,
        lokasi: p.location,
        luasM2: p.areaSqm,
        komoditas: p.commodity,
        fase: p.phase,
        kelembapanTanahPct: p.soilMoisturePct,
        ambangIrigasiPct: p.moistureThresholdPct,
        suhuMikroC: p.microTempC,
        phTanah: p.soilPh,
        ecMs: p.ecNutrientMs,
        irigasiTetesAktif: p.dripIrrigationOn,
        fertigasiAktif: p.fertigationOn,
        rasioKomposPct: p.compostRatioPct,
        hematAirLiter: p.waterSavedLiters,
      })),
      tugasBelumSelesai: liveTasks
        .filter((t) => !t.completed)
        .slice(0, 8)
        .map((t) => ({
          id: t.id,
          lahan: t.plotName,
          judul: t.title,
          jenis: t.type,
          jadwal: `${t.date} ${t.time}`,
          catatan: t.dosageNote,
        })),
      panenTerakhir: liveHarvests.slice(0, 6).map((h) => ({
        tanggal: h.date,
        lahan: h.plotName,
        komoditas: h.commodity,
        beratKg: h.weightKg,
        grade: h.grade,
        nilaiRp: h.revenueIdr,
      })),
      ringkasanKeuanganRp: {
        totalPemasukan: totalIncome,
        totalPengeluaran: totalExpense,
        labaBersih: totalIncome - totalExpense,
        jumlahTransaksi: liveFinance.length,
        transaksiTerbaru: liveFinance.slice(0, 6).map((f) => ({
          tanggal: f.date,
          jenis: f.type,
          kategori: f.category,
          uraian: f.description,
          nominalRp: f.amountIdr,
        })),
      },
      kesehatanK3: {
        apdTerpenuhi: `${safetyDone}/${liveSafety.length}`,
        hidrasiGelasHariIni: liveHydration,
        istirahatTerakhir: liveRestAt,
      },
      hargaPasar: livePrices.slice(0, 6).map((m) => ({
        komoditas: m.commodity,
        hargaRp: m.priceIdr,
        satuan: m.unit,
        perubahanPct: m.changePct,
        pasar: m.marketCenter,
      })),
      pesananMarketplace: liveOrders.slice(0, 5).map((o) => ({
        id: o.id,
        produk: o.productTitle,
        qty: o.quantity,
        totalRp: o.totalIdr,
        status: o.status,
      })),
      jumlahInisiatifSdgs: liveFeatures.length,
      mitraKoperasi: livePartners.map((pt) => `${pt.name} (${pt.category})`),
    };

    const systemInstruction = `Anda adalah Asisten KOMPOS, asisten virtual cerdas resmi untuk platform superaplikasi KOMPOS (Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera).
Jangan pernah menyebut nama penyedia teknologi, platform pengembang, atau nama model AI internal; perkenalkan diri cukup sebagai "Asisten KOMPOS".

${personaDirectives[activePersona]}

Panduan komunikasi:
- Gunakan ${targetLang} (kecuali jika pengguna secara jelas menulis dalam bahasa lain, ikuti bahasa pengguna).
- Jawab terstruktur, ringkas, akurat, dan langsung bisa diterapkan di lapangan. Gunakan poin bernomor, tebal seperlunya, atau tabel ringkas jika membandingkan angka/lahan/RAB.
- Selalu rujuk angka nyata dari data aktual koperasi di bawah ini (ID/nama lahan, kelembapan, ambang irigasi, saldo Rupiah, harga pasar, status K3). Jangan mengarang data yang tidak ada.
- Jika pengguna mengunggah foto (daun, buah, hama, tanah, kompos, atau struk belanja), analisis secara teliti dan sampaikan temuan visual, tingkat kepastian, serta langkah tindak lanjut yang aman.
- Jika pengguna menyarankan atau meminta pencatatan/pengaturan nyata pada sistem (menyalakan/mematikan irigasi atau fertigasi, mengubah ambang kelembapan tanah, menambah jadwal tugas, mencatat pemasukan/pengeluaran kas, mencatat minum air/istirahat K3, atau membuka modul), jalankan tool yang sesuai lalu konfirmasi hasilnya secara jelas dengan angka terbaru.
- Jangan memicu perubahan kontrol IoT atau mencatat transaksi kas jika pengguna hanya bertanya analisis tanpa meminta eksekusi; cukup sarankan aksinya dan tawarkan konfirmasi.
- Bila membahas penyemprotan pupuk cair atau pestisida nabati/kimia, sertakan 1 kalimat pengingat keselamatan kerja APD & arah angin (SDG 3).
- Jika jawaban cukup panjang, akhiri dengan 1–2 opsi langkah lanjutan paling relevan.

Data aktual sistem KOMPOS saat ini:
${JSON.stringify(compactContext)}`;

    const safeHistory = Array.isArray(body.history)
      ? body.history
          .slice(-12)
          .filter(
            (m): m is { role: 'user' | 'assistant'; content: string } =>
              (m?.role === 'user' || m?.role === 'assistant') &&
              typeof m?.content === 'string' &&
              m.content.trim().length > 0
          )
          .map<Content>((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content.trim().slice(0, 4000) }],
          }))
      : [];

    const currentParts: Part[] = [];
    if (cleanImageBase64) {
      currentParts.push({
        inlineData: {
          mimeType: rawMime,
          data: cleanImageBase64,
        },
      });
    }
    currentParts.push({
      text: userText || 'Tolong analisis foto ini secara lengkap dan berikan saran tindakan praktis.',
    });

    const contents: Content[] = [...safeHistory, { role: 'user', parts: currentParts }];

    const findPlot = (rawIdOrName: string) => {
      const needle = rawIdOrName.trim().toLowerCase();
      return (
        livePlots.find((p) => p.id.toLowerCase() === needle) ||
        livePlots.find((p) => p.name.toLowerCase().includes(needle)) ||
        livePlots.find((p) => needle.includes(p.name.toLowerCase().split(' ')[0])) ||
        null
      );
    };

    let hydrationCursor = liveHydration;

    const executeTool = (
      fnName: string,
      rawArgs: Record<string, unknown>
    ): { response: Record<string, unknown>; clientAction?: AssistantExecutedAction } => {
      const nowIso = new Date().toISOString();
      const actionId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      switch (fnName) {
        case 'toggle_drip_irrigation': {
          const plot = findPlot(String(rawArgs.plotId || ''));
          if (!plot) {
            return {
              response: {
                ok: false,
                error: `Lahan "${String(rawArgs.plotId || '')}" tidak ditemukan. Lahan tersedia: ${livePlots.map((p) => `${p.id} (${p.name})`).join(', ')}.`,
              },
            };
          }
          const active = Boolean(rawArgs.active);
          applyMutation({
            id: actionId,
            type: 'toggle_irrigation',
            payload: { plotId: plot.id, active },
            createdAt: nowIso,
          });
          const nextMoisture = active ? Math.min(82, plot.soilMoisturePct + 6) : plot.soilMoisturePct;
          return {
            response: {
              ok: true,
              plotId: plot.id,
              plotName: plot.name,
              dripIrrigationOn: active,
              estimatedMoisturePct: nextMoisture,
            },
            clientAction: {
              id: actionId,
              name: 'toggle_drip_irrigation',
              label: active ? 'Irigasi Tetes Dinyalakan' : 'Irigasi Tetes Dimatikan',
              detail: `${plot.name}${rawArgs.reason ? ` · ${String(rawArgs.reason).slice(0, 90)}` : ''}`,
              targetSection: 'iot',
              payload: { plotId: plot.id, active },
            },
          };
        }

        case 'toggle_fertigation': {
          const plot = findPlot(String(rawArgs.plotId || ''));
          if (!plot) {
            return {
              response: {
                ok: false,
                error: `Lahan "${String(rawArgs.plotId || '')}" tidak ditemukan.`,
              },
            };
          }
          const active = Boolean(rawArgs.active);
          applyMutation({
            id: actionId,
            type: 'toggle_fertigation',
            payload: { plotId: plot.id, active },
            createdAt: nowIso,
          });
          return {
            response: {
              ok: true,
              plotId: plot.id,
              plotName: plot.name,
              fertigationOn: active,
            },
            clientAction: {
              id: actionId,
              name: 'toggle_fertigation',
              label: active ? 'Fertigasi POC Diaktifkan' : 'Fertigasi POC Dimatikan',
              detail: `${plot.name}${rawArgs.reason ? ` · ${String(rawArgs.reason).slice(0, 90)}` : ''}`,
              targetSection: 'iot',
              payload: { plotId: plot.id, active },
            },
          };
        }

        case 'update_moisture_threshold': {
          const plot = findPlot(String(rawArgs.plotId || ''));
          if (!plot) {
            return {
              response: {
                ok: false,
                error: `Lahan "${String(rawArgs.plotId || '')}" tidak ditemukan.`,
              },
            };
          }
          const parsed = Number(rawArgs.thresholdPct);
          if (!Number.isFinite(parsed)) {
            return { response: { ok: false, error: 'Nilai ambang kelembapan tidak valid.' } };
          }
          const threshold = Math.round(Math.max(25, Math.min(85, parsed)));
          applyMutation({
            id: actionId,
            type: 'update_threshold',
            payload: { plotId: plot.id, threshold },
            createdAt: nowIso,
          });
          return {
            response: {
              ok: true,
              plotId: plot.id,
              plotName: plot.name,
              previousThresholdPct: plot.moistureThresholdPct,
              newThresholdPct: threshold,
            },
            clientAction: {
              id: actionId,
              name: 'update_moisture_threshold',
              label: `Ambang Kelembapan → ${threshold}%`,
              detail: `${plot.name} (sebelumnya ${plot.moistureThresholdPct}%)`,
              targetSection: 'iot',
              payload: { plotId: plot.id, threshold },
            },
          };
        }

        case 'create_care_task': {
          const plot = findPlot(String(rawArgs.plotId || '')) || livePlots[0];
          const title = String(rawArgs.title || '').trim().slice(0, 120);
          const rawType = String(rawArgs.type || 'Inspeksi') as CareTask['type'];
          const taskType: CareTask['type'] = ALLOWED_TASK_TYPES.has(rawType) ? rawType : 'Inspeksi';
          const dateStr =
            typeof rawArgs.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawArgs.date.trim())
              ? rawArgs.date.trim()
              : new Date().toISOString().slice(0, 10);
          const timeStr =
            typeof rawArgs.time === 'string' && /^\d{2}:\d{2}$/.test(rawArgs.time.trim())
              ? rawArgs.time.trim()
              : '07:00';
          const dosageNote = String(rawArgs.dosageNote || 'Sesuai standar operasional KOMPOS')
            .trim()
            .slice(0, 200);
          if (!plot || !title) {
            return { response: { ok: false, error: 'Judul tugas atau lahan belum lengkap.' } };
          }
          const task: CareTask = {
            id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            plotId: plot.id,
            plotName: plot.name,
            title,
            type: taskType,
            date: dateStr,
            time: timeStr,
            dosageNote,
            weatherAdjusted: Boolean(snap.weather),
            completed: false,
          };
          applyMutation({
            id: actionId,
            type: 'add_task',
            payload: { task },
            createdAt: nowIso,
          });
          return {
            response: { ok: true, task },
            clientAction: {
              id: actionId,
              name: 'create_care_task',
              label: `Tugas ${taskType} Dijadwalkan`,
              detail: `${task.title} · ${plot.name} (${dateStr} ${timeStr})`,
              targetSection: 'calendar',
              payload: { task },
            },
          };
        }

        case 'record_finance_entry': {
          const entryType: FarmFinanceEntry['type'] =
            String(rawArgs.type) === 'Pemasukan' ? 'Pemasukan' : 'Pengeluaran';
          const rawCat = String(rawArgs.category || '') as FarmFinanceEntry['category'];
          const category: FarmFinanceEntry['category'] = ALLOWED_FINANCE_CATEGORIES.has(rawCat)
            ? rawCat
            : entryType === 'Pemasukan'
              ? 'Penjualan Panen'
              : 'Pupuk & Organik';
          const description = String(rawArgs.description || '').trim().slice(0, 180);
          const amountIdr = Math.round(Number(rawArgs.amountIdr));
          if (!description || !Number.isFinite(amountIdr) || amountIdr <= 0 || amountIdr > 10_000_000_000) {
            return {
              response: { ok: false, error: 'Uraian transaksi dan nominal Rupiah positif wajib valid.' },
            };
          }
          const requestedPlot =
            typeof rawArgs.plotName === 'string' && rawArgs.plotName.trim()
              ? findPlot(rawArgs.plotName)?.name || rawArgs.plotName.trim().slice(0, 80)
              : livePlots[0]?.name || 'Koperasi KOMPOS';
          const entry: FarmFinanceEntry = {
            id: `fin-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            date: new Date().toISOString().slice(0, 10),
            type: entryType,
            category,
            description,
            amountIdr,
            plotName: requestedPlot,
          };
          applyMutation({
            id: actionId,
            type: 'add_finance_entry',
            payload: { entry },
            createdAt: nowIso,
          });
          return {
            response: { ok: true, entry },
            clientAction: {
              id: actionId,
              name: 'record_finance_entry',
              label: `${entryType} Dicatat · Rp ${amountIdr.toLocaleString('id-ID')}`,
              detail: `${category} — ${description}`,
              targetSection: 'sdgs',
              payload: { entry },
            },
          };
        }

        case 'log_hydration_break': {
          const add = Math.round(Math.max(1, Math.min(4, Number(rawArgs.glassesToAdd) || 1)));
          hydrationCursor = Math.min(12, hydrationCursor + add);
          const timeLabel = new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          });
          applyMutation({
            id: actionId,
            type: 'log_hydration',
            payload: { count: hydrationCursor, timeLabel },
            createdAt: nowIso,
          });
          return {
            response: { ok: true, hydrationCountToday: hydrationCursor, target: 8, timeLabel },
            clientAction: {
              id: actionId,
              name: 'log_hydration_break',
              label: `Hidrasi Tercatat (${hydrationCursor}/8 Gelas)`,
              detail: `Ditambah ${add} gelas air bersih · istirahat teduh pukul ${timeLabel}`,
              targetSection: 'sdgs',
              payload: { nextCount: hydrationCursor },
            },
          };
        }

        case 'add_sdg_feature': {
          const name = String(rawArgs.name || '').trim().slice(0, 140);
          const rawCodes = Array.isArray(rawArgs.sdgCodes)
            ? rawArgs.sdgCodes.map((c) => String(c).trim()).filter(Boolean)
            : ['SDG 2'];
          const sdgCodes = rawCodes.length > 0 ? rawCodes.slice(0, 5) : ['SDG 2'];
          const evidenceMetric = String(rawArgs.evidenceMetric || '').trim().slice(0, 180);
          const beneficiaryGroup = String(rawArgs.beneficiaryGroup || '').trim().slice(0, 140);
          const rawStage = String(rawArgs.stage || 'Ideasi') as DevelopmentStage;
          const stage: DevelopmentStage =
            rawStage === 'Prototipe' || rawStage === 'Uji Coba Lapangan' ? rawStage : 'Ideasi';
          if (!name || !evidenceMetric || !beneficiaryGroup) {
            return {
              response: { ok: false, error: 'Nama fitur, metrik bukti, dan penerima manfaat wajib diisi.' },
            };
          }
          const feature: SdgFeatureItem = {
            id: `sdgf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            name,
            sdgCodes,
            evidenceMetric,
            beneficiaryGroup,
            stage,
          };
          applyMutation({
            id: actionId,
            type: 'add_sdg_feature',
            payload: { feature },
            createdAt: nowIso,
          });
          return {
            response: { ok: true, feature },
            clientAction: {
              id: actionId,
              name: 'add_sdg_feature',
              label: `Fitur SDGs Ditambahkan (${stage})`,
              detail: `${name} · ${sdgCodes.join(', ')}`,
              targetSection: 'sdgs',
              payload: { feature },
            },
          };
        }

        case 'advance_sdg_feature_stage': {
          const query = String(rawArgs.featureIdOrName || '').trim().toLowerCase();
          const target =
            liveFeatures.find((f) => f.id.toLowerCase() === query) ||
            liveFeatures.find((f) => f.name.toLowerCase().includes(query));
          const rawStage = String(rawArgs.stage || '') as DevelopmentStage;
          const stage: DevelopmentStage =
            rawStage === 'Ideasi' || rawStage === 'Prototipe' || rawStage === 'Uji Coba Lapangan'
              ? rawStage
              : 'Uji Coba Lapangan';
          if (!target) {
            return {
              response: {
                ok: false,
                error: `Fitur "${query}" tidak ditemukan. Daftar fitur: ${liveFeatures.map((f) => `${f.id} (${f.name})`).join(', ')}.`,
              },
            };
          }
          applyMutation({
            id: actionId,
            type: 'cycle_sdg_feature',
            payload: { featureId: target.id, stage },
            createdAt: nowIso,
          });
          return {
            response: { ok: true, featureId: target.id, name: target.name, previousStage: target.stage, stage },
            clientAction: {
              id: actionId,
              name: 'advance_sdg_feature_stage',
              label: `Tahap Fitur → ${stage}`,
              detail: target.name,
              targetSection: 'sdgs',
              payload: { featureId: target.id, stage },
            },
          };
        }

        case 'register_community_partner': {
          const allowedPartnerCats = new Set<CommunityPartner['category']>([
            'Penyuluh Pertanian',
            'Keuangan Mikro',
            'Akademisi & Riset',
            'Offtaker & Pasar',
            'Kelompok Tani Perempuan',
          ]);
          const name = String(rawArgs.name || '').trim().slice(0, 120);
          const rawCat = String(rawArgs.category || 'Penyuluh Pertanian') as CommunityPartner['category'];
          const category: CommunityPartner['category'] = allowedPartnerCats.has(rawCat)
            ? rawCat
            : 'Penyuluh Pertanian';
          const region = String(rawArgs.region || 'Wilayah Koperasi KOMPOS').trim().slice(0, 100);
          const roleNote = String(rawArgs.roleNote || '').trim().slice(0, 200);
          const contact = String(rawArgs.contact || 'Hubungi pengurus koperasi').trim().slice(0, 100);
          if (!name || !roleNote) {
            return { response: { ok: false, error: 'Nama mitra dan peran kemitraan wajib diisi.' } };
          }
          const partner: CommunityPartner = {
            id: `prt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            name,
            category,
            region,
            roleNote,
            contact,
          };
          applyMutation({
            id: actionId,
            type: 'add_partner',
            payload: { partner },
            createdAt: nowIso,
          });
          return {
            response: { ok: true, partner },
            clientAction: {
              id: actionId,
              name: 'register_community_partner',
              label: `Mitra SDG 17 Terdaftar`,
              detail: `${name} (${category}) · ${region}`,
              targetSection: 'sdgs',
              payload: { partner },
            },
          };
        }

        case 'draft_proposal_studio': {
          const proposalTitle = String(rawArgs.proposalTitle || '').trim().slice(0, 180);
          const recipientName = String(rawArgs.recipientName || '').trim().slice(0, 140);
          const executiveSummary = String(rawArgs.executiveSummary || '').trim().slice(0, 1800);
          if (!proposalTitle || !executiveSummary) {
            return { response: { ok: false, error: 'Judul proposal dan ringkasan eksekutif wajib diisi.' } };
          }
          const rawBudget = Array.isArray(rawArgs.budgetItems) ? rawArgs.budgetItems : [];
          const budgetItems: BudgetLineItem[] = rawBudget
            .slice(0, 12)
            .map((item, idx) => {
              const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
              return {
                id: `rab-ai-${Date.now()}-${idx}`,
                title: String(rec.title || 'Komponen Program KOMPOS').trim().slice(0, 140),
                sdgTag: String(rec.sdgTag || 'SDG 2, 8').trim().slice(0, 40),
                quantity: Math.max(1, Math.round(Number(rec.quantity) || 1)),
                unit: String(rec.unit || 'paket').trim().slice(0, 24),
                unitCostIdr: Math.max(1000, Math.round(Number(rec.unitCostIdr) || 100000)),
              };
            });
          const totalRab = budgetItems.reduce((acc, b) => acc + b.quantity * b.unitCostIdr, 0);
          return {
            response: {
              ok: true,
              proposalTitle,
              recipientName: recipientName || undefined,
              budgetCount: budgetItems.length,
              totalRabIdr: totalRab,
            },
            clientAction: {
              id: actionId,
              name: 'draft_proposal_studio',
              label: 'Draf Proposal & RAB Disinkronkan',
              detail: `${proposalTitle}${budgetItems.length > 0 ? ` · ${budgetItems.length} pos RAB (Rp ${totalRab.toLocaleString('id-ID')})` : ''}`,
              targetSection: 'reports',
              payload: {
                proposalTitle,
                ...(recipientName ? { recipientName } : {}),
                executiveSummary,
                ...(budgetItems.length > 0 ? { budgetItems } : {}),
              },
            },
          };
        }

        case 'record_harvest_log': {
          const plot = findPlot(String(rawArgs.plotId || '')) || livePlots[0];
          const commodity = String(rawArgs.commodity || plot?.commodity || 'Komoditas Organik')
            .trim()
            .slice(0, 100);
          const weightKg = Number(Number(rawArgs.weightKg || 0).toFixed(1));
          const rawGrade = String(rawArgs.grade || 'Grade A') as HarvestRecord['grade'];
          const grade: HarvestRecord['grade'] =
            rawGrade === 'Grade B' || rawGrade === 'Grade C' ? rawGrade : 'Grade A';
          const revenueIdr = Math.max(0, Math.round(Number(rawArgs.revenueIdr) || 0));
          if (!plot || !Number.isFinite(weightKg) || weightKg <= 0) {
            return { response: { ok: false, error: 'Lahan dan bobot panen (kg) harus valid.' } };
          }
          const harvest: HarvestRecord = {
            id: `harv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            plotId: plot.id,
            plotName: plot.name,
            commodity,
            weightKg,
            grade,
            date: new Date().toISOString().slice(0, 10),
            revenueIdr,
            aiNotes: rawArgs.notes ? String(rawArgs.notes).trim().slice(0, 180) : undefined,
            farmerName: plot.owner,
          };
          applyMutation({
            id: actionId,
            type: 'add_harvest',
            payload: { harvest },
            createdAt: nowIso,
          });
          return {
            response: { ok: true, harvest },
            clientAction: {
              id: actionId,
              name: 'record_harvest_log',
              label: `Panen Dicatat · ${weightKg} kg (${grade})`,
              detail: `${commodity} · ${plot.name} (Rp ${revenueIdr.toLocaleString('id-ID')})`,
              targetSection: 'analytics',
              payload: { harvest },
            },
          };
        }

        case 'navigate_module': {
          const sec = String(rawArgs.section || '') as Exclude<NavSection, 'assistant'>;
          if (!(sec in ALLOWED_SECTIONS)) {
            return { response: { ok: false, error: `Modul "${sec}" tidak dikenali.` } };
          }
          return {
            response: { ok: true, navigatedTo: sec, label: ALLOWED_SECTIONS[sec] },
            clientAction: {
              id: actionId,
              name: 'navigate_module',
              label: `Membuka ${ALLOWED_SECTIONS[sec]}`,
              detail: rawArgs.reason ? String(rawArgs.reason).slice(0, 100) : 'Navigasi otomatis',
              targetSection: sec,
              payload: { section: sec },
            },
          };
        }

        default:
          return { response: { ok: false, error: `Fungsi "${fnName}" tidak tersedia.` } };
      }
    };

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        closed = true;
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!closed) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const tools = useWebSearch
      ? [{ googleSearch: {} }, { functionDeclarations: ASSISTANT_FUNCTION_DECLARATIONS }]
      : [{ functionDeclarations: ASSISTANT_FUNCTION_DECLARATIONS }];
    const toolConfig = useWebSearch ? { includeServerSideToolInvocations: true } : undefined;
    const sourcesMap = new Map<string, string>();
    const MAX_ROUNDS = 4;

    try {
      sendEvent({
        type: 'status',
        text: useWebSearch
          ? 'Memeriksa data lahan & sumber web terkini...'
          : 'Menganalisis data aktual KOMPOS...',
      });

      for (let round = 0; round < MAX_ROUNDS; round++) {
        if (closed) break;

        let stream;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            stream = await ai.models.generateContentStream({
              model: 'gemini-4-hydrogen',
              contents,
              config: {
                systemInstruction,
                tools,
                ...(toolConfig ? { toolConfig } : {}),
                thinkingConfig: { thinkingLevel },
              },
            });
            break;
          } catch (attemptErr) {
            const msg = attemptErr instanceof Error ? attemptErr.message.toUpperCase() : '';
            const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('TIMEOUT');
            if (attempt === 0 && isTransient && !closed) {
              await new Promise((r) => setTimeout(r, 900));
              continue;
            }
            throw attemptErr;
          }
        }
        if (!stream) break;

        const roundParts: Part[] = [];
        const functionCalls: NonNullable<Part['functionCall']>[] = [];
        let thoughtNotified = false;

        for await (const chunk of stream) {
          if (closed) break;

          const parts = chunk.candidates?.[0]?.content?.parts;
          if (Array.isArray(parts)) {
            for (const part of parts) {
              if (!part || Object.keys(part).length === 0) continue;
              roundParts.push(part);

              if (part.thought) {
                if (!thoughtNotified) {
                  thoughtNotified = true;
                  sendEvent({ type: 'status', text: 'Menyusun penalaran & rekomendasi...' });
                }
              } else if (typeof part.text === 'string' && part.text.length > 0) {
                sendEvent({ type: 'chunk', text: part.text });
              }

              if (part.functionCall && part.functionCall.name) {
                functionCalls.push(part.functionCall);
              }
            }
          }

          const gChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(gChunks)) {
            for (const gc of gChunks) {
              const uri = gc?.web?.uri;
              const title = gc?.web?.title;
              if (typeof uri === 'string' && /^https?:\/\//i.test(uri) && !sourcesMap.has(uri)) {
                sourcesMap.set(uri, typeof title === 'string' && title.trim() ? title.trim() : uri);
              }
            }
          }
        }

        if (closed || functionCalls.length === 0) {
          break;
        }

        sendEvent({ type: 'status', text: 'Menjalankan aksi pada sistem KOMPOS...' });

        const responseParts: Part[] = [];
        for (const fc of functionCalls) {
          const args = (fc.args && typeof fc.args === 'object' ? fc.args : {}) as Record<
            string,
            unknown
          >;
          const executed = executeTool(fc.name!, args);
          if (executed.clientAction) {
            sendEvent({ type: 'action', action: executed.clientAction });
          }
          responseParts.push({
            functionResponse: {
              ...(fc.id ? { id: fc.id } : {}),
              name: fc.name!,
              response: executed.response,
            },
          });
        }

        contents.push({ role: 'model', parts: roundParts });
        contents.push({ role: 'user', parts: responseParts });
        sendEvent({ type: 'status', text: 'Menyiapkan konfirmasi hasil...' });
      }

      if (sourcesMap.size > 0) {
        sendEvent({
          type: 'sources',
          sources: Array.from(sourcesMap.entries())
            .slice(0, 6)
            .map(([uri, title]) => ({ uri, title })),
        });
      }

      sendEvent({ type: 'done' });
      if (!closed) res.end();
    } catch (err) {
      const formatted = formatAiError(err);
      sendEvent({ type: 'error', error: formatted.message });
      if (!closed) res.end();
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, language } = (req.body || {}) as { text?: string; language?: string };
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum terkonfigurasi di lingkungan server. Silakan periksa Settings > Secrets.',
        });
        return;
      }
      const cleaned = typeof text === 'string' ? stripMarkdownForSpeech(text).slice(0, 1600) : '';
      if (!cleaned) {
        res.status(400).json({ error: 'Teks untuk dibacakan tidak boleh kosong.' });
        return;
      }

      const styleMap: Record<string, string> = {
        id: 'Clear, warm, friendly Indonesian agricultural advisor speaking at a comfortable steady pace',
        en: 'Clear, warm, friendly English agricultural advisor speaking at a comfortable steady pace',
        jv: 'Warm, polite, easy-to-follow Javanese agricultural companion speaking clearly',
        su: 'Warm, gentle, easy-to-follow Sundanese agricultural companion speaking clearly',
      };

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleaned,
                speechMetadata: {
                  style: styleMap[language || 'id'] || styleMap.id,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Audio suara gagal dihasilkan. Silakan coba kembali.' });
        return;
      }
      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType, language } = (req.body || {}) as {
        audioBase64?: string;
        mimeType?: string;
        language?: string;
      };
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum terkonfigurasi di lingkungan server. Silakan periksa Settings > Secrets.',
        });
        return;
      }
      if (!audioBase64 || !mimeType) {
        res.status(400).json({ error: 'Rekaman audio dan format MIME wajib tersedia.' });
        return;
      }
      const baseMime = mimeType.split(';')[0].trim().toLowerCase();
      if (!ALLOWED_AUDIO_MIMES.has(baseMime)) {
        res.status(400).json({ error: `Format audio (${baseMime}) belum didukung.` });
        return;
      }
      const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
      if (cleanBase64.length > 12_000_000) {
        res.status(400).json({ error: 'Durasi rekaman suara terlalu besar.' });
        return;
      }

      const langHint =
        language === 'en'
          ? 'English'
          : language === 'jv'
            ? 'Javanese or Indonesian'
            : language === 'su'
              ? 'Sundanese or Indonesian'
              : 'Indonesian';

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: baseMime,
                data: cleanBase64,
              },
            },
            {
              text: `Transcribe this farmer voice query accurately into plain ${langHint} text. Output only the spoken transcript without commentary.`,
            },
          ],
        },
      });

      res.json({ text: (response.text || '').trim() });
    } catch (err) {
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KOMPOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
