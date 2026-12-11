import React, { useEffect, useState } from 'react';
import { CheckSquare, Download, FileText, Square, X } from 'lucide-react';
import type {
  CommunityPartner,
  DevelopmentStage,
  FarmFinanceEntry,
  FarmPlot,
  HarvestRecord,
  SafetyCheckItem,
  SdgFeatureItem,
} from '../types/kompos';
import { exportSdgFinanceReportPdf, type SdgFinancePdfOptions } from '../utils/exportReports';

interface SdgFinancePdfModalProps {
  isOpen: boolean;
  defaultPurpose?: SdgFinancePdfOptions['documentPurpose'];
  stage: DevelopmentStage;
  commodity: string;
  region: string;
  plots: FarmPlot[];
  harvests: HarvestRecord[];
  financeEntries: FarmFinanceEntry[];
  safetyChecklist: SafetyCheckItem[];
  hydrationCountToday: number;
  lastRestBreakAt: string | null;
  roadmapPhases: { phase: string; focus: string; deliverables: string; sdgs: string }[];
  features: SdgFeatureItem[];
  partners: CommunityPartner[];
  lowDataMode: boolean;
  onClose: () => void;
  onExported?: (filename: string) => void;
}

export const SdgFinancePdfModal: React.FC<SdgFinancePdfModalProps> = ({
  isOpen,
  defaultPurpose = 'Proposal Pendanaan / CSR',
  stage,
  commodity,
  region,
  plots,
  harvests,
  financeEntries,
  safetyChecklist,
  hydrationCountToday,
  lastRestBreakAt,
  roadmapPhases,
  features,
  partners,
  lowDataMode,
  onClose,
  onExported,
}) => {
  const defaultPeriod = new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });

  const [groupName, setGroupName] = useState(
    'Koperasi KOMPOS — Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera'
  );
  const [documentPurpose, setDocumentPurpose] =
    useState<SdgFinancePdfOptions['documentPurpose']>(defaultPurpose);
  const [periodLabel, setPeriodLabel] = useState(defaultPeriod);
  const [chairpersonName, setChairpersonName] = useState('Budi Santoso');
  const [treasurerName, setTreasurerName] = useState('Rina Kusuma');

  const [includeSdgMatrix, setIncludeSdgMatrix] = useState(true);
  const [includeFinanceDetail, setIncludeFinanceDetail] = useState(true);
  const [includeHealthK3, setIncludeHealthK3] = useState(true);
  const [includeRoadmapFeatures, setIncludeRoadmapFeatures] = useState(true);
  const [includePartners, setIncludePartners] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setDocumentPurpose(defaultPurpose);
    }
  }, [isOpen, defaultPurpose]);

  if (!isOpen) return null;

  const totalIncome = financeEntries
    .filter((e) => e.type === 'Pemasukan')
    .reduce((acc, e) => acc + e.amountIdr, 0);
  const totalExpense = financeEntries
    .filter((e) => e.type === 'Pengeluaran')
    .reduce((acc, e) => acc + e.amountIdr, 0);
  const netProfit = totalIncome - totalExpense;
  const safetyCheckedCount = safetyChecklist.filter((s) => s.checked).length;

  const sectionToggles = [
    {
      id: 'sdg',
      label: 'Matriks Ringkas & Indikator Dampak SDGs (SDG 1–17)',
      checked: includeSdgMatrix,
      toggle: () => setIncludeSdgMatrix((v) => !v),
    },
    {
      id: 'fin',
      label: `Ringkasan Keuangan, Alokasi 70/20/10 & Buku Kas (${financeEntries.length} transaksi)`,
      checked: includeFinanceDetail,
      toggle: () => setIncludeFinanceDetail((v) => !v),
    },
    {
      id: 'k3',
      label: `Ringkasan Kesehatan & Checklist APD Petani (${safetyCheckedCount}/${safetyChecklist.length})`,
      checked: includeHealthK3,
      toggle: () => setIncludeHealthK3((v) => !v),
    },
    {
      id: 'road',
      label: `Roadmap Prioritas (${stage}) & Backlog Fitur (${features.length})`,
      checked: includeRoadmapFeatures,
      toggle: () => setIncludeRoadmapFeatures((v) => !v),
    },
    {
      id: 'prt',
      label: `Daftar Jejaring Kemitraan Strategis (${partners.length} mitra)`,
      checked: includePartners,
      toggle: () => setIncludePartners((v) => !v),
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const filename = exportSdgFinanceReportPdf({
      groupName: groupName.trim() || 'Koperasi KOMPOS Sehat Sejahtera',
      documentPurpose,
      periodLabel: periodLabel.trim() || defaultPeriod,
      stage,
      commodity,
      region,
      chairpersonName,
      treasurerName,
      includeSdgMatrix,
      includeFinanceDetail,
      includeHealthK3,
      includeRoadmapFeatures,
      includePartners,
      plots,
      harvests,
      financeEntries,
      safetyCheckedCount,
      safetyTotalCount: safetyChecklist.length,
      hydrationCountToday,
      lastRestBreakAt,
      safetyItems: safetyChecklist.map((s) => ({
        label: s.label,
        category: s.category,
        checked: s.checked,
      })),
      roadmapPhases,
      features,
      partners,
      lowDataMode,
    });
    onExported?.(filename);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sdg-pdf-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <FileText className="w-4 h-4" />
              <span>Siap Cetak A4 · Lampiran Resmi</span>
            </div>
            <h2
              id="sdg-pdf-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5"
            >
              Ekspor Ringkasan Dampak SDGs & Keuangan PDF
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog ekspor PDF"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Quick live figure preview */}
          <div className="grid grid-cols-3 gap-2.5 text-xs bg-slate-50 dark:bg-slate-800/60 rounded-lg p-3">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Pemasukan</span>
              <p className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                Rp {totalIncome.toLocaleString('id-ID')}
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Pengeluaran</span>
              <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                Rp {totalExpense.toLocaleString('id-ID')}
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Laba Bersih</span>
              <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                Rp {netProfit.toLocaleString('id-ID')}
              </p>
            </div>
          </div>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Nama Koperasi / Kelompok Tani
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Tujuan Dokumen
              <select
                value={documentPurpose}
                onChange={(e) =>
                  setDocumentPurpose(e.target.value as SdgFinancePdfOptions['documentPurpose'])
                }
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Proposal Pendanaan / CSR">Proposal Pendanaan / CSR</option>
                <option value="Laporan Rapat Anggota Koperasi">Laporan Rapat Anggota Koperasi</option>
                <option value="Laporan Keuangan & Dampak Bulanan">Laporan Keuangan & Dampak Bulanan</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Periode Laporan
              <input
                type="text"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                placeholder="Misal: Desember 2026 / Triwulan IV"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nama Ketua (Kolom Pengesahan)
              <input
                type="text"
                value={chairpersonName}
                onChange={(e) => setChairpersonName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nama Bendahara / Penyusun
              <input
                type="text"
                value={treasurerName}
                onChange={(e) => setTreasurerName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Bagian yang Disertakan dalam PDF
            </span>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {sectionToggles.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.toggle}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  <span className="text-emerald-700 dark:text-emerald-400 shrink-0">
                    {item.checked ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Laporan PDF</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
