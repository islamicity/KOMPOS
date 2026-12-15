import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BellRing,
  Bot,
  Check,
  CheckSquare,
  Compass,
  Copy,
  Download,
  Droplets,
  FileSpreadsheet,
  FileText,
  Handshake,
  HeartPulse,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import type {
  CommunityPartner,
  DevelopmentStage,
  FarmFinanceEntry,
  FarmPlot,
  HarvestRecord,
  HealthFacility,
  LanguageCode,
  NavSection,
  SafetyCheckItem,
  SdgFeatureItem,
} from '../types/kompos';
import { exportFinanceCsv, type SdgFinancePdfOptions } from '../utils/exportReports';
import { speakText, stopSpeaking } from '../utils/voiceGuide';
import { SdgFinancePdfModal } from './SdgFinancePdfModal';

interface SdgsModuleProps {
  plots: FarmPlot[];
  harvests: HarvestRecord[];
  financeEntries: FarmFinanceEntry[];
  safetyChecklist: SafetyCheckItem[];
  hydrationCountToday: number;
  lastRestBreakAt: string | null;
  sdgFeatures: SdgFeatureItem[];
  partners: CommunityPartner[];
  language: LanguageCode;
  lowDataMode: boolean;
  onToggleLowData: () => void;
  onNavigate: (section: NavSection) => void;
  onAddFinanceEntry: (entry: FarmFinanceEntry) => void;
  onDeleteFinanceEntry: (entryId: string) => void;
  onToggleSafetyItem: (itemId: string, checked: boolean) => void;
  onResetSafetyChecklist: () => void;
  onLogHydrationBreak: (nextCount: number) => void;
  onSendHealthReminder: () => void;
  onAddSdgFeature: (feature: SdgFeatureItem) => void;
  onCycleSdgFeatureStage: (featureId: string, stage: DevelopmentStage) => void;
  onAddPartner: (partner: CommunityPartner) => void;
  onPdfExported?: (filename: string) => void;
  onAskAssistant?: (prompt: string) => void;
}

type SdgTab = 'matrix' | 'health' | 'finance' | 'roadmap';

const ALL_SDG_CODES = [
  'SDG 1',
  'SDG 2',
  'SDG 3',
  'SDG 5',
  'SDG 6',
  'SDG 8',
  'SDG 9',
  'SDG 10',
  'SDG 12',
  'SDG 13',
  'SDG 15',
  'SDG 17',
];

const NEXT_STAGE: Record<DevelopmentStage, DevelopmentStage> = {
  Ideasi: 'Prototipe',
  Prototipe: 'Uji Coba Lapangan',
  'Uji Coba Lapangan': 'Ideasi',
};

const HEALTH_FACILITIES: HealthFacility[] = [
  {
    id: 'hf-1',
    name: 'Puskesmas Pakem Sleman (Unit IGD & UKK Tani)',
    type: 'Puskesmas',
    region: 'Sleman',
    hours: '24 Jam (IGD) · 07:30–14:00 (Poli)',
    services: 'Pemeriksaan paparan pestisida, dehidrasi panas, luka kerja lapangan, & rujukan',
    phone: '0274-895154',
  },
  {
    id: 'hf-2',
    name: 'Posyandu Tani & Lansia Merapi Blok A',
    type: 'Posyandu Tani',
    region: 'Sleman',
    hours: 'Rabu Minggu ke-2 · 08:00–11:30',
    services: 'Cek tekanan darah, konsultasi gizi keluarga petani, & pembagian masker APD',
    phone: '0812-2710-8831',
  },
  {
    id: 'hf-3',
    name: 'Puskesmas Jayagiri Lembang',
    type: 'Puskesmas',
    region: 'Lembang',
    hours: '07:30–15:00 · Siaga Darurat',
    services: 'Layanan kesehatan kerja hortikultura, ergonomi punggung, & keluhan pernapasan',
    phone: '022-2786128',
  },
  {
    id: 'hf-4',
    name: 'Puskesmas Bumiaji Kota Batu',
    type: 'Puskesmas',
    region: 'Kota Batu',
    hours: '07:30–14:30 · UGD 24 Jam',
    services: 'Pemeriksaan rutin petani sayur/kompos, imunisasi tetanus luka cangkul',
    phone: '0341-591032',
  },
  {
    id: 'hf-5',
    name: 'Sentra Informasi Keracunan Nasional (SIKerNas BPOM)',
    type: 'Darurat Pestisida',
    region: 'Nasional',
    hours: 'Senin–Minggu · Siaga Darurat',
    services: 'Panduan pertolongan pertama paparan/keracunan pestisida & bahan kimia tani',
    phone: '1500-533',
  },
  {
    id: 'hf-6',
    name: 'Layanan Telemedisin Kemenkes / HaloKemenkes',
    type: 'Telemedisin',
    region: 'Nasional',
    hours: '24 Jam · Konsultasi Awal',
    services: 'Triase gejala kelelahan panas, iritasi kulit/mata, & rujukan faskes terdekat',
    phone: '1500-567',
  },
];

const COMMODITY_OPTIONS = [
  'Cabai Rawit Merah',
  'Tomat Organik',
  'Pakcoy & Sayuran Daun',
  'Padi Sehat',
  'Kopi Rakyat',
  'Ikan Lele Bioflok',
];

function buildRoadmap(stage: DevelopmentStage, commodity: string, region: string) {
  const targetArea = region.trim() || 'Desa Mitra KOMPOS';
  if (stage === 'Ideasi') {
    return [
      {
        phase: 'Fase 1 · Validasi Masalah (Bulan 1–2)',
        sdgs: 'SDG 1, 2, 12',
        focus: `Pemetaan biaya input & pascapanen ${commodity} di ${targetArea}`,
        deliverables:
          'Wawancara minimal 25 petani (termasuk petani perempuan & pemuda), audit limbah organik untuk bahan kompos, dan validasi kebutuhan buku untung-rugi sederhana.',
      },
      {
        phase: 'Fase 2 · Desain Inklusif & K3 (Bulan 3–4)',
        sdgs: 'SDG 3, 5, 10',
        focus: 'Purwarupa ringan ramah literasi digital & protokol sehat kerja',
        deliverables:
          'Uji tampilan font besar, mode hemat data, bahasa daerah, panduan suara, serta penyusunan checklist APD bersama Puskesmas setempat.',
      },
      {
        phase: 'Fase 3 · Pilot Mini & Proposal Kemitraan (Bulan 5–6)',
        sdgs: 'SDG 9, 17',
        focus: 'Proposal CSR/hibah berbasis indikator dampak terukur',
        deliverables:
          'Penetapan 3 demplot sensor kelembapan terjangkau dan penandatanganan dukungan awal penyuluh pertanian serta offtaker lokal.',
      },
    ];
  }
  if (stage === 'Prototipe') {
    return [
      {
        phase: 'Fase 1 · Uji Fungsi Lapangan Terbatas (Bulan 1–2)',
        sdgs: 'SDG 2, 6, 9, 12',
        focus: `Integrasi kalkulator kompos & sensor pada ${commodity}`,
        deliverables:
          'Kalibrasi ambang kelembapan tanah irigasi tetes di 3–5 lahan contoh, pencatatan limbah organik terolah (kg), serta pengujian sinkronisasi offline saat sinyal lemah.',
      },
      {
        phase: 'Fase 2 · Aktivasi Sehat & Ekonomi Koperasi (Bulan 3–4)',
        sdgs: 'SDG 1, 3, 8',
        focus: 'Kepatuhan APD rutin, buku untung-rugi, & uji transaksi pasar',
        deliverables:
          'Integrasi direktori Posyandu/Puskesmas di wilayah ' +
          targetArea +
          ', pencatatan margin bersih petani secara transparan, dan pelatihan literasi keuangan untuk KWT.',
      },
      {
        phase: 'Fase 3 · Evaluasi Dampak & Kesiapan Skala (Bulan 5–6)',
        sdgs: 'SDG 5, 13, 17',
        focus: 'Laporan metrik bukti untuk perluasan desa & pendanaan',
        deliverables:
          'Kompilasi data penghematan air (%), penurunan pupuk kimia, adopsi peringatan cuaca ekstrem, serta umpan balik aksesibilitas pengguna.',
      },
    ];
  }
  return [
    {
      phase: 'Fase 1 · Standardisasi & Pengukuran Dampak (Bulan 1–3)',
      sdgs: 'SDG 1, 2, 6, 12',
      focus: `Skalasi klaster ${commodity} di ${targetArea}`,
      deliverables:
        'Audit berkala produktivitas panen (kg/m²), rasio kompos organik >= 75%, pengurangan food loss pascapanen, dan perbandingan pendapatan sebelum-sesudah bergabung KOMPOS.',
    },
    {
      phase: 'Fase 2 · Program Petani Sehat & Adaptasi Iklim (Bulan 4–6)',
      sdgs: 'SDG 3, 13, 15',
      focus: 'Monitoring K3 rutin & kesehatan tanah jangka panjang',
      deliverables:
        'Jadwal cek kesehatan berkala bersama Puskesmas, target kepatuhan APD >= 90%, pemetaan pH tanah lintas musim, dan respon cepat peringatan cuaca ekstrem.',
    },
    {
      phase: 'Fase 3 · Replikasi Kemitraan Lintas Wilayah (Bulan 7–12)',
      sdgs: 'SDG 5, 8, 10, 17',
      focus: 'Kemandirian koperasi, akses modal mikro & regenerasi petani muda',
      deliverables:
        'Kemitraan kontrak jangka panjang dengan offtaker, skema pembiayaan mikro ramah petani perempuan, dan publikasi laporan keberlanjutan tahunan berbasis PDF/CSV.',
    },
  ];
}

export const SdgsModule: React.FC<SdgsModuleProps> = ({
  plots,
  harvests,
  financeEntries,
  safetyChecklist,
  hydrationCountToday,
  lastRestBreakAt,
  sdgFeatures,
  partners,
  language,
  lowDataMode,
  onToggleLowData,
  onNavigate,
  onAddFinanceEntry,
  onDeleteFinanceEntry,
  onToggleSafetyItem,
  onResetSafetyChecklist,
  onLogHydrationBreak,
  onSendHealthReminder,
  onAddSdgFeature,
  onCycleSdgFeatureStage,
  onAddPartner,
  onPdfExported,
  onAskAssistant,
}) => {
  const [activeTab, setActiveTab] = useState<SdgTab>('matrix');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfPurpose, setPdfPurpose] =
    useState<SdgFinancePdfOptions['documentPurpose']>('Proposal Pendanaan / CSR');

  // Health tab state
  const [regionFilter, setRegionFilter] = useState<string>('Semua');
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);

  // Finance tab state
  const [financeFilter, setFinanceFilter] = useState<'Semua' | 'Pemasukan' | 'Pengeluaran'>('Semua');
  const [finType, setFinType] = useState<'Pemasukan' | 'Pengeluaran'>('Pengeluaran');
  const [finCategory, setFinCategory] = useState<FarmFinanceEntry['category']>('Pupuk & Organik');
  const [finPlotName, setFinPlotName] = useState(plots[0]?.name || 'Greenhouse Merapi Blok A');
  const [finAmount, setFinAmount] = useState('');
  const [finDesc, setFinDesc] = useState('');

  // Roadmap & Validator state
  const [targetStage, setTargetStage] = useState<DevelopmentStage>('Prototipe');
  const [targetCommodity, setTargetCommodity] = useState('Cabai Rawit Merah');
  const [targetRegion, setTargetRegion] = useState('Sleman, DI Yogyakarta');

  const [featName, setFeatName] = useState('');
  const [featSdgs, setFeatSdgs] = useState<string[]>(['SDG 2', 'SDG 12']);
  const [featMetric, setFeatMetric] = useState('');
  const [featBeneficiary, setFeatBeneficiary] = useState('Petani anggota koperasi & KWT perempuan');
  const [featStage, setFeatStage] = useState<DevelopmentStage>('Ideasi');

  // Partner form state
  const [partnerName, setPartnerName] = useState('');
  const [partnerCategory, setPartnerCategory] =
    useState<CommunityPartner['category']>('Penyuluh Pertanian');
  const [partnerRegion, setPartnerRegion] = useState('');
  const [partnerRole, setPartnerRole] = useState('');
  const [partnerContact, setPartnerContact] = useState('');

  // Live computed metrics tied directly to real store records
  const totalWaterSaved = useMemo(
    () => plots.reduce((acc, p) => acc + p.waterSavedLiters, 0),
    [plots]
  );
  const totalHarvestKg = useMemo(
    () => harvests.reduce((acc, h) => acc + h.weightKg, 0),
    [harvests]
  );
  const avgCompostPct = useMemo(
    () =>
      plots.length
        ? Math.round(plots.reduce((acc, p) => acc + p.compostRatioPct, 0) / plots.length)
        : 0,
    [plots]
  );

  const safetyCheckedCount = useMemo(
    () => safetyChecklist.filter((s) => s.checked).length,
    [safetyChecklist]
  );
  const safetyPct = safetyChecklist.length
    ? Math.round((safetyCheckedCount / safetyChecklist.length) * 100)
    : 0;

  const financeSummary = useMemo(() => {
    const income = financeEntries
      .filter((e) => e.type === 'Pemasukan')
      .reduce((acc, e) => acc + e.amountIdr, 0);
    const expense = financeEntries
      .filter((e) => e.type === 'Pengeluaran')
      .reduce((acc, e) => acc + e.amountIdr, 0);
    const net = income - expense;
    const marginPct = income > 0 ? Math.round((net / income) * 100) : 0;
    return { income, expense, net, marginPct };
  }, [financeEntries]);

  const filteredFinance = useMemo(() => {
    if (financeFilter === 'Semua') return financeEntries;
    return financeEntries.filter((e) => e.type === financeFilter);
  }, [financeEntries, financeFilter]);

  const filteredFacilities = useMemo(() => {
    if (regionFilter === 'Semua') return HEALTH_FACILITIES;
    return HEALTH_FACILITIES.filter(
      (f) => f.region === regionFilter || f.region === 'Nasional'
    );
  }, [regionFilter]);

  const roadmapPhases = useMemo(
    () => buildRoadmap(targetStage, targetCommodity, targetRegion),
    [targetStage, targetCommodity, targetRegion]
  );

  const sdgMatrixRows = [
    {
      focus: 'SDG 1 & 8 · Ekonomi & Kesejahteraan',
      role: 'Meningkatkan margin pendapatan dan keberlanjutan usaha tani melalui akses pasar langsung dan literasi keuangan.',
      indicator: `Laba bersih tercatat Rp ${financeSummary.net.toLocaleString('id-ID')} (margin ${financeSummary.marginPct}%) · Bagi hasil pasar 88%`,
      actionLabel: 'Buka Keuangan',
      onAction: () => setActiveTab('finance'),
    },
    {
      focus: 'SDG 2 & 9 · Pangan & Inovasi',
      role: 'Mendorong otomatisasi irigasi/sensor skala terjangkau untuk menekan gagal panen dan menjaga produktivitas pangan.',
      indicator: `${plots.length} lahan IoT aktif · ${totalHarvestKg.toFixed(1)} kg panen tervalidasi mutu`,
      actionLabel: 'Buka IoT',
      onAction: () => onNavigate('iot'),
    },
    {
      focus: 'SDG 3 · Kesehatan & K3 Petani',
      role: 'Melindungi keselamatan kerja petani dari kelelahan panas, paparan pestisida, serta mendekatkan akses faskes desa.',
      indicator: `Checklist APD ${safetyCheckedCount}/${safetyChecklist.length} (${safetyPct}%) · Hidrasi ${hydrationCountToday}/8 gelas`,
      actionLabel: 'Buka K3 & Sehat',
      onAction: () => setActiveTab('health'),
    },
    {
      focus: 'SDG 6, 12, 13 & 15 · Lingkungan & Sirkular',
      role: 'Mengolah limbah organik menjadi kompos bernilai guna, menghemat sumber air, dan memberi peringatan dini iklim.',
      indicator: `Rata-rata media kompos ${avgCompostPct}% · ${totalWaterSaved.toLocaleString('id-ID')} L air dihemat`,
      actionLabel: 'Buka Kalkulator',
      onAction: () => onNavigate('calendar'),
    },
    {
      focus: 'SDG 5, 10 & 17 · Inklusi & Kolaborasi',
      role: 'Menjamin akses setara bagi petani perempuan, muda, dan daerah minim sinyal sambil memperkuat jejaring kemitraan.',
      indicator: `${partners.length} mitra aktif · 4 bahasa + suara · Mode hemat data ${lowDataMode ? 'aktif' : 'siaga'}`,
      actionLabel: 'Buka Mitra',
      onAction: () => setActiveTab('roadmap'),
    },
  ];

  const handleToggleVoice = (text: string) => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const ok = speakText(text, language, () => setIsSpeaking(false));
    if (ok) setIsSpeaking(true);
  };

  const handleCopyPhone = async (facility: HealthFacility) => {
    try {
      await navigator.clipboard.writeText(facility.phone);
      setCopiedPhoneId(facility.id);
      window.setTimeout(() => setCopiedPhoneId(null), 2000);
    } catch {
      setCopiedPhoneId(facility.id);
      window.setTimeout(() => setCopiedPhoneId(null), 2000);
    }
  };

  const handleAddFinance = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(finAmount);
    if (!finDesc.trim() || !numeric || numeric <= 0) return;
    onAddFinanceEntry({
      id: `fin-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      type: finType,
      category: finCategory,
      description: finDesc.trim(),
      amountIdr: Math.round(numeric),
      plotName: finPlotName,
    });
    setFinAmount('');
    setFinDesc('');
  };

  const handleToggleSdgChip = (code: string) => {
    setFeatSdgs((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  };

  const handleAddFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featName.trim() || !featMetric.trim()) return;
    onAddSdgFeature({
      id: `sdgf-${Date.now()}`,
      name: featName.trim(),
      sdgCodes: [...featSdgs],
      evidenceMetric: featMetric.trim(),
      beneficiaryGroup: featBeneficiary.trim() || 'Anggota koperasi KOMPOS',
      stage: featStage,
    });
    setFeatName('');
    setFeatMetric('');
  };

  const handleAddPartnerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim()) return;
    onAddPartner({
      id: `prt-${Date.now()}`,
      name: partnerName.trim(),
      category: partnerCategory,
      region: partnerRegion.trim() || targetRegion,
      roleNote: partnerRole.trim() || 'Kolaborasi penguatan ekosistem KOMPOS.',
      contact: partnerContact.trim() || 'Sekretariat Koperasi KOMPOS',
    });
    setPartnerName('');
    setPartnerRegion('');
    setPartnerRole('');
    setPartnerContact('');
  };

  const openPdfExportModal = (
    purpose: SdgFinancePdfOptions['documentPurpose'] = 'Proposal Pendanaan / CSR'
  ) => {
    setPdfPurpose(purpose);
    setPdfModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            <Compass className="w-4 h-4" />
            <span>Kerangka SDGs Terintegrasi</span>
            <span aria-hidden="true">·</span>
            <span>Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Kompas Dampak SDGs, Kesehatan Petani & Ekonomi Koperasi
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
            Menyatukan otomatisasi pertanian, keselamatan kerja petani, ekonomi sirkular kompos, inklusi sosial, dan kemitraan dalam satu tolok ukur dampak yang terukur.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onAskAssistant && (
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  'Analisis kesenjangan dampak SDGs dan K3 saat ini, lalu usulkan 1 fitur pengembangan baru atau mitra SDG 17 yang paling berdampak untuk KOMPOS.'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-emerald-700/40 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/70 text-xs font-medium text-emerald-800 dark:text-emerald-300 whitespace-nowrap cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>Tanya Asisten SDGs</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              handleToggleVoice(
                `Ringkasan dampak SDGs KOMPOS Sehat Sejahtera. Penghematan air ${totalWaterSaved} liter, total panen ${totalHarvestKg.toFixed(
                  1
                )} kilogram, kepatuhan keselamatan kerja APD ${safetyPct} persen, rasio kompos rata-rata ${avgCompostPct} persen, dan laba bersih usaha tani ${financeSummary.net} rupiah.`
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
          >
            {isSpeaking ? (
              <VolumeX className="w-4 h-4 text-rose-600" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            )}
            <span>{isSpeaking ? 'Hentikan Suara' : 'Bacakan Ringkasan'}</span>
          </button>

          <button
            type="button"
            onClick={() => openPdfExportModal('Proposal Pendanaan / CSR')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor SDGs & Keuangan PDF</span>
          </button>
        </div>
      </section>

      {/* Sub-module Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
        {[
          { id: 'matrix' as SdgTab, label: 'Matriks & Dampak' },
          { id: 'health' as SdgTab, label: 'Sehat & K3 Petani (SDG 3)' },
          { id: 'finance' as SdgTab, label: 'Keuangan & Inklusi (SDG 1, 5, 8)' },
          { id: 'roadmap' as SdgTab, label: 'Validator, Mitra & Roadmap (SDG 17)' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Live Impact Matrix */}
      {activeTab === 'matrix' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">SDG 2, 6 & 9 · Pangan & Air</p>
              <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                {totalWaterSaved.toLocaleString('id-ID')} L
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                Air dihemat · {totalHarvestKg.toFixed(1)} kg panen
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">SDG 3 · Kepatuhan APD & K3</p>
              <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                {safetyPct}%
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Hidrasi harian {hydrationCountToday} / 8 gelas
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">SDG 1 & 8 · Laba Bersih Tani</p>
              <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                Rp {financeSummary.net.toLocaleString('id-ID')}
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                Margin {financeSummary.marginPct}% · Bagi hasil 88%
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">SDG 12, 13 & 15 · Sirkular</p>
              <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                {avgCompostPct}%
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Rata-rata media kompos · {partners.length} mitra
              </p>
            </div>
          </section>

          {/* Compact Matrix Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Matriks Ringkas Peran SDGs pada Superaplikasi KOMPOS
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Indikator diperbarui otomatis dari data operasional lahan
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 pr-4 font-medium">Fokus SDGs</th>
                    <th className="py-3 px-4 font-medium">Peran bagi Superaplikasi KOMPOS</th>
                    <th className="py-3 px-4 font-medium">Indikator Dampak Aktual</th>
                    <th className="py-3 pl-4 font-medium text-right">Akses Modul</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sdgMatrixRows.map((row) => (
                    <tr key={row.focus} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {row.focus}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 max-w-md">
                        {row.role}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-700 dark:text-slate-200">
                        {row.indicator}
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        <button
                          type="button"
                          onClick={row.onAction}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          <span>{row.actionLabel}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3 Strategic Dimensions */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">01. Nilai Inti & Kesehatan</p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Otomatisasi, Sehat, & Sejahtera
              </h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Menghindari fitur yang tumpang tindih dengan memetakan setiap modul langsung ke peningkatan hasil panen, perlindungan kesehatan kerja petani, dan kenaikan margin bersih koperasi.
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">02. Ekonomi Sirkular</p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Kompos, Iklim & Air Bersih
              </h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Limbah organik kembali menjadi kesuburan tanah jangka panjang (SDG 12 & 15), irigasi tetes menjaga sumber air desa (SDG 6), dan peringatan cuaca memperkuat adaptasi iklim (SDG 13).
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">03. Inklusi Sosial</p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Ramah Gender & Literasi Beragam
              </h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Antarmuka sederhana dengan pilihan bahasa daerah, font besar, panduan suara, mode hemat data, serta akses setara bagi petani perempuan dan generasi muda (SDG 5 & 10).
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Health & K3 Petani (SDG 3) */}
      {activeTab === 'health' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* PPE / APD Checklist */}
            <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>SDG 3 · Keselamatan Kerja Lapangan</span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
                    Checklist APD & Pemakaian Pestisida Aman
                  </h2>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {safetyCheckedCount}/{safetyChecklist.length} ({safetyPct}%)
                  </span>
                  <button
                    type="button"
                    onClick={onResetSafetyChecklist}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Harian</span>
                  </button>
                </div>
              </div>

              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-700 dark:bg-emerald-500 transition-all"
                  style={{ width: `${safetyPct}%` }}
                />
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {safetyChecklist.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleSafetyItem(item.id, !item.checked)}
                    className="w-full py-3 flex items-start gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg px-2 transition-colors cursor-pointer"
                  >
                    <span className="mt-0.5 text-emerald-700 dark:text-emerald-400 shrink-0">
                      {item.checked ? (
                        <CheckSquare className="w-5 h-5" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </span>
                    <span className="flex-1 text-sm">
                      <span
                        className={
                          item.checked
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-100'
                        }
                      >
                        {item.label}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Kategori: {item.category}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Hydration, Rest Break & First Aid */}
            <div className="lg:col-span-5 space-y-6">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Droplets className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>Pencegahan Kelelahan Panas</span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
                      Pelacak Hidrasi & Istirahat Teduh
                    </h3>
                  </div>
                  <span className="text-xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {hydrationCountToday} / 8
                  </span>
                </div>

                <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 dark:bg-emerald-500 transition-all"
                    style={{ width: `${Math.min(100, Math.round((hydrationCountToday / 8) * 100))}%` }}
                  />
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Jeda istirahat terakhir tercatat:{' '}
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                    {lastRestBreakAt || 'Belum tercatat'}
                  </span>{' '}
                  · Anjuran minum 1 gelas setiap 30–45 menit di bawah terik matahari.
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onLogHydrationBreak(hydrationCountToday + 1)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Catat +1 Gelas & Jeda</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSendHealthReminder}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span>Kirim Pengingat</span>
                  </button>
                </div>
              </section>

              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Pertolongan Pertama Paparan Pestisida
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleVoice(
                        'Pertolongan pertama paparan pestisida. Satu, segera pindah ke tempat teduh dan berudara segar. Dua, lepas pakaian yang terkena cairan dan bilas kulit atau mata dengan air mengalir selama lima belas menit. Tiga, jangan memaksa muntah jika tertelan, segera bawa label kemasan ke Puskesmas terdekat atau hubungi 1500 533.'
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Suara</span>
                  </button>
                </div>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <li>Segera hentikan penyemprotan dan pindah ke area teduh berudara segar.</li>
                  <li>Lepas pakaian terkontaminasi; bilas kulit/mata dengan air bersih mengalir minimal 15 menit.</li>
                  <li>Jika muncul pusing berat, mual, atau sesak, segera ke Puskesmas terdekat sambil membawa foto/label kemasan.</li>
                </ol>
              </section>
            </div>
          </div>

          {/* Health Facilities Directory */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <HeartPulse className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Akses Cepat Layanan Kesehatan Desa & Darurat</span>
                </div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
                  Direktori Puskesmas, Posyandu Tani & Telemedisin
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
                {['Semua', 'Sleman', 'Lembang', 'Kota Batu', 'Nasional'].map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                      regionFilter === reg
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {reg}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredFacilities.map((fac) => (
                <div
                  key={fac.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {fac.type} · {fac.region} · {fac.hours}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {fac.name}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{fac.services}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyPhone(fac)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-mono font-medium cursor-pointer"
                    >
                      {copiedPhoneId === fac.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{fac.phone}</span>
                        </>
                      )}
                    </button>
                    <a
                      href={`tel:${fac.phone.replace(/[^0-9+]/g, '')}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Hubungi</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Farm Finance Ledger & Inclusion (SDG 1, 5, 8 & 10) */}
      {activeTab === 'finance' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Pemasukan Usaha Tani</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                Rp {financeSummary.income.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Biaya Operasional & APD</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                Rp {financeSummary.expense.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Laba Bersih & Margin</p>
              <p
                className={`mt-1.5 text-2xl font-semibold font-mono tabular-nums ${
                  financeSummary.net >= 0
                    ? 'text-slate-900 dark:text-white'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                Rp {financeSummary.net.toLocaleString('id-ID')}
              </p>
              <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                Margin bersih: {financeSummary.marginPct}%
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Add Finance Entry Form */}
            <form
              onSubmit={handleAddFinance}
              className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3.5 h-fit"
            >
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Catat Untung-Rugi Usaha Tani
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['Pemasukan', 'Pengeluaran'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      setFinType(kind);
                      setFinCategory(
                        kind === 'Pemasukan' ? 'Penjualan Panen' : 'Pupuk & Organik'
                      );
                    }}
                    className={`flex-1 py-2 text-xs font-medium rounded-md cursor-pointer ${
                      finType === kind
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {kind}
                  </button>
                ))}
              </div>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Kategori
                <select
                  value={finCategory}
                  onChange={(e) =>
                    setFinCategory(e.target.value as FarmFinanceEntry['category'])
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {finType === 'Pemasukan' ? (
                    <>
                      <option value="Penjualan Panen">Penjualan Panen</option>
                      <option value="Penjualan Kompos">Penjualan Kompos</option>
                    </>
                  ) : (
                    <>
                      <option value="Bibit & Media">Bibit & Media</option>
                      <option value="Pupuk & Organik">Pupuk & Organik</option>
                      <option value="Irigasi & Listrik IoT">Irigasi & Listrik IoT</option>
                      <option value="APD & Kesehatan">APD & Kesehatan</option>
                      <option value="Distribusi">Distribusi</option>
                    </>
                  )}
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Blok / Lahan
                <select
                  value={finPlotName}
                  onChange={(e) => setFinPlotName(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {plots.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                  <option value="Koperasi Umum">Koperasi Umum</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nominal (Rp)
                <input
                  type="number"
                  min={1000}
                  step={500}
                  placeholder="Contoh: 250000"
                  value={finAmount}
                  onChange={(e) => setFinAmount(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Keterangan Singkat
                <input
                  type="text"
                  placeholder="Misal: Beli sekam bakar & sarung tangan"
                  value={finDesc}
                  onChange={(e) => setFinDesc(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan Catatan Keuangan</span>
              </button>
            </form>

            {/* Finance Ledger Table */}
            <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['Semua', 'Pemasukan', 'Pengeluaran'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFinanceFilter(f)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        financeFilter === f
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openPdfExportModal('Laporan Rapat Anggota Koperasi')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Ekspor Keuangan & SDGs PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportFinanceCsv(financeEntries)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Ekspor Buku Kas CSV</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-3 font-medium">Tanggal</th>
                      <th className="py-2.5 px-3 font-medium">Keterangan & Lahan</th>
                      <th className="py-2.5 px-3 font-medium text-right">Nominal</th>
                      <th className="py-2.5 pl-3 font-medium text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredFinance.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                        >
                          Belum ada transaksi pada filter ini.
                        </td>
                      </tr>
                    ) : (
                      filteredFinance.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-3 pr-3 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {entry.date}
                          </td>
                          <td className="py-3 px-3">
                            <p className="font-medium text-slate-900 dark:text-white">
                              {entry.description}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {entry.type} · {entry.category} · {entry.plotName}
                            </p>
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap font-medium ${
                              entry.type === 'Pemasukan'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {entry.type === 'Pemasukan' ? '+' : '-'}Rp{' '}
                            {entry.amountIdr.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteFinanceEntry(entry.id)}
                              aria-label={`Hapus catatan ${entry.description}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Social Inclusion & Financial Literacy (SDG 5 & 10) */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                SDG 5 · Kesetaraan Gender
              </p>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Akses Setara Petani Perempuan & KWT
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Akun koperasi, pencatatan keuangan mandiri, dan pembiayaan mikro BMT terbuka setara bagi Kelompok Wanita Tani dan pengelola kebun pekarangan.
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                SDG 10 · Mengurangi Kesenjangan
              </p>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Mode Hemat Data & Literasi Digital Ringan
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Saat berada di desa dengan sinyal lemah, aktifkan mode hemat data untuk meringankan tampilan gambar sambil tetap menjaga fungsi penuh offline.
              </p>
              <button
                type="button"
                onClick={onToggleLowData}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
              >
                {lowDataMode ? 'Nonaktifkan Hemat Data' : 'Aktifkan Mode Hemat Data'}
              </button>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                SDG 8 · Literasi Finansial Tani
              </p>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Aturan Sederhana 70 / 20 / 10 Panen
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Sisihkan 70% hasil bersih untuk kebutuhan keluarga, 20% modal bibit/kompos/perawatan IoT musim depan, dan 10% dana darurat kesehatan & cuaca ekstrem.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Roadmap Planner, Feature Validator & Partnerships (SDG 17) */}
      {activeTab === 'roadmap' && (
        <div className="space-y-6">
          {/* Interactive Roadmap Generator */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Perencanaan Proposal, Pitch & Rintisan Bertahap
                </p>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
                  Pemetaan Roadmap SDGs per Tahap, Komoditas & Wilayah
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openPdfExportModal('Proposal Pendanaan / CSR')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer w-fit"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Proposal & Keuangan PDF</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tahap Pengembangan
                </span>
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['Ideasi', 'Prototipe', 'Uji Coba Lapangan'] as DevelopmentStage[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTargetStage(st)}
                        className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md truncate cursor-pointer ${
                          targetStage === st
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {st === 'Uji Coba Lapangan' ? 'Uji Coba' : st}
                      </button>
                    )
                  )}
                </div>
              </div>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Komoditas Utama
                <select
                  value={targetCommodity}
                  onChange={(e) => setTargetCommodity(e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {COMMODITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Wilayah Sasaran
                <input
                  type="text"
                  value={targetRegion}
                  onChange={(e) => setTargetRegion(e.target.value)}
                  placeholder="Contoh: Sleman, DI Yogyakarta"
                  className="mt-1.5 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {roadmapPhases.map((rp) => (
                <div
                  key={rp.phase}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    {rp.phase} · {rp.sdgs}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {rp.focus}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rp.deliverables}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* SDG Feature Validator */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddFeature}
              className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3.5 h-fit"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Kerangka Validasi Fitur SDGs
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Uji setiap fitur baru: menguatkan SDG mana, siapa penerima manfaatnya, dan apa metrik buktinya?
                </p>
              </div>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nama Fitur / Program Kerja
                <input
                  type="text"
                  placeholder="Misal: Jadwal Tukar Limbah Pasar ke Kompos"
                  value={featName}
                  onChange={(e) => setFeatName(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pilih Sasaran SDGs Terkait
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SDG_CODES.map((code) => {
                    const active = featSdgs.includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleToggleSdgChip(code)}
                        className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Metrik Bukti Dampak
                <input
                  type="text"
                  placeholder="Misal: Volume limbah terolah >= 500 kg/bulan"
                  value={featMetric}
                  onChange={(e) => setFeatMetric(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Penerima Manfaat
                  <input
                    type="text"
                    value={featBeneficiary}
                    onChange={(e) => setFeatBeneficiary(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tahap Awal
                  <select
                    value={featStage}
                    onChange={(e) => setFeatStage(e.target.value as DevelopmentStage)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Ideasi">Ideasi</option>
                    <option value="Prototipe">Prototipe</option>
                    <option value="Uji Coba Lapangan">Uji Coba Lapangan</option>
                  </select>
                </label>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan Fitur ke Backlog SDGs</span>
              </button>
            </form>

            <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Backlog Fitur Tervalidasi ({sdgFeatures.length})
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {sdgFeatures.map((feat) => (
                  <div
                    key={feat.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                        {feat.sdgCodes.join(' · ')}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {feat.name}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Bukti: {feat.evidenceMetric}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Sasaran: {feat.beneficiaryGroup}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCycleSdgFeatureStage(feat.id, NEXT_STAGE[feat.stage])}
                      title="Klik untuk memajukan tahap fitur"
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer w-fit"
                    >
                      {feat.stage}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Community & Multi-Stakeholder Partnerships (SDG 17) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              <Handshake className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  SDG 17 · Kemitraan untuk Mencapai Tujuan
                </p>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Jejaring Penyuluh, Keuangan Mikro, KWT, Akademisi & Offtaker
                </h2>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {partners.map((prt) => (
                <div
                  key={prt.id}
                  className="py-3 grid grid-cols-1 md:grid-cols-12 gap-2 items-center text-sm"
                >
                  <div className="md:col-span-4">
                    <p className="font-semibold text-slate-900 dark:text-white">{prt.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {prt.category} · {prt.region}
                    </p>
                  </div>
                  <div className="md:col-span-5 text-xs text-slate-600 dark:text-slate-300">
                    {prt.roleNote}
                  </div>
                  <div className="md:col-span-3 text-xs font-mono text-slate-700 dark:text-slate-200 md:text-right">
                    {prt.contact}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddPartnerSubmit}
              className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
            >
              <input
                type="text"
                placeholder="Nama lembaga / mitra"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <select
                value={partnerCategory}
                onChange={(e) =>
                  setPartnerCategory(e.target.value as CommunityPartner['category'])
                }
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Penyuluh Pertanian">Penyuluh Pertanian</option>
                <option value="Keuangan Mikro">Keuangan Mikro</option>
                <option value="Kelompok Tani Perempuan">Kelompok Tani Perempuan</option>
                <option value="Akademisi & Riset">Akademisi & Riset</option>
                <option value="Offtaker & Pasar">Offtaker & Pasar</option>
              </select>
              <input
                type="text"
                placeholder="Peran kemitraan singkat"
                value={partnerRole}
                onChange={(e) => setPartnerRole(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <input
                type="text"
                placeholder="Kontak / telepon / email"
                value={partnerContact}
                onChange={(e) => setPartnerContact(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Mitra</span>
              </button>
            </form>
          </section>
        </div>
      )}

      <SdgFinancePdfModal
        isOpen={pdfModalOpen}
        defaultPurpose={pdfPurpose}
        stage={targetStage}
        commodity={targetCommodity}
        region={targetRegion}
        plots={plots}
        harvests={harvests}
        financeEntries={financeEntries}
        safetyChecklist={safetyChecklist}
        hydrationCountToday={hydrationCountToday}
        lastRestBreakAt={lastRestBreakAt}
        roadmapPhases={roadmapPhases}
        features={sdgFeatures}
        partners={partners}
        lowDataMode={lowDataMode}
        onClose={() => setPdfModalOpen(false)}
        onExported={onPdfExported}
      />
    </div>
  );
};
