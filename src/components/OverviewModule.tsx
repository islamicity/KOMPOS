import React, { useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Compass,
  Cpu,
  Download,
  FileText,
  Layers,
  Recycle,
  ShieldCheck,
  Store,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { FarmPlot, HarvestRecord, LanguageCode, MarketplaceOrder, NavSection } from '../types/kompos';
import { TRANSLATIONS } from '../i18n/translations';
import { exportArchitectureBlueprintPdf } from '../utils/exportReports';
import { speakText, stopSpeaking } from '../utils/voiceGuide';

interface OverviewModuleProps {
  plots: FarmPlot[];
  harvests: HarvestRecord[];
  orders: MarketplaceOrder[];
  language: LanguageCode;
  lowDataMode?: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenHarvestModal: () => void;
  onOpenAssistant?: (prompt?: string) => void;
}

const HERO_IMG = '/src/assets/images/kompos_hero_smartfarm_1795952210147.jpg';

export const OverviewModule: React.FC<OverviewModuleProps> = ({
  plots,
  harvests,
  orders,
  language,
  lowDataMode = false,
  onNavigate,
  onOpenHarvestModal,
  onOpenAssistant,
}) => {
  const t = TRANSLATIONS[language];
  const [archTab, setArchTab] = useState<'layers' | 'legal' | 'programs'>('layers');
  const [isSpeaking, setIsSpeaking] = useState(false);

  const avgMoisture = plots.length
    ? Math.round(plots.reduce((acc, p) => acc + p.soilMoisturePct, 0) / plots.length)
    : 0;
  const totalWaterSaved = plots.reduce((acc, p) => acc + p.waterSavedLiters, 0);
  const totalHarvestKg = harvests.reduce((acc, h) => acc + h.weightKg, 0);
  const avgDistEfficiency = orders.length
    ? Math.round(orders.reduce((acc, o) => acc + o.distributionEfficiencyPct, 0) / orders.length)
    : 95;

  const handleVoiceOverview = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const summary = `${t.overview.heroTitle}. Kelembapan tanah rata-rata saat ini ${avgMoisture} persen. Total penghematan air irigasi tetes ${totalWaterSaved} liter. Total panen tercatat ${totalHarvestKg.toFixed(1)} kilogram.`;
    const started = speakText(summary, language, () => setIsSpeaking(false));
    if (started) setIsSpeaking(true);
  };

  const pillars = [
    {
      index: '01',
      icon: Cpu,
      title: 'Integrasi Otomatisasi Terjangkau',
      desc: 'IoT sensor kelembapan tanah, irigasi tetes otomatis, fertigasi terukur, serta kendali suhu dan kelembapan mikro untuk efisiensi air, pupuk, dan daya.',
      target: 'iot' as NavSection,
      cta: 'Buka Kendali IoT',
    },
    {
      index: '02',
      icon: Recycle,
      title: 'Efisiensi & Daur Ulang Sumber Daya',
      desc: 'Sirkularitas ekonomi lahan: pengolahan limbah organik kebun, komposting mandiri, integrasi bioflok, dan optimalisasi media tanam berkelanjutan.',
      target: 'calendar' as NavSection,
      cta: 'Kalkulator Kompos',
    },
    {
      index: '03',
      icon: Store,
      title: 'Kemandirian Finansial & Akses Pasar',
      desc: 'Pemangkasan rantai distribusi melalui marketplace digital koperasi satu pintu, sinkronisasi harga pasar terkini, dan pembayaran digital transparan.',
      target: 'marketplace' as NavSection,
      cta: 'Jelajahi Pasar',
    },
    {
      index: '04',
      icon: Users,
      title: 'Pengembangan Skala Komunitas',
      desc: 'Pertukaran pengetahuan antar-anggota, berbagi akses pemantauan kebun kolaboratif, pemindai mutu AI, dan panduan langkah demi langkah untuk pemula.',
      target: 'community' as NavSection,
      cta: 'Forum & Galeri',
    },
  ];

  const architectureLayers = [
    {
      layer: 'Lapisan 1 · Edge & IoT Lapangan',
      components: 'Node Sensor Kelembapan/Suhu/pH/EC · Katup Solenoid Irigasi Tetes 12V · Penyangga Memori Lokal (Offline Buffer)',
      protocol: 'MQTT / HTTP Lokal · Kalibrasi Ambang Otomatis',
    },
    {
      layer: 'Lapisan 2 · Aplikasi PWA Offline-First',
      components: 'Antarmuka Web & Mobile Responsif · Service Worker Cache · Antrean Sinkronisasi Lokal · Panduan Suara & Mode Font Besar',
      protocol: 'IndexedDB / LocalStorage · Auto-Sync on Reconnect',
    },
    {
      layer: 'Lapisan 3 · Layanan Cloud & Koperasi',
      components: 'Manajemen Data Petani Satu Pintu · Marketplace & Ledger Bagi Hasil (88/7/5%) · API Harga Pangan · Proxy Cuaca Real-Time',
      protocol: 'REST JSON API · Ekspor PDF & CSV Terjadwal',
    },
    {
      layer: 'Lapisan 4 · Kecerdasan Agronomi AI',
      components: 'Pemindai Foto Kesehatan Daun & Grading Panen · Penyusun Panduan Perawatan Adaptif Berbasis Cuaca & Sensor Tanah',
      protocol: 'Gemini Vision & Structured JSON Schema Server-Side',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span>KOMPOS</span>
              <span aria-hidden="true">·</span>
              <span>Infrastruktur Koperasi Tani Cerdas</span>
              <span aria-hidden="true">·</span>
              <span>Offline-First PWA</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
              {t.overview.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {t.overview.heroDesc}
            </p>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.actions.scanAi}
            </button>
            <button
              type="button"
              onClick={onOpenHarvestModal}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.actions.logHarvest}
            </button>
            <button
              type="button"
              onClick={() => (onOpenAssistant ? onOpenAssistant() : onNavigate('assistant'))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-emerald-700/40 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>Asisten Cerdas</span>
            </button>
            <button
              type="button"
              onClick={handleVoiceOverview}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSpeaking ? <VolumeX className="w-4 h-4 text-rose-600" /> : <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />}
              <span>{isSpeaking ? t.actions.voiceStop : t.actions.voiceRead}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[260px] bg-slate-100 dark:bg-slate-900">
          {lowDataMode ? (
            <div className="h-full p-6 flex flex-col justify-between bg-emerald-950 text-emerald-50">
              <p className="text-xs font-mono text-emerald-300">
                Mode Hemat Data Aktif · SDG 10
              </p>
              <div className="space-y-2">
                <p className="text-lg font-semibold font-display">
                  Jaringan Koperasi Terhubung · {plots.length} Lahan Aktif
                </p>
                <p className="text-xs text-emerald-200 leading-relaxed">
                  Gambar latar disembunyikan otomatis untuk menghemat kuota di area sinyal lemah. Seluruh kendali IoT, checklist K3, buku untung-rugi, dan antrean offline tetap berjalan penuh.
                </p>
              </div>
              <p className="text-xs font-mono text-emerald-300">
                Hemat air {totalWaterSaved.toLocaleString('id-ID')} L · Panen {totalHarvestKg.toFixed(1)} kg
              </p>
            </div>
          ) : (
            <>
              <img
                src={HERO_IMG}
                alt="Rumah kaca komunitas petani KOMPOS dengan irigasi tetes otomatis dan sensor IoT"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-5 text-white">
                <p className="text-xs font-medium text-emerald-300">
                  Jaringan Koperasi Terhubung · {plots.length} Lahan Aktif
                </p>
                <p className="text-base font-semibold mt-1">
                  Otomatisasi Irigasi Tetes, K3 Petani & Kompos Mandiri
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Kelembapan Tanah Rata-Rata
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
            {avgMoisture}%
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
            Nominal · Sensor aktif di {plots.length} blok
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Penghematan Air Irigasi Tetes
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
            {totalWaterSaved.toLocaleString('id-ID')} L
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Efisiensi input dibandingkan siram manual
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Volume Panen Tercatat
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
            {totalHarvestKg.toFixed(1)} kg
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {harvests.length} pengiriman tervalidasi mutu
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Efisiensi Distribusi Koperasi
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
            {avgDistEfficiency}%
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
            88% nilai jual langsung ke petani
          </p>
        </div>
      </section>

      {/* Four Operational Pillars */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            {t.overview.pillarsTitle}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Kerangka Operasional & Program Kerja KOMPOS
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.index}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-medium">{pillar.index}. Pilar Strategis</span>
                    <Icon className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate(pillar.target)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <span>{pillar.cta}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SDGs & Sehat Sejahtera Compass Strip */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <Compass className="w-4 h-4" />
            <span>Kompas Dampak SDGs</span>
            <span aria-hidden="true">·</span>
            <span>SDG 1, 2, 3, 5, 6, 8, 9, 10, 12, 13, 15 & 17</span>
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Sehat Sejahtera: Keselamatan Kerja (APD), Keuangan Usaha Tani & Roadmap SDGs
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Kelola checklist APD pestisida, pengingat hidrasi, direktori Puskesmas/Posyandu, pencatatan untung-rugi usaha tani, jejaring mitra, serta validator fitur dan ekspor proposal dampak SDGs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('sdgs')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer w-fit"
        >
          <span>Buka Modul SDGs & K3</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </section>

      {/* System Architecture & Cooperative Blueprint */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Blueprint Teknis & Organisasi</span>
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              {t.overview.architectureTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={exportArchitectureBlueprintPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Proposal & Arsitektur PDF</span>
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setArchTab('layers')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              archTab === 'layers'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Arsitektur 4-Lapisan
          </button>
          <button
            type="button"
            onClick={() => setArchTab('legal')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              archTab === 'legal'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Tata Kelola & Legal Koperasi
          </button>
          <button
            type="button"
            onClick={() => setArchTab('programs')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              archTab === 'programs'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Program Kerja Prioritas
          </button>
        </div>

        {archTab === 'layers' && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {architectureLayers.map((row) => (
              <div key={row.layer} className="py-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                <div className="lg:col-span-3 text-sm font-semibold text-slate-900 dark:text-white">
                  {row.layer}
                </div>
                <div className="lg:col-span-6 text-sm text-slate-600 dark:text-slate-300">
                  {row.components}
                </div>
                <div className="lg:col-span-3 text-xs font-mono text-slate-500 dark:text-slate-400 lg:text-right">
                  {row.protocol}
                </div>
              </div>
            ))}
          </div>
        )}

        {archTab === 'legal' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Badan Hukum Koperasi Produsen</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Struktur keanggotaan terbuka untuk petani lahan, petani urban, dan unit pengolahan kompos dengan SHU transparan berbasis kontribusi panen.
              </p>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <FileText className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Standar Mutu & Bagi Hasil</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                88% pendapatan produk ke petani, 7% operasional logistik & server IoT, dan 5% dana cadangan bibit serta riset alat hemat biaya.
              </p>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <Users className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Akses Kolaboratif Lahan</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Pemilik kebun dapat membagikan hak pantau sensor & catatan pertumbuhan ke agronom koperasi atau tetangga klaster tanam.
              </p>
            </div>
          </div>
        )}

        {archTab === 'programs' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                01. Gerakan 100 Titik Irigasi Tetes Terjangkau
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Swakelola perakitan sensor kelembapan dan katup solenoid 12V bertenaga surya untuk menekan biaya air dan tenaga kerja hingga 45%.
              </p>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                02. Bank Kompos & Pakan Sirkular Desa
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Konversi limbah pasar menjadi kompos vermikultur SNI dan pakan maggot/bioflok untuk menutup siklus biaya pupuk kimia.
              </p>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                03. Sekolah Lapang Digital & Inklusif
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Pelatihan berkebun pemula dengan dukungan bahasa daerah, panduan suara interaktif, dan buku saku offline.
              </p>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                04. Pasar Tani Satu Pintu & QRIS Koperasi
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Distribusi langsung dari blok panen ke warung mitra dan konsumen kota dengan pelacakan status pesanan real-time.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
