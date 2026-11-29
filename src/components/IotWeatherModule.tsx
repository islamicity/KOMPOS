import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CloudRain,
  Droplets,
  Plus,
  RefreshCw,
  Share2,
  Thermometer,
  UserPlus,
  Wind,
} from 'lucide-react';
import type { FarmPlot, GrowthLog, SharedMember, WeatherForecast } from '../types/kompos';

interface IotWeatherModuleProps {
  plots: FarmPlot[];
  weather: WeatherForecast | null;
  isEffectiveOnline: boolean;
  onRefreshWeather: (location: string, lat: number, lon: number) => void;
  onToggleIrrigation: (plotId: string, active: boolean) => void;
  onToggleFertigation: (plotId: string, active: boolean) => void;
  onUpdateThreshold: (plotId: string, threshold: number) => void;
  onSharePlot: (plotId: string, member: SharedMember) => void;
  onAddGrowthLog: (plotId: string, log: GrowthLog) => void;
}

const REGION_COORDS: Record<string, { lat: number; lon: number }> = {
  'Sleman, DI Yogyakarta': { lat: -7.7156, lon: 110.3556 },
  'Lembang, Bandung Barat': { lat: -6.8118, lon: 107.6186 },
  'Kota Batu, Jawa Timur': { lat: -7.8711, lon: 112.5283 },
};

export const IotWeatherModule: React.FC<IotWeatherModuleProps> = ({
  plots,
  weather,
  isEffectiveOnline,
  onRefreshWeather,
  onToggleIrrigation,
  onToggleFertigation,
  onUpdateThreshold,
  onSharePlot,
  onAddGrowthLog,
}) => {
  const [selectedPlotId, setSelectedPlotId] = useState<string>(plots[0]?.id || 'plot-01');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<SharedMember['role']>('Pemantau');
  const [memberLocation, setMemberLocation] = useState('');

  const [heightCm, setHeightCm] = useState('28');
  const [leafCount, setLeafCount] = useState('20');
  const [healthIndex, setHealthIndex] = useState('91');
  const [growthNote, setGrowthNote] = useState('');

  const selectedPlot = useMemo(
    () => plots.find((p) => p.id === selectedPlotId) || plots[0],
    [plots, selectedPlotId]
  );

  if (!selectedPlot) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Belum ada data lahan IoT yang terdaftar.
        </p>
      </div>
    );
  }

  const isLowMoisture = selectedPlot.soilMoisturePct < selectedPlot.moistureThresholdPct;

  const handleShareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    onSharePlot(selectedPlot.id, {
      id: `mem-${Date.now()}`,
      name: memberName.trim(),
      role: memberRole,
      location: memberLocation.trim() || 'Anggota Koperasi KOMPOS',
    });
    setMemberName('');
    setMemberLocation('');
  };

  const handleGrowthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!growthNote.trim()) return;
    onAddGrowthLog(selectedPlot.id, {
      id: `gl-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      heightCm: Number(heightCm) || 20,
      leafCount: Number(leafCount) || 12,
      healthIndex: Math.min(100, Math.max(0, Number(healthIndex) || 85)),
      note: growthNote.trim(),
      recordedBy: selectedPlot.owner,
    });
    setGrowthNote('');
  };

  // Interactive SVG Growth & Health Chart coordinates
  const logs = selectedPlot.growthLogs;
  const maxH = Math.max(100, ...logs.map((l) => l.heightCm));
  const chartW = 520;
  const chartH = 160;
  const padX = 28;
  const padY = 18;

  const heightPoints = logs
    .map((l, idx) => {
      const x =
        logs.length === 1
          ? chartW / 2
          : padX + (idx / (logs.length - 1)) * (chartW - padX * 2);
      const y = chartH - padY - (l.heightCm / maxH) * (chartH - padY * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const healthPoints = logs
    .map((l, idx) => {
      const x =
        logs.length === 1
          ? chartW / 2
          : padX + (idx / (logs.length - 1)) * (chartW - padX * 2);
      const y = chartH - padY - (l.healthIndex / 100) * (chartH - padY * 2);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      {/* Plot selector & Weather Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          {plots.map((plot) => (
            <button
              key={plot.id}
              type="button"
              onClick={() => setSelectedPlotId(plot.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                plot.id === selectedPlot.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {plot.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const coords = REGION_COORDS[selectedPlot.location] || { lat: -7.7156, lon: 110.3556 };
            onRefreshWeather(selectedPlot.location, coords.lat, coords.lon);
          }}
          disabled={!isEffectiveOnline}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer w-fit"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sinkron Cuaca Lokasi Ini</span>
        </button>
      </div>

      {/* Weather Alert Banner if extreme */}
      {weather?.extremeAlert && (
        <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-rose-900 dark:text-rose-200">
              Peringatan Cuaca Ekstrem · {weather.locationName}
            </p>
            <p className="text-rose-800 dark:text-rose-300 mt-0.5">{weather.extremeAlert}</p>
          </div>
        </div>
      )}

      {/* Main IoT & Weather Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: IoT Sensor & Actuators */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedPlot.location} · Luas {selectedPlot.areaSqm} m² · Pemilik: {selectedPlot.owner}
              </p>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
                {selectedPlot.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Komoditas: {selectedPlot.commodity} · Fase: {selectedPlot.phase}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  isLowMoisture
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                <Droplets className="w-4 h-4" />
                {isLowMoisture ? 'Perhatian: Tanah Mulai Kering' : 'Status Kelembapan Optimal'}
              </span>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
                Rasio Media Kompos: {selectedPlot.compostRatioPct}%
              </p>
            </div>
          </div>

          {/* 5 Sensor Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Kelembapan Tanah</p>
              <p
                className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
                  isLowMoisture
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {selectedPlot.soilMoisturePct}%
              </p>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Suhu Mikro</p>
              <p className="text-xl font-semibold font-mono tabular-nums mt-1 text-slate-900 dark:text-white">
                {selectedPlot.microTempC}°C
              </p>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Kelembapan Udara</p>
              <p className="text-xl font-semibold font-mono tabular-nums mt-1 text-slate-900 dark:text-white">
                {selectedPlot.airHumidityPct}%
              </p>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">pH Tanah</p>
              <p className="text-xl font-semibold font-mono tabular-nums mt-1 text-slate-900 dark:text-white">
                {selectedPlot.soilPh}
              </p>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Nutrisi (EC)</p>
              <p className="text-xl font-semibold font-mono tabular-nums mt-1 text-slate-900 dark:text-white">
                {selectedPlot.ecNutrientMs} mS
              </p>
            </div>
          </div>

          {/* Actuator Controls & Threshold */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Irigasi Tetes Otomatis
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedPlot.dripIrrigationOn ? 'Katup Terbuka · Mengalir' : 'Katup Tertutup · Siaga'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleIrrigation(selectedPlot.id, !selectedPlot.dripIrrigationOn)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedPlot.dripIrrigationOn
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {selectedPlot.dripIrrigationOn ? 'Matikan' : 'Nyalakan'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Pompa Fertigasi POC
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedPlot.fertigationOn ? 'Injeksi Nutrisi Aktif' : 'Standby'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleFertigation(selectedPlot.id, !selectedPlot.fertigationOn)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedPlot.fertigationOn
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {selectedPlot.fertigationOn ? 'Hentikan' : 'Aktifkan'}
              </button>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Ambang Siram Otomatis
                </span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  &lt; {selectedPlot.moistureThresholdPct}%
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={75}
                value={selectedPlot.moistureThresholdPct}
                onChange={(e) => onUpdateThreshold(selectedPlot.id, Number(e.target.value))}
                aria-label="Ambang batas kelembapan irigasi otomatis"
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Right: Local Real-Time Weather */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Cuaca Real-Time Lokal</span>
              <span>{weather?.source === 'live' ? 'API Langsung' : 'Cache Offline'}</span>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              {weather?.locationName || selectedPlot.location}
            </h3>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                {weather ? `${weather.temperatureC}°C` : '27.2°C'}
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-300">
                {weather?.conditionLabel || 'Cerah Berawan'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>Hujan</span>
                </div>
                <p className="font-mono font-semibold text-slate-900 dark:text-white mt-1">
                  {weather?.rainProbabilityPct ?? 30}%
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Thermometer className="w-3.5 h-3.5" />
                  <span>Lembap</span>
                </div>
                <p className="font-mono font-semibold text-slate-900 dark:text-white mt-1">
                  {weather?.humidityPct ?? 73}%
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Wind className="w-3.5 h-3.5" />
                  <span>Angin</span>
                </div>
                <p className="font-mono font-semibold text-slate-900 dark:text-white mt-1">
                  {weather?.windKmh ?? 11} km/j
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-white mb-1">
              Saran Penyiraman Cuaca:
            </p>
            <p>{weather?.irrigationAdvice || 'Sesuaikan pompa tetes dengan sensor kelembapan tanah.'}</p>
          </div>
        </div>
      </div>

      {/* Growth Tracking + Collaborative Access Sharing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Growth Log & Interactive SVG Chart */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Pelacakan Pertumbuhan Tanaman Detail
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tinggi tanaman (cm) dan indeks kesehatan (%) per tanggal pengamatan
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                — Indeks Kesehatan (%)
              </span>
              <span className="text-amber-600 dark:text-amber-400 font-medium">
                — Tinggi (cm)
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-44 text-slate-400 dark:text-slate-500"
              role="img"
              aria-label="Grafik pertumbuhan tinggi tanaman dan indeks kesehatan"
            >
              <line x1={padX} y1={chartH - padY} x2={chartW - padX} y2={chartH - padY} stroke="currentColor" strokeOpacity="0.25" />
              <line x1={padX} y1={padY} x2={chartW - padX} y2={padY} stroke="currentColor" strokeOpacity="0.15" strokeDasharray="4 4" />
              {logs.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#15803d"
                    strokeWidth="2.5"
                    points={healthPoints}
                  />
                  <polyline
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="2.5"
                    points={heightPoints}
                  />
                </>
              )}
              {logs.map((l, idx) => {
                const x =
                  logs.length === 1
                    ? chartW / 2
                    : padX + (idx / (logs.length - 1)) * (chartW - padX * 2);
                const yHealth = chartH - padY - (l.healthIndex / 100) * (chartH - padY * 2);
                const yHeight = chartH - padY - (l.heightCm / maxH) * (chartH - padY * 2);
                return (
                  <g key={l.id}>
                    <circle cx={x} cy={yHealth} r="4" fill="#15803d" />
                    <circle cx={x} cy={yHeight} r="4" fill="#d97706" />
                    <text
                      x={x}
                      y={chartH - 3}
                      textAnchor="middle"
                      fontSize="10"
                      fill="currentColor"
                    >
                      {l.date.slice(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Add Growth Log Form */}
          <form onSubmit={handleGrowthSubmit} className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Tambah Catatan Pertumbuhan Baru (Mendukung Mode Offline)
            </p>
            <div className="grid grid-cols-3 gap-3">
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Tinggi (cm)
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Jumlah Daun
                <input
                  type="number"
                  value={leafCount}
                  onChange={(e) => setLeafCount(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Kesehatan (%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={healthIndex}
                  onChange={(e) => setHealthIndex(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </label>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Catatan pengamatan kondisi akar, batang, daun, atau kompos..."
                value={growthNote}
                onChange={(e) => setGrowthNote(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan Catatan</span>
              </button>
            </div>
          </form>
        </div>

        {/* Collaborative Plot Sharing */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Berbagi Akses Kolaboratif Komunitas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pantau kesehatan tanaman dan irigasi secara bersama-sama
              </p>
            </div>
            <Share2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {selectedPlot.sharedWith.length === 0 ? (
              <p className="py-4 text-sm text-slate-500 dark:text-slate-400">
                Belum ada anggota komunitas yang diberi akses ke lahan ini.
              </p>
            ) : (
              selectedPlot.sharedWith.map((mem) => (
                <div key={mem.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{mem.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {mem.role} · {mem.location}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Akses Aktif
                  </span>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleShareSubmit} className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Undang Anggota Tani / Agronom
            </p>
            <input
              type="text"
              placeholder="Nama anggota koperasi"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as SharedMember['role'])}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Pemantau">Pemantau</option>
                <option value="Agronom">Agronom</option>
                <option value="Operator Irigasi">Operator Irigasi</option>
              </select>
              <input
                type="text"
                placeholder="Wilayah / Blok"
                value={memberLocation}
                onChange={(e) => setMemberLocation(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Bagikan Akses Pemantauan</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
