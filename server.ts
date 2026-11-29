import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type {
  KomposCloudState,
  MarketPriceItem,
  OfflineMutation,
  OrderStatus,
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
        plot.dripIrrigationOn = Boolean(p.active);
        if (plot.dripIrrigationOn) {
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
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'kompos-platform', time: new Date().toISOString() });
  });

  app.get('/api/state', (_req, res) => {
    res.json(cloudState);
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
