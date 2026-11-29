import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Calculator,
  CalendarDays,
  CheckSquare,
  Plus,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CareTask, FarmPlot, LanguageCode, WeatherForecast } from '../types/kompos';
import { speakText, stopSpeaking } from '../utils/voiceGuide';

interface CalendarCalculatorModuleProps {
  plots: FarmPlot[];
  tasks: CareTask[];
  weather: WeatherForecast | null;
  language: LanguageCode;
  onAddTask: (task: CareTask) => void;
  onToggleTask: (taskId: string, completed: boolean) => void;
  onSendReminderPush: (task: CareTask) => void;
}

const CROP_PRESETS: Record<
  string,
  { compostKgPerSqm: number; npkGramPerSqm: number; pocMlPerLiter: number; waterLitersPerSqm: number }
> = {
  'Cabai Rawit Merah': { compostKgPerSqm: 1.8, npkGramPerSqm: 22, pocMlPerLiter: 15, waterLitersPerSqm: 2.5 },
  'Tomat Organik': { compostKgPerSqm: 2.0, npkGramPerSqm: 24, pocMlPerLiter: 18, waterLitersPerSqm: 2.8 },
  'Pakcoy & Sayuran Daun': { compostKgPerSqm: 1.4, npkGramPerSqm: 12, pocMlPerLiter: 10, waterLitersPerSqm: 2.0 },
  'Bawang Merah': { compostKgPerSqm: 1.6, npkGramPerSqm: 18, pocMlPerLiter: 12, waterLitersPerSqm: 2.2 },
};

const PHASE_MULTIPLIER: Record<string, number> = {
  Persemaian: 0.45,
  Vegetatif: 1.0,
  Generatif: 1.25,
  Pemulihan: 0.75,
};

export const CalendarCalculatorModule: React.FC<CalendarCalculatorModuleProps> = ({
  plots,
  tasks,
  weather,
  language,
  onAddTask,
  onToggleTask,
  onSendReminderPush,
}) => {
  // Calendar state
  const [selectedPlotId, setSelectedPlotId] = useState(plots[0]?.id || 'plot-01');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskType, setTaskType] = useState<CareTask['type']>('Penyiraman');
  const [taskDate, setTaskDate] = useState(new Date().toISOString().slice(0, 10));
  const [taskTime, setTaskTime] = useState('07:00');
  const [dosageNote, setDosageNote] = useState('');

  // Calculator state
  const [calcCrop, setCalcCrop] = useState('Cabai Rawit Merah');
  const [calcPhase, setCalcPhase] = useState('Vegetatif');
  const [areaSqm, setAreaSqm] = useState('200');
  const [organicTargetPct, setOrganicTargetPct] = useState('80');
  const [isSpeaking, setIsSpeaking] = useState(false);

  const calcResult = useMemo(() => {
    const preset = CROP_PRESETS[calcCrop] || CROP_PRESETS['Cabai Rawit Merah'];
    const phaseFactor = PHASE_MULTIPLIER[calcPhase] || 1.0;
    const area = Math.max(1, Number(areaSqm) || 1);
    const orgRatio = Math.min(100, Math.max(20, Number(organicTargetPct) || 80)) / 100;

    const compostTotalKg = Number((area * preset.compostKgPerSqm * phaseFactor * orgRatio).toFixed(1));
    const npkCompanionKg = Number(
      ((area * preset.npkGramPerSqm * phaseFactor * (1 - orgRatio * 0.65)) / 1000).toFixed(2)
    );
    const pocWaterLiters = Math.round(area * preset.waterLitersPerSqm);
    const pocConcentrateMl = Math.round(pocWaterLiters * preset.pocMlPerLiter * phaseFactor);

    return {
      compostTotalKg,
      npkCompanionKg,
      pocWaterLiters,
      pocConcentrateMl,
      dilutionNote: `${preset.pocMlPerLiter} mL POC / 1 L air irigasi`,
    };
  }, [calcCrop, calcPhase, areaSqm, organicTargetPct]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const plot = plots.find((p) => p.id === selectedPlotId);
    onAddTask({
      id: `task-${Date.now()}`,
      plotId: selectedPlotId,
      plotName: plot?.name || 'Kebun KOMPOS',
      title: taskTitle.trim(),
      type: taskType,
      date: taskDate,
      time: taskTime,
      dosageNote: dosageNote.trim() || `${calcResult.dilutionNote}`,
      weatherAdjusted: Boolean(weather && weather.rainProbabilityPct >= 50),
      completed: false,
    });
    setTaskTitle('');
    setDosageNote('');
  };

  const handleReadDosage = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const text = `Hasil perhitungan pupuk untuk ${calcCrop} seluas ${areaSqm} meter persegi pada fase ${calcPhase}: Kompos organik matang ${calcResult.compostTotalKg} kilogram, larutan pupuk organik cair ${calcResult.pocConcentrateMl} mililiter dilarutkan dalam ${calcResult.pocWaterLiters} liter air, dan pupuk NPK pendamping ${calcResult.npkCompanionKg} kilogram.`;
    const ok = speakText(text, language, () => setIsSpeaking(false));
    if (ok) setIsSpeaking(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Integrated Watering & Fertilization Calendar */}
      <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <CalendarDays className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Penjadwalan Otomatis & Pengingat Cuaca</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Kalender Penyiraman & Pemupukan Presisi
            </h2>
          </div>
          {weather && (
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Peluang Hujan: {weather.rainProbabilityPct}% · {weather.conditionLabel}
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id, !task.completed)}
                  aria-label={`Tandai ${task.title}`}
                  className="mt-0.5 text-emerald-700 dark:text-emerald-400 cursor-pointer"
                >
                  {task.completed ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                </button>
                <div>
                  <p
                    className={`text-sm font-medium ${
                      task.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span className="font-mono">{task.date} {task.time}</span> · {task.type} · {task.plotName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {task.dosageNote}
                    {task.weatherAdjusted ? ' · Disesuaikan cuaca lokal' : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSendReminderPush(task)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer w-fit"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Kirim Pengingat</span>
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddTask} className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Jadwalkan Tugas Penyiraman / Pemupukan Baru
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={selectedPlotId}
              onChange={(e) => setSelectedPlotId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {plots.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as CareTask['type'])}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="Penyiraman">Penyiraman Otomatis</option>
              <option value="Pemupukan">Pemupukan Presisi</option>
              <option value="Kompos">Pengolahan Kompos</option>
              <option value="Inspeksi">Inspeksi Hama</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Nama jadwal (misal: Fertigasi KNO3)"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="sm:col-span-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="date"
              value={taskDate}
              onChange={(e) => setTaskDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
            <input
              type="time"
              value={taskTime}
              onChange={(e) => setTaskTime(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Catatan dosis (opsional, otomatis isi dari kalkulator jika kosong)"
              value={dosageNote}
              onChange={(e) => setDosageNote(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Jadwal</span>
            </button>
          </div>
        </form>
      </section>

      {/* Right: Precision Fertilizer & Compost Calculator */}
      <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 h-fit">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Calculator className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Perhitungan Dosis Presisi</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Kalkulator Pupuk & Kompos Lahan
            </h2>
          </div>

          <button
            type="button"
            onClick={handleReadDosage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {isSpeaking ? <VolumeX className="w-4 h-4 text-rose-600" /> : <Volume2 className="w-4 h-4 text-emerald-700" />}
            <span>{isSpeaking ? 'Stop' : 'Suara'}</span>
          </button>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Komoditas Tanaman
            <select
              value={calcCrop}
              onChange={(e) => setCalcCrop(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {Object.keys(CROP_PRESETS).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Fase Pertumbuhan
              <select
                value={calcPhase}
                onChange={(e) => setCalcPhase(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {Object.keys(PHASE_MULTIPLIER).map((ph) => (
                  <option key={ph} value={ph}>
                    {ph}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Luas Lahan (m²)
              <input
                type="number"
                min={1}
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            <div className="flex justify-between">
              <span>Porsi Pupuk Organik / Kompos Mandiri</span>
              <span className="font-mono text-emerald-700 dark:text-emerald-400">
                {organicTargetPct}%
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={100}
              value={organicTargetPct}
              onChange={(e) => setOrganicTargetPct(e.target.value)}
              className="mt-1.5 w-full accent-emerald-700 cursor-pointer"
            />
          </label>
        </div>

        {/* Result Matrix */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Rekomendasi Dosis Akurat untuk {areaSqm || 0} m²
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 dark:text-slate-400">Kompos Padat Matang</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {calcResult.compostTotalKg} kg
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 dark:text-slate-400">POC Fertigasi Tetes</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                {calcResult.pocConcentrateMl.toLocaleString('id-ID')} mL
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 dark:text-slate-400">Volume Air Pelarut</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {calcResult.pocWaterLiters.toLocaleString('id-ID')} L
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <p className="text-xs text-slate-500 dark:text-slate-400">NPK Pendamping</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {calcResult.npkCompanionKg} kg
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Takaran aplikasi: {calcResult.dilutionNote}. Simpan langsung ke jadwal kalender untuk pengingat otomatis.
          </p>
        </div>
      </section>
    </div>
  );
};
