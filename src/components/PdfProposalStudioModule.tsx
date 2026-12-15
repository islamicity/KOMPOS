import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CheckSquare,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Plus,
  RefreshCw,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  BudgetLineItem,
  CommunityPartner,
  DevelopmentStage,
  FarmFinanceEntry,
  FarmPlot,
  HarvestRecord,
  PdfExportHistoryItem,
  SafetyCheckItem,
  SdgFeatureItem,
} from '../types/kompos';
import {
  buildSdgRoadmap,
  exportFinanceCsv,
  exportSdgFinanceReportPdf,
  type ProposalDocumentPurpose,
} from '../utils/exportReports';

interface PdfProposalStudioModuleProps {
  plots: FarmPlot[];
  harvests: HarvestRecord[];
  financeEntries: FarmFinanceEntry[];
  safetyChecklist: SafetyCheckItem[];
  hydrationCountToday: number;
  lastRestBreakAt: string | null;
  sdgFeatures: SdgFeatureItem[];
  partners: CommunityPartner[];
  lowDataMode: boolean;
  onExported?: (filename: string) => void;
  onAskAssistant?: (prompt: string) => void;
}

const DRAFT_KEY = 'kompos_pdf_proposal_draft_v1';
const HISTORY_KEY = 'kompos_pdf_export_history_v1';

const DEFAULT_BUDGET: BudgetLineItem[] = [
  {
    id: 'rab-1',
    title: 'Paket Node IoT Irigasi Tetes & Panel Surya Mini',
    sdgTag: 'SDG 2, 6, 9',
    quantity: 5,
    unit: 'unit',
    unitCostIdr: 650000,
  },
  {
    id: 'rab-2',
    title: 'Perluasan Rumah Kompos Vermikultur & Pencacah Organik',
    sdgTag: 'SDG 12, 13, 15',
    quantity: 1,
    unit: 'paket',
    unitCostIdr: 4200000,
  },
  {
    id: 'rab-3',
    title: 'Paket APD Petani (Respirator, Sarung Tangan Nitril, Bot) & P3K',
    sdgTag: 'SDG 3',
    quantity: 15,
    unit: 'set',
    unitCostIdr: 185000,
  },
  {
    id: 'rab-4',
    title: 'Sekolah Lapang Literasi Keuangan & Digital KWT Perempuan',
    sdgTag: 'SDG 1, 5, 8, 10',
    quantity: 2,
    unit: 'sesi',
    unitCostIdr: 1100000,
  },
];

interface DraftState {
  groupName: string;
  proposalTitle: string;
  recipientName: string;
  documentPurpose: ProposalDocumentPurpose;
  periodLabel: string;
  stage: DevelopmentStage;
  commodity: string;
  region: string;
  executiveSummary: string;
  chairpersonName: string;
  treasurerName: string;
  includeCoverPage: boolean;
  includeSdgMatrix: boolean;
  includeFinanceDetail: boolean;
  includeBudgetPlan: boolean;
  includeHealthK3: boolean;
  includeRoadmapFeatures: boolean;
  includePartners: boolean;
  budgetItems: BudgetLineItem[];
}

function makeDefaultPeriod(): string {
  return new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

function makeAutoSummary(params: {
  groupName: string;
  commodity: string;
  region: string;
  plotCount: number;
  harvestKg: number;
  waterSavedL: number;
  avgCompostPct: number;
  netProfitIdr: number;
  marginPct: number;
  safetyPct: number;
  budgetTotalIdr: number;
  includeBudget: boolean;
}): string {
  const budgetSentence =
    params.includeBudget && params.budgetTotalIdr > 0
      ? ` Melalui proposal ini, kami mengajukan dukungan pendanaan terukur sebesar Rp ${params.budgetTotalIdr.toLocaleString('id-ID')} untuk memperluas otomatisasi irigasi, rumah kompos sirkular, keselamatan kerja petani (APD), serta pelatihan inklusif kelompok tani.`
      : '';
  return `${params.groupName} mengelola ${params.plotCount} lahan produktif komoditas ${params.commodity} di ${params.region}. Hingga periode laporan ini, tercatat volume panen ${params.harvestKg.toFixed(1)} kg, penghematan air irigasi tetes ${params.waterSavedL.toLocaleString('id-ID')} liter, rata-rata media kompos organik ${params.avgCompostPct}%, kepatuhan APD/K3 sebesar ${params.safetyPct}%, serta laba bersih usaha tani Rp ${params.netProfitIdr.toLocaleString('id-ID')} (margin ${params.marginPct}%).${budgetSentence}`;
}

export const PdfProposalStudioModule: React.FC<PdfProposalStudioModuleProps> = ({
  plots,
  harvests,
  financeEntries,
  safetyChecklist,
  hydrationCountToday,
  lastRestBreakAt,
  sdgFeatures,
  partners,
  lowDataMode,
  onExported,
  onAskAssistant,
}) => {
  const buildInitialDraft = (): DraftState => {
    const fallback: DraftState = {
      groupName: 'Koperasi KOMPOS — Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera',
      proposalTitle: 'Pengembangan Pertanian Otomatisasi Sirkular & Petani Sehat Berbasis SDGs',
      recipientName: 'Tim CSR & Lembaga Mitra Pendanaan Pertanian Berkelanjutan',
      documentPurpose: 'Proposal Pendanaan / CSR',
      periodLabel: makeDefaultPeriod(),
      stage: 'Prototipe',
      commodity: 'Cabai Rawit Merah & Hortikultura Organik',
      region: 'Sleman, DI Yogyakarta',
      executiveSummary:
        'Koperasi KOMPOS mengintegrasikan sensor kelembapan tanah irigasi tetes, pengolahan limbah organik menjadi kompos mandiri, perlindungan keselamatan kerja (APD) petani, serta pemasaran satu pintu bagi hasil 88% untuk petani. Dokumen ini memuat laporan keuangan usaha tani, matriks dampak SDGs terukur, dan rincian rencana anggaran biaya (RAB) sebagai dasar kolaborasi pendanaan.',
      chairpersonName: 'Budi Santoso',
      treasurerName: 'Rina Kusuma',
      includeCoverPage: true,
      includeSdgMatrix: true,
      includeFinanceDetail: true,
      includeBudgetPlan: true,
      includeHealthK3: true,
      includeRoadmapFeatures: true,
      includePartners: true,
      budgetItems: DEFAULT_BUDGET,
    };
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<DraftState>;
      return {
        ...fallback,
        ...parsed,
        budgetItems: Array.isArray(parsed.budgetItems) ? parsed.budgetItems : DEFAULT_BUDGET,
      };
    } catch {
      return fallback;
    }
  };

  const [draft, setDraft] = useState<DraftState>(buildInitialDraft);
  const [editorTab, setEditorTab] = useState<'identity' | 'finance' | 'sections'>('identity');
  const [previewPage, setPreviewPage] = useState<'cover' | 'sdgs' | 'finance'>('cover');
  const [txTypeFilter, setTxTypeFilter] = useState<'Semua' | 'Pemasukan' | 'Pengeluaran'>('Semua');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // New RAB row form
  const [newRabTitle, setNewRabTitle] = useState('');
  const [newRabSdg, setNewRabSdg] = useState('SDG 2, 9');
  const [newRabQty, setNewRabQty] = useState('1');
  const [newRabUnit, setNewRabUnit] = useState('paket');
  const [newRabCost, setNewRabCost] = useState('');

  // Export history
  const [history, setHistory] = useState<PdfExportHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as PdfExportHistoryItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    const syncExternalDraft = () => {
      setDraft(buildInitialDraft());
    };
    window.addEventListener('kompos:proposal-draft-updated', syncExternalDraft);
    return () => window.removeEventListener('kompos:proposal-draft-updated', syncExternalDraft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredFinance = useMemo(() => {
    return financeEntries.filter((entry) => {
      if (txTypeFilter !== 'Semua' && entry.type !== txTypeFilter) return false;
      if (dateFrom && entry.date < dateFrom) return false;
      if (dateTo && entry.date > dateTo) return false;
      return true;
    });
  }, [financeEntries, txTypeFilter, dateFrom, dateTo]);

  const metrics = useMemo(() => {
    const totalIncome = filteredFinance
      .filter((e) => e.type === 'Pemasukan')
      .reduce((acc, e) => acc + e.amountIdr, 0);
    const totalExpense = filteredFinance
      .filter((e) => e.type === 'Pengeluaran')
      .reduce((acc, e) => acc + e.amountIdr, 0);
    const netProfit = totalIncome - totalExpense;
    const marginPct = totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : 0;
    const totalWaterSaved = plots.reduce((acc, p) => acc + p.waterSavedLiters, 0);
    const totalHarvestKg = harvests.reduce((acc, h) => acc + h.weightKg, 0);
    const avgCompostPct = plots.length
      ? Math.round(plots.reduce((acc, p) => acc + p.compostRatioPct, 0) / plots.length)
      : 0;
    const safetyCheckedCount = safetyChecklist.filter((s) => s.checked).length;
    const safetyPct = safetyChecklist.length
      ? Math.round((safetyCheckedCount / safetyChecklist.length) * 100)
      : 0;
    const totalBudget = draft.budgetItems.reduce(
      (acc, item) => acc + Math.max(0, item.quantity) * Math.max(0, item.unitCostIdr),
      0
    );
    return {
      totalIncome,
      totalExpense,
      netProfit,
      marginPct,
      totalWaterSaved,
      totalHarvestKg,
      avgCompostPct,
      safetyCheckedCount,
      safetyPct,
      totalBudget,
    };
  }, [filteredFinance, plots, harvests, safetyChecklist, draft.budgetItems]);

  const roadmapPhases = useMemo(
    () => buildSdgRoadmap(draft.stage, draft.commodity, draft.region),
    [draft.stage, draft.commodity, draft.region]
  );

  const updateDraft = <K extends keyof DraftState>(key: K, value: DraftState[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyPurposePreset = (purpose: ProposalDocumentPurpose) => {
    const isFunding =
      purpose === 'Proposal Pendanaan / CSR' || purpose === 'Proposal Hibah Inovasi Tani';
    setDraft((prev) => ({
      ...prev,
      documentPurpose: purpose,
      includeCoverPage: isFunding,
      includeBudgetPlan: isFunding,
      proposalTitle:
        purpose === 'Proposal Hibah Inovasi Tani'
          ? 'Inovasi IoT Irigasi Tetes Terjangkau & Ekosistem Kompos Sirkular KOMPOS'
          : purpose === 'Laporan Rapat Anggota Koperasi'
            ? 'Laporan Pertanggungjawaban Keuangan & Dampak SDGs Koperasi KOMPOS'
            : purpose === 'Laporan Keuangan & Dampak Bulanan'
              ? 'Ringkasan Arus Kas & Capaian Dampak SDGs Bulanan Kelompok Tani'
              : 'Pengembangan Pertanian Otomatisasi Sirkular & Petani Sehat Berbasis SDGs',
    }));
  };

  const handleAutoSummary = () => {
    updateDraft(
      'executiveSummary',
      makeAutoSummary({
        groupName: draft.groupName,
        commodity: draft.commodity,
        region: draft.region,
        plotCount: plots.length,
        harvestKg: metrics.totalHarvestKg,
        waterSavedL: metrics.totalWaterSaved,
        avgCompostPct: metrics.avgCompostPct,
        netProfitIdr: metrics.netProfit,
        marginPct: metrics.marginPct,
        safetyPct: metrics.safetyPct,
        budgetTotalIdr: metrics.totalBudget,
        includeBudget: draft.includeBudgetPlan,
      })
    );
  };

  const handleAddBudgetItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cost = Number(newRabCost);
    const qty = Math.max(1, Number(newRabQty) || 1);
    if (!newRabTitle.trim() || !cost || cost <= 0) return;
    const item: BudgetLineItem = {
      id: `rab-${Date.now()}`,
      title: newRabTitle.trim(),
      sdgTag: newRabSdg.trim() || 'SDG 2',
      quantity: qty,
      unit: newRabUnit.trim() || 'unit',
      unitCostIdr: Math.round(cost),
    };
    updateDraft('budgetItems', [...draft.budgetItems, item]);
    setNewRabTitle('');
    setNewRabQty('1');
    setNewRabCost('');
  };

  const handleRemoveBudgetItem = (id: string) => {
    updateDraft(
      'budgetItems',
      draft.budgetItems.filter((item) => item.id !== id)
    );
  };

  const handleResetDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setDraft(buildInitialDraft());
    setTxTypeFilter('Semua');
    setDateFrom('');
    setDateTo('');
  };

  const handleGeneratePdf = () => {
    const filename = exportSdgFinanceReportPdf({
      groupName: draft.groupName,
      proposalTitle: draft.proposalTitle,
      recipientName: draft.recipientName,
      executiveSummary: draft.executiveSummary,
      documentPurpose: draft.documentPurpose,
      periodLabel: draft.periodLabel,
      stage: draft.stage,
      commodity: draft.commodity,
      region: draft.region,
      chairpersonName: draft.chairpersonName,
      treasurerName: draft.treasurerName,
      includeCoverPage: draft.includeCoverPage,
      includeBudgetPlan: draft.includeBudgetPlan,
      budgetItems: draft.budgetItems,
      includeSdgMatrix: draft.includeSdgMatrix,
      includeFinanceDetail: draft.includeFinanceDetail,
      includeHealthK3: draft.includeHealthK3,
      includeRoadmapFeatures: draft.includeRoadmapFeatures,
      includePartners: draft.includePartners,
      plots,
      harvests,
      financeEntries: filteredFinance,
      safetyCheckedCount: metrics.safetyCheckedCount,
      safetyTotalCount: safetyChecklist.length,
      hydrationCountToday,
      lastRestBreakAt,
      safetyItems: safetyChecklist.map((s) => ({
        label: s.label,
        category: s.category,
        checked: s.checked,
      })),
      roadmapPhases,
      features: sdgFeatures,
      partners,
      lowDataMode,
    });

    const record: PdfExportHistoryItem = {
      id: `exp-${Date.now()}`,
      filename,
      title: draft.proposalTitle,
      purpose: draft.documentPurpose,
      periodLabel: draft.periodLabel,
      createdAt: new Date().toISOString(),
      netProfitIdr: metrics.netProfit,
      budgetTotalIdr: draft.includeBudgetPlan ? metrics.totalBudget : 0,
      transactionCount: filteredFinance.length,
    };
    setHistory((prev) => [record, ...prev].slice(0, 10));
    onExported?.(filename);
  };

  const maxFlowBar = Math.max(
    1,
    metrics.totalIncome,
    metrics.totalExpense,
    Math.abs(metrics.netProfit)
  );
  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const sectionItems: {
    key: keyof Pick<
      DraftState,
      | 'includeCoverPage'
      | 'includeSdgMatrix'
      | 'includeFinanceDetail'
      | 'includeBudgetPlan'
      | 'includeHealthK3'
      | 'includeRoadmapFeatures'
      | 'includePartners'
    >;
    label: string;
    detail: string;
  }[] = [
    {
      key: 'includeCoverPage',
      label: 'Halaman Sampul Formal (Cover Page A4)',
      detail: 'Judul proposal, pihak tujuan, 4 ikhtisar kuantitatif, dan penanggung jawab.',
    },
    {
      key: 'includeSdgMatrix',
      label: 'Matriks Ringkas Dampak SDGs (SDG 1–17)',
      detail: 'Tabel pemetaan peran platform KOMPOS dan metrik aktual lahan.',
    },
    {
      key: 'includeFinanceDetail',
      label: `Laporan Keuangan, Grafik Arus Kas & Buku Kas (${filteredFinance.length} trx)`,
      detail: 'Rekap kategori, alokasi cadangan 20% / darurat 10%, dan tabel rincian transaksi.',
    },
    {
      key: 'includeBudgetPlan',
      label: `Rencana Anggaran Biaya / RAB (${draft.budgetItems.length} pos)`,
      detail: `Total pengajuan dana Rp ${metrics.totalBudget.toLocaleString('id-ID')}.`,
    },
    {
      key: 'includeHealthK3',
      label: `Kesehatan & Keselamatan Kerja Petani (${metrics.safetyCheckedCount}/${safetyChecklist.length})`,
      detail: 'Status checklist APD pestisida, hidrasi harian, dan jeda istirahat.',
    },
    {
      key: 'includeRoadmapFeatures',
      label: `Roadmap Prioritas & Backlog Fitur (${sdgFeatures.length} fitur)`,
      detail: `Disesuaikan untuk tahap ${draft.stage} komoditas ${draft.commodity}.`,
    },
    {
      key: 'includePartners',
      label: `Jejaring Kemitraan Strategis (${partners.length} mitra)`,
      detail: 'Daftar penyuluh, keuangan mikro, KWT perempuan, akademisi, dan offtaker.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <FileText className="w-4 h-4" />
            <span>Studio Ekspor Dokumen A4</span>
            <span aria-hidden="true">·</span>
            <span>Siap Proposal Pendanaan, CSR & RAT</span>
            <span aria-hidden="true">·</span>
            <span>Draf Tersimpan Otomatis</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Ekspor Laporan Keuangan & Ringkasan Dampak SDGs (PDF)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
            Susun dokumen proposal resmi lengkap dengan halaman sampul, narasi eksekutif, grafik arus kas, rincian buku kas, RAB berbasis SDGs, matriks dampak, dan lembar pengesahan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onAskAssistant && (
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  `Tolong perbarui draf Proposal & RAB di Studio PDF untuk tujuan "${draft.documentPurpose}" komoditas ${draft.commodity} di ${draft.region} berdasarkan data keuangan, panen, K3, dan SDGs aktual KOMPOS.`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-emerald-700/40 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/70 text-xs font-medium text-emerald-800 dark:text-emerald-300 whitespace-nowrap cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>Susun dengan Asisten</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => exportFinanceCsv(filteredFinance)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor Buku Kas CSV</span>
          </button>

          <button
            type="button"
            onClick={handleGeneratePdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh PDF Profesional</span>
          </button>
        </div>
      </section>

      {/* Main 2-Column Workspace: Configurator + Live A4 Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Proposal Editor */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {[
                { id: 'identity' as const, label: 'Identitas & Narasi' },
                { id: 'finance' as const, label: 'Keuangan & RAB' },
                { id: 'sections' as const, label: 'Lampiran & Pengesahan' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    editorTab === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Draf</span>
            </button>
          </div>

          {editorTab === 'identity' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Template Tujuan Dokumen
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      'Proposal Pendanaan / CSR',
                      'Proposal Hibah Inovasi Tani',
                      'Laporan Rapat Anggota Koperasi',
                      'Laporan Keuangan & Dampak Bulanan',
                    ] as ProposalDocumentPurpose[]
                  ).map((purpose) => {
                    const active = draft.documentPurpose === purpose;
                    return (
                      <button
                        key={purpose}
                        type="button"
                        onClick={() => handleApplyPurposePreset(purpose)}
                        className={`px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {purpose}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Judul Dokumen / Proposal
                <input
                  type="text"
                  value={draft.proposalTitle}
                  onChange={(e) => updateDraft('proposalTitle', e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nama Koperasi / Kelompok Tani Pengaju
                <input
                  type="text"
                  value={draft.groupName}
                  onChange={(e) => updateDraft('groupName', e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ditujukan Kepada (Donor / CSR / Mitra)
                  <input
                    type="text"
                    value={draft.recipientName}
                    onChange={(e) => updateDraft('recipientName', e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Periode Laporan
                  <input
                    type="text"
                    value={draft.periodLabel}
                    onChange={(e) => updateDraft('periodLabel', e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tahap Program
                  <select
                    value={draft.stage}
                    onChange={(e) => updateDraft('stage', e.target.value as DevelopmentStage)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Ideasi">Ideasi</option>
                    <option value="Prototipe">Prototipe</option>
                    <option value="Uji Coba Lapangan">Uji Coba Lapangan</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Komoditas Utama
                  <input
                    type="text"
                    value={draft.commodity}
                    onChange={(e) => updateDraft('commodity', e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Wilayah Sasaran
                  <input
                    type="text"
                    value={draft.region}
                    onChange={(e) => updateDraft('region', e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="exec-summary-input"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Ringkasan Eksekutif Proposal
                  </label>
                  <button
                    type="button"
                    onClick={handleAutoSummary}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Isi Otomatis dari Data Aktual</span>
                  </button>
                </div>
                <textarea
                  id="exec-summary-input"
                  rows={4}
                  value={draft.executiveSummary}
                  onChange={(e) => updateDraft('executiveSummary', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm leading-relaxed"
                />
              </div>
            </div>
          )}

          {editorTab === 'finance' && (
            <div className="space-y-5">
              {/* Filter Buku Kas untuk PDF */}
              <div className="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Filter Data Buku Kas ({filteredFinance.length} dari {financeEntries.length} transaksi)
                  </h2>
                  <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    Laba: Rp {metrics.netProfit.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={txTypeFilter}
                    onChange={(e) =>
                      setTxTypeFilter(e.target.value as 'Semua' | 'Pemasukan' | 'Pengeluaran')
                    }
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="Semua">Semua Jenis Transaksi</option>
                    <option value="Pemasukan">Hanya Pemasukan</option>
                    <option value="Pengeluaran">Hanya Pengeluaran</option>
                  </select>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    aria-label="Dari tanggal"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                  />
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    aria-label="Sampai tanggal"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Editable RAB Proposal Pendanaan */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Rencana Anggaran Biaya (RAB) Pengajuan Dana
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Setiap pos anggaran dihubungkan ke target SDGs untuk memperkuat proposal pendanaan.
                    </p>
                  </div>
                  <span className="text-sm font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    Rp {metrics.totalBudget.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {draft.budgetItems.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                      Belum ada pos RAB. Tambahkan kebutuhan pendanaan di bawah ini.
                    </p>
                  ) : (
                    draft.budgetItems.map((item) => {
                      const sub = item.quantity * item.unitCostIdr;
                      return (
                        <div
                          key={item.id}
                          className="p-3 flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <p className="font-medium text-slate-900 dark:text-white">
                              {item.title}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 font-mono">
                              {item.sdgTag} · {item.quantity} {item.unit} × Rp{' '}
                              {item.unitCostIdr.toLocaleString('id-ID')}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                              Rp {sub.toLocaleString('id-ID')}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveBudgetItem(item.id)}
                              aria-label={`Hapus pos ${item.title}`}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleAddBudgetItem} className="space-y-2.5 pt-2">
                  <input
                    type="text"
                    placeholder="Nama pos anggaran baru (misal: Sensor EC/pH Digital)"
                    value={newRabTitle}
                    onChange={(e) => setNewRabTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      placeholder="SDG (misal: SDG 9)"
                      value={newRabSdg}
                      onChange={(e) => setNewRabSdg(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Jumlah"
                      value={newRabQty}
                      onChange={(e) => setNewRabQty(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Satuan"
                      value={newRabUnit}
                      onChange={(e) => setNewRabUnit(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <input
                      type="number"
                      min={1000}
                      step={5000}
                      placeholder="Harga satuan (Rp)"
                      value={newRabCost}
                      onChange={(e) => setNewRabCost(e.target.value)}
                      className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Pos RAB</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {editorTab === 'sections' && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Susunan Bagian & Lampiran PDF
                </h2>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {sectionItems.map((sec) => {
                    const checked = draft[sec.key];
                    return (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => updateDraft(sec.key, !checked)}
                        className="w-full flex items-start gap-3 p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                      >
                        <span className="mt-0.5 text-emerald-700 dark:text-emerald-400 shrink-0">
                          {checked ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </span>
                        <span className="text-xs">
                          <span className="block font-medium text-slate-900 dark:text-white">
                            {sec.label}
                          </span>
                          <span className="block text-slate-500 dark:text-slate-400 mt-0.5">
                            {sec.detail}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nama Ketua Koperasi / Kelompok Tani
                  <input
                    type="text"
                    value={draft.chairpersonName}
                    onChange={(e) => updateDraft('chairpersonName', e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nama Bendahara / Penyusun Laporan
                  <input
                    type="text"
                    value={draft.treasurerName}
                    onChange={(e) => updateDraft('treasurerName', e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>
              </div>
            </div>
          )}
        </section>

        {/* Right: Live A4 Paper Document Preview */}
        <section className="lg:col-span-6 space-y-3 lg:sticky lg:top-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Pratinjau Langsung Dokumen A4
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
              {draft.includeCoverPage && (
                <button
                  type="button"
                  onClick={() => setPreviewPage('cover')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    previewPage === 'cover'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Sampul
                </button>
              )}
              <button
                type="button"
                onClick={() => setPreviewPage('sdgs')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  previewPage === 'sdgs' || (!draft.includeCoverPage && previewPage === 'cover')
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Ringkasan & SDGs
              </button>
              <button
                type="button"
                onClick={() => setPreviewPage('finance')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  previewPage === 'finance'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Keuangan & RAB
              </button>
            </div>
          </div>

          {/* Paper Sheet (explicit white document surface to mirror printed PDF) */}
          <div className="bg-white text-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden min-h-[560px] flex flex-col justify-between">
            {draft.includeCoverPage && previewPage === 'cover' ? (
              <>
                <div>
                  <div className="bg-[#0f5132] text-white p-7 space-y-4 border-b-4 border-emerald-600">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold tracking-wider text-emerald-200">
                        KOMPOS · SEHAT SEJAHTERA
                      </p>
                      <div className="w-14 h-0.5 bg-emerald-300/70" />
                    </div>
                    <div className="pt-2 space-y-2">
                      <p className="text-[11px] text-emerald-100">
                        {draft.documentPurpose} · {draft.periodLabel}
                      </p>
                      <h2 className="text-xl sm:text-2xl font-bold font-display leading-snug text-white">
                        {draft.proposalTitle || 'Judul Proposal Pendanaan'}
                      </h2>
                      <p className="text-xs text-emerald-100 pt-1">{draft.groupName}</p>
                    </div>
                  </div>

                  <div className="p-7 space-y-5">
                    {draft.recipientName.trim() && (
                      <div className="pb-4 border-b border-slate-200">
                        <p className="text-[10px] font-medium text-slate-500">
                          Disiapkan dan diajukan kepada
                        </p>
                        <p className="text-sm font-semibold text-slate-900 mt-1">
                          {draft.recipientName}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                        <p className="text-[10px] text-slate-500">
                          {draft.includeBudgetPlan && metrics.totalBudget > 0
                            ? 'Total Dana Diajukan (RAB)'
                            : 'Laba Bersih Tercatat'}
                        </p>
                        <p className="text-sm font-bold font-mono tabular-nums text-emerald-700 mt-1">
                          Rp{' '}
                          {(draft.includeBudgetPlan && metrics.totalBudget > 0
                            ? metrics.totalBudget
                            : metrics.netProfit
                          ).toLocaleString('id-ID')}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {draft.includeBudgetPlan
                            ? `${draft.budgetItems.length} pos anggaran SDGs`
                            : `Margin ${metrics.marginPct}%`}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                        <p className="text-[10px] text-slate-500">Laba Bersih & Margin Tani</p>
                        <p className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                          Rp {metrics.netProfit.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Margin bersih {metrics.marginPct}%
                        </p>
                      </div>
                      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                        <p className="text-[10px] text-slate-500">Panen & Penghematan Air</p>
                        <p className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                          {metrics.totalHarvestKg.toFixed(1)} kg ·{' '}
                          {metrics.totalWaterSaved.toLocaleString('id-ID')} L
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Media kompos {metrics.avgCompostPct}%
                        </p>
                      </div>
                      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                        <p className="text-[10px] text-slate-500">Kepatuhan APD & Mitra</p>
                        <p className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                          {metrics.safetyPct}% APD · {partners.length} Mitra
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          SDG 1–17 terpetakan
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-7 py-4 border-t border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {draft.region} · {todayFormatted}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Tahap {draft.stage} · {draft.commodity}
                    </p>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {draft.chairpersonName} & {draft.treasurerName}
                  </p>
                </div>
              </>
            ) : previewPage === 'finance' ? (
              <>
                <div>
                  <div className="bg-emerald-700 text-white px-6 py-4">
                    <p className="text-[10px] text-emerald-100">
                      {draft.documentPurpose} · {draft.periodLabel}
                    </p>
                    <p className="text-sm font-bold mt-0.5">
                      Ringkasan Keuangan, Arus Kas & RAB Proposal
                    </p>
                  </div>

                  <div className="p-6 space-y-5 text-xs">
                    {draft.includeFinanceDetail && (
                      <div className="space-y-3">
                        <p className="font-semibold text-slate-900 border-b border-slate-200 pb-1">
                          Grafik Perbandingan Arus Kas (SDG 1 & 8)
                        </p>
                        <div className="space-y-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
                          {[
                            {
                              label: 'Pemasukan',
                              value: metrics.totalIncome,
                              color: 'bg-emerald-700',
                            },
                            {
                              label: 'Pengeluaran',
                              value: metrics.totalExpense,
                              color: 'bg-slate-500',
                            },
                            {
                              label: 'Laba Bersih',
                              value: Math.max(0, metrics.netProfit),
                              displayValue: metrics.netProfit,
                              color: 'bg-teal-700',
                            },
                          ].map((row) => (
                            <div key={row.label} className="grid grid-cols-12 items-center gap-2">
                              <span className="col-span-3 text-[11px] text-slate-600">
                                {row.label}
                              </span>
                              <div className="col-span-6 h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${row.color}`}
                                  style={{
                                    width: `${Math.max(4, Math.round((row.value / maxFlowBar) * 100))}%`,
                                  }}
                                />
                              </div>
                              <span className="col-span-3 text-right font-mono text-[10px] font-semibold tabular-nums text-slate-900">
                                Rp {(row.displayValue ?? row.value).toLocaleString('id-ID')}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-[10px]">
                          <div className="p-2.5 rounded border border-slate-200">
                            <span className="text-slate-500">Keluarga (70%)</span>
                            <p className="font-mono font-semibold text-slate-900 mt-0.5">
                              Rp {Math.round(Math.max(0, metrics.netProfit) * 0.7).toLocaleString('id-ID')}
                            </p>
                          </div>
                          <div className="p-2.5 rounded border border-slate-200">
                            <span className="text-slate-500">Modal Tani (20%)</span>
                            <p className="font-mono font-semibold text-slate-900 mt-0.5">
                              Rp {Math.round(Math.max(0, metrics.netProfit) * 0.2).toLocaleString('id-ID')}
                            </p>
                          </div>
                          <div className="p-2.5 rounded border border-slate-200">
                            <span className="text-slate-500">Dana Darurat (10%)</span>
                            <p className="font-mono font-semibold text-slate-900 mt-0.5">
                              Rp {Math.round(Math.max(0, metrics.netProfit) * 0.1).toLocaleString('id-ID')}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {draft.includeBudgetPlan && (
                      <div className="space-y-2">
                        <p className="font-semibold text-slate-900 border-b border-slate-200 pb-1">
                          Rencana Anggaran Biaya (RAB)
                        </p>
                        <table className="w-full text-[11px] border-collapse">
                          <thead>
                            <tr className="bg-slate-100 text-slate-600 text-left">
                              <th className="py-1.5 px-2 font-medium">Pos Anggaran</th>
                              <th className="py-1.5 px-2 font-medium">SDGs</th>
                              <th className="py-1.5 px-2 font-medium text-right">Subtotal</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {draft.budgetItems.slice(0, 5).map((item) => (
                              <tr key={item.id}>
                                <td className="py-1.5 px-2 text-slate-800">{item.title}</td>
                                <td className="py-1.5 px-2 font-mono text-[10px] text-slate-500">
                                  {item.sdgTag}
                                </td>
                                <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-900">
                                  Rp {(item.quantity * item.unitCostIdr).toLocaleString('id-ID')}
                                </td>
                              </tr>
                            ))}
                            <tr className="bg-emerald-50 font-semibold">
                              <td colSpan={2} className="py-1.5 px-2 text-emerald-900">
                                Total Pengajuan Dana
                              </td>
                              <td className="py-1.5 px-2 text-right font-mono tabular-nums text-emerald-800">
                                Rp {metrics.totalBudget.toLocaleString('id-ID')}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Mini Signature Block Preview */}
                    <div className="grid grid-cols-2 gap-4 pt-4 text-center text-[10px] text-slate-600">
                      <div>
                        <p>Mengetahui, Ketua Koperasi</p>
                        <div className="h-8 border-b border-slate-300 mx-6" />
                        <p className="mt-1 font-medium text-slate-900">
                          {draft.chairpersonName || '—'}
                        </p>
                      </div>
                      <div>
                        <p>Disusun oleh, Bendahara</p>
                        <div className="h-8 border-b border-slate-300 mx-6" />
                        <p className="mt-1 font-medium text-slate-900">
                          {draft.treasurerName || '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-2.5 border-t border-slate-200 text-[10px] text-slate-500 flex justify-between">
                  <span className="truncate max-w-[75%]">{draft.groupName}</span>
                  <span>Pratinjau Keuangan</span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="bg-emerald-700 text-white px-6 py-4">
                    <p className="text-[10px] text-emerald-100">
                      {draft.documentPurpose} · {draft.periodLabel}
                    </p>
                    <p className="text-sm font-bold mt-0.5 line-clamp-1">{draft.proposalTitle}</p>
                    <p className="text-[10px] text-emerald-100 mt-0.5">
                      {draft.stage} · {draft.commodity} · {draft.region}
                    </p>
                  </div>

                  <div className="p-6 space-y-4 text-xs">
                    {draft.executiveSummary.trim() && (
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-900 border-b border-slate-200 pb-1">
                          1. Ringkasan Eksekutif
                        </p>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {draft.executiveSummary}
                        </p>
                      </div>
                    )}

                    {draft.includeSdgMatrix && (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-slate-900 border-b border-slate-200 pb-1">
                          2. Matriks Dampak SDGs Terukur
                        </p>
                        <table className="w-full text-[10.5px] border-collapse">
                          <thead>
                            <tr className="bg-slate-100 text-slate-600 text-left">
                              <th className="py-1.5 px-2 font-medium">Fokus SDGs</th>
                              <th className="py-1.5 px-2 font-medium">Indikator Aktual</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            <tr>
                              <td className="py-1.5 px-2 font-medium text-slate-900">SDG 1 & 8</td>
                              <td className="py-1.5 px-2 font-mono text-slate-700">
                                Laba Rp {metrics.netProfit.toLocaleString('id-ID')} ({metrics.marginPct}%)
                              </td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium text-slate-900">SDG 2 & 9</td>
                              <td className="py-1.5 px-2 font-mono text-slate-700">
                                {plots.length} lahan IoT · {metrics.totalHarvestKg.toFixed(1)} kg panen
                              </td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium text-slate-900">SDG 3 (K3)</td>
                              <td className="py-1.5 px-2 font-mono text-slate-700">
                                APD {metrics.safetyCheckedCount}/{safetyChecklist.length} ({metrics.safetyPct}%) · {hydrationCountToday}/8 gelas
                              </td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium text-slate-900">
                                SDG 6, 12, 13, 15
                              </td>
                              <td className="py-1.5 px-2 font-mono text-slate-700">
                                Kompos {metrics.avgCompostPct}% · Hemat {metrics.totalWaterSaved.toLocaleString('id-ID')} L
                              </td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium text-slate-900">
                                SDG 5, 10 & 17
                              </td>
                              <td className="py-1.5 px-2 font-mono text-slate-700">
                                {partners.length} mitra · 4 bahasa + suara
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}

                    {draft.includeRoadmapFeatures && (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-slate-900 border-b border-slate-200 pb-1">
                          3. Ringkasan Roadmap ({draft.stage})
                        </p>
                        <div className="space-y-1.5 text-[10.5px]">
                          {roadmapPhases.map((rp) => (
                            <div key={rp.phase} className="text-slate-600">
                              <span className="font-semibold text-slate-900">{rp.phase}</span>{' '}
                              <span className="font-mono text-emerald-700">[{rp.sdgs}]</span> —{' '}
                              {rp.focus}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-2.5 border-t border-slate-200 text-[10px] text-slate-500 flex justify-between">
                  <span className="truncate max-w-[75%]">{draft.groupName}</span>
                  <span>Pratinjau SDGs</span>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      {/* Export History Log */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Riwayat Ekspor PDF ({history.length})
            </h2>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
            >
              Bersihkan Riwayat
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Belum ada dokumen PDF yang diunduh pada perangkat ini. Klik &ldquo;Unduh PDF Profesional&rdquo; untuk menyimpan berkas pertama Anda.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Waktu</th>
                  <th className="py-2 px-3 font-medium">Dokumen & Tujuan</th>
                  <th className="py-2 px-3 font-medium text-right">Laba Bersih</th>
                  <th className="py-2 pl-3 font-medium text-right">Total RAB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-slate-900 dark:text-white">{item.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {item.purpose} · {item.periodLabel} · {item.transactionCount} transaksi
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      Rp {item.netProfitIdr.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                      {item.budgetTotalIdr > 0
                        ? `Rp ${item.budgetTotalIdr.toLocaleString('id-ID')}`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
