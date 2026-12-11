import React, { useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, FileText } from 'lucide-react';
import type { FarmPlot, HarvestRecord, MarketplaceOrder } from '../types/kompos';
import { exportProductivityCsv, exportProductivityPdf } from '../utils/exportReports';

interface AnalyticsModuleProps {
  plots: FarmPlot[];
  harvests: HarvestRecord[];
  orders: MarketplaceOrder[];
  onExportSdgFinancePdf?: () => void;
}

const MONTHLY_PRODUCTIVITY = [
  { month: 'Jun', yieldKg: 210, healthPct: 84, waterSavedPct: 31 },
  { month: 'Jul', yieldKg: 245, healthPct: 86, waterSavedPct: 34 },
  { month: 'Agu', yieldKg: 290, healthPct: 88, waterSavedPct: 38 },
  { month: 'Sep', yieldKg: 340, healthPct: 90, waterSavedPct: 41 },
  { month: 'Okt', yieldKg: 410, healthPct: 92, waterSavedPct: 43 },
  { month: 'Nov', yieldKg: 456, healthPct: 94, waterSavedPct: 46 },
];

export const AnalyticsModule: React.FC<AnalyticsModuleProps> = ({
  plots,
  harvests,
  orders,
  onExportSdgFinancePdf,
}) => {
  const [reportPeriod, setReportPeriod] = useState<'Harian' | 'Mingguan' | 'Bulanan'>('Mingguan');
  const maxYield = Math.max(...MONTHLY_PRODUCTIVITY.map((m) => m.yieldKg));

  const totalRevenue = harvests.reduce((acc, h) => acc + h.revenueIdr, 0);
  const totalWeight = harvests.reduce((acc, h) => acc + h.weightKg, 0);
  const avgHealth = plots.length
    ? Math.round(
        plots.reduce((acc, p) => {
          const latest = p.growthLogs[p.growthLogs.length - 1];
          return acc + (latest?.healthIndex ?? 88);
        }, 0) / plots.length
      )
    : 90;

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <BarChart3 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Dasbor Analitik & Pelaporan Koperasi</span>
          </div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
            Tren Produktivitas Pertanian & Kesehatan Tanaman Bulanan
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['Harian', 'Mingguan', 'Bulanan'] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setReportPeriod(period)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  reportPeriod === period
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {period}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => exportProductivityPdf(reportPeriod, plots, harvests, orders)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Ekspor PDF ({reportPeriod})</span>
          </button>

          {onExportSdgFinancePdf && (
            <button
              type="button"
              onClick={onExportSdgFinancePdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-emerald-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>PDF SDGs & Keuangan</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => exportProductivityCsv(plots, harvests, orders)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </section>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Hasil Panen Tercatat</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {totalWeight.toFixed(1)} kg
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
            +18.4% dibanding siklus tanam sebelumnya
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Nilai Ekonomi Panen Koperasi</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            Rp {totalRevenue.toLocaleString('id-ID')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Terdistribusi langsung ke anggota
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Indeks Kesehatan Tanaman Rata-Rata</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            {avgHealth}%
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Dipantau via sensor IoT & pemindai AI
          </p>
        </div>
      </section>

      {/* Interactive Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Produktivitas Panen Bulanan (kg)
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">Jun–Nov 2026</span>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-52 pt-6 border-b border-slate-200 dark:border-slate-800 pb-2">
            {MONTHLY_PRODUCTIVITY.map((m) => {
              const heightPct = Math.round((m.yieldKg / maxYield) * 100);
              return (
                <div key={m.month} className="flex flex-col items-center justify-end h-full gap-2">
                  <span className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {m.yieldKg}
                  </span>
                  <div className="w-full max-w-[44px] bg-slate-100 dark:bg-slate-800 rounded-t-md h-36 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-emerald-700 dark:bg-emerald-600 rounded-t-md transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {m.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Tren Kesehatan Kebun & Penghematan Air
          </h3>
          <div className="space-y-3.5">
            {MONTHLY_PRODUCTIVITY.map((m) => (
              <div key={m.month} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{m.month} 2026</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Sehat {m.healthPct}% · Hemat Air {m.waterSavedPct}%
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 dark:bg-emerald-500"
                    style={{ width: `${m.healthPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Harvest Progress Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Buku Besar Pelaporan Progres Panen
          </h3>
          <button
            type="button"
            onClick={() => exportProductivityCsv(plots, harvests, orders)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Tanggal</th>
                <th className="py-2.5 px-4 font-medium">Komoditas & Lahan</th>
                <th className="py-2.5 px-4 font-medium">Petani</th>
                <th className="py-2.5 px-4 font-medium">Mutu</th>
                <th className="py-2.5 px-4 font-medium text-right">Bobot</th>
                <th className="py-2.5 pl-4 font-medium text-right">Nilai Panen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {harvests.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {h.date}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900 dark:text-white">{h.commodity}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{h.plotName}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                    {h.farmerName}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {h.grade}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                    {h.weightKg.toFixed(1)} kg
                  </td>
                  <td className="py-3 pl-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                    Rp {h.revenueIdr.toLocaleString('id-ID')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
