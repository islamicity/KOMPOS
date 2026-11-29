import React, { useState } from 'react';
import { Upload, X } from 'lucide-react';
import type { FarmPlot, HarvestRecord } from '../types/kompos';

interface QuickHarvestModalProps {
  isOpen: boolean;
  plots: FarmPlot[];
  onClose: () => void;
  onSave: (harvest: HarvestRecord) => void;
}

export const QuickHarvestModal: React.FC<QuickHarvestModalProps> = ({
  isOpen,
  plots,
  onClose,
  onSave,
}) => {
  const [plotId, setPlotId] = useState(plots[0]?.id || 'plot-01');
  const [commodity, setCommodity] = useState('Cabai Rawit Merah Organik');
  const [weightKg, setWeightKg] = useState('32');
  const [grade, setGrade] = useState<HarvestRecord['grade']>('Grade A');
  const [pricePerKg, setPricePerKg] = useState('45000');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('/src/assets/images/kompos_harvest_chili_1795952209355.jpg');

  if (!isOpen) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setPhotoUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const plot = plots.find((p) => p.id === plotId);
    const weight = Math.max(0.5, Number(weightKg) || 10);
    const price = Math.max(1000, Number(pricePerKg) || 25000);
    onSave({
      id: `harv-${Date.now()}`,
      plotId,
      plotName: plot?.name || 'Kebun KOMPOS',
      commodity: commodity.trim() || 'Hasil Panen Koperasi',
      weightKg: weight,
      grade,
      date: new Date().toISOString().slice(0, 10),
      revenueIdr: Math.round(weight * price),
      photoUrl,
      aiNotes: notes.trim() || 'Catatan panen lapangan koperasi KOMPOS.',
      farmerName: plot?.owner || 'Anggota Koperasi',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="harvest-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 id="harvest-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
            Catat Laporan Panen & Foto
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Pilih Lahan / Kebun
            <select
              value={plotId}
              onChange={(e) => setPlotId(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {plots.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.owner})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Nama Komoditas
            <input
              type="text"
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Bobot (kg)
              <input
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Mutu Panen
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as HarvestRecord['grade'])}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Grade A">Grade A</option>
                <option value="Grade B">Grade B</option>
                <option value="Grade C">Grade C</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Harga/kg (Rp)
              <input
                type="number"
                value={pricePerKg}
                onChange={(e) => setPricePerKg(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Catatan Kualitas / Lapangan
            <input
              type="text"
              placeholder="Misal: Kematangan seragam, panen pagi bebas residu"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </label>

          <label className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Unggah Foto Hasil Panen</span>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
            >
              Simpan Laporan Panen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
