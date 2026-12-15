import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CloudRain,
  Droplets,
  FlaskConical,
  Pause,
  Play,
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
  onCalibratePh: (plotId: string, nextPh: number, methodLabel: string) => void;
  onSharePlot: (plotId: string, member: SharedMember) => void;
  onAddGrowthLog: (plotId: string, log: GrowthLog) => void;
}

interface PhTelemetryPoint {
  value: number;
  moisturePct: number;
  time: string;
}

function getIdealPhRange(commodity: string): { min: number; max: number; label: string } {
  const c = commodity.toLowerCase();
  if (c.includes('pakcoy') || c.includes('selada') || c.includes('sawi')) {
    return { min: 6.0, max: 7.0, label: 'Sayuran Daun (6.0 – 7.0)' };
  }
  if (c.includes('cabai') || c.includes('tomat')) {
    return { min: 6.0, max: 6.8, label: 'Hortikultura Buah (6.0 – 6.8)' };
  }
  return { min: 5.8, max: 7.0, label: 'Umum Organik (5.8 – 7.0)' };
}

function getPhStatusMeta(ph: number, idealMin: number, idealMax: number) {
  if (ph < idealMin - 0.5) {
    return {
      label: 'Terlalu Asam',
      tone: 'text-rose-700 dark:text-rose-400',
      badge: 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300',
      stroke: '#e11d48',
    };
  }
  if (ph < idealMin) {
    return {
      label: 'Agak Asam',
      tone: 'text-amber-700 dark:text-amber-400',
      badge: 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300',
      stroke: '#d97706',
    };
  }
  if (ph > idealMax + 0.5) {
    return {
      label: 'Terlalu Basa',
      tone: 'text-rose-700 dark:text-rose-400',
      badge: 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300',
      stroke: '#e11d48',
    };
  }
  if (ph > idealMax) {
    return {
      label: 'Agak Basa',
      tone: 'text-amber-700 dark:text-amber-400',
      badge: 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300',
      stroke: '#d97706',
    };
  }
  return {
    label: 'Netral Optimal',
    tone: 'text-emerald-700 dark:text-emerald-400',
    badge: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
    stroke: '#15803d',
  };
}

function buildSeedPhSeries(basePh: number, baseMoisture: number): PhTelemetryPoint[] {
  const now = Date.now();
  const offsets = [-0.05, -0.02, 0.03, -0.01, 0.02, 0];
  return offsets.map((off, idx) => {
    const t = new Date(now - (offsets.length - 1 - idx) * 4000);
    return {
      value: Math.min(8.8, Math.max(4.2, Number((basePh + off).toFixed(2)))),
      moisturePct: baseMoisture,
      time: t.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
  });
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
  onCalibratePh,
  onSharePlot,
  onAddGrowthLog,
}) => {
  const [selectedPlotId, setSelectedPlotId] = useState<string>(plots[0]?.id || 'plot-01');
  const [livePhStream, setLivePhStream] = useState(true);
  const [isSamplingPh, setIsSamplingPh] = useState(false);
  const [phHistoryByPlot, setPhHistoryByPlot] = useState<Record<string, PhTelemetryPoint[]>>({});
  const [probeSourceLabel, setProbeSourceLabel] = useState<'API Probe Live' | 'Simulasi Sensor Offline'>(
    isEffectiveOnline ? 'API Probe Live' : 'Simulasi Sensor Offline'
  );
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

  const samplePlotPh = useCallback(
    async (plot: FarmPlot) => {
      setIsSamplingPh(true);
      try {
        let nextPh = plot.soilPh;
        let nextMoisture = plot.soilMoisturePct;
        let sampleTime = new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        if (isEffectiveOnline) {
          const res = await fetch(`/api/iot/telemetry?plotId=${encodeURIComponent(plot.id)}`);
          if (res.ok) {
            const data = (await res.json()) as {
              soilPh: number;
              soilMoisturePct: number;
              sampledAt: string;
            };
            nextPh = data.soilPh;
            nextMoisture = data.soilMoisturePct;
            sampleTime = new Date(data.sampledAt).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            setProbeSourceLabel('API Probe Live');
          } else {
            throw new Error('Telemetry fallback');
          }
        } else {
          const drift = (Math.random() - 0.5) * 0.06;
          nextPh = Math.min(8.8, Math.max(4.2, Number((plot.soilPh + drift).toFixed(2))));
          setProbeSourceLabel('Simulasi Sensor Offline');
        }

        setPhHistoryByPlot((prev) => {
          const base = prev[plot.id] || buildSeedPhSeries(plot.soilPh, plot.soilMoisturePct);
          const next = [...base, { value: nextPh, moisturePct: nextMoisture, time: sampleTime }].slice(
            -12
          );
          return { ...prev, [plot.id]: next };
        });
      } catch {
        const drift = (Math.random() - 0.5) * 0.06;
        const fallbackPh = Math.min(8.8, Math.max(4.2, Number((plot.soilPh + drift).toFixed(2))));
        const time = new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setProbeSourceLabel('Simulasi Sensor Offline');
        setPhHistoryByPlot((prev) => {
          const base = prev[plot.id] || buildSeedPhSeries(plot.soilPh, plot.soilMoisturePct);
          const next = [
            ...base,
            { value: fallbackPh, moisturePct: plot.soilMoisturePct, time },
          ].slice(-12);
          return { ...prev, [plot.id]: next };
        });
      } finally {
        setIsSamplingPh(false);
      }
    },
    [isEffectiveOnline]
  );

  useEffect(() => {
    if (!selectedPlot) return;
    setPhHistoryByPlot((prev) => {
      if (prev[selectedPlot.id] && prev[selectedPlot.id].length > 0) return prev;
      return {
        ...prev,
        [selectedPlot.id]: buildSeedPhSeries(selectedPlot.soilPh, selectedPlot.soilMoisturePct),
      };
    });
  }, [selectedPlot]);

  useEffect(() => {
    if (!selectedPlot || !livePhStream) return;
    void samplePlotPh(selectedPlot);
    const timer = window.setInterval(() => {
      void samplePlotPh(selectedPlot);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [selectedPlot, livePhStream, samplePlotPh]);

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
  const idealPh = getIdealPhRange(selectedPlot.commodity);
  const phSeries =
    phHistoryByPlot[selectedPlot.id] ||
    buildSeedPhSeries(selectedPlot.soilPh, selectedPlot.soilMoisturePct);
  const latestPhPoint = phSeries[phSeries.length - 1];
  const prevPhPoint = phSeries[phSeries.length - 2];
  const livePh = latestPhPoint ? latestPhPoint.value : selectedPlot.soilPh;
  const phDelta = prevPhPoint ? Number((livePh - prevPhPoint.value).toFixed(2)) : 0;
  const phMeta = getPhStatusMeta(livePh, idealPh.min, idealPh.max);

  const handleAdjustPh = (nextValue: number, methodLabel: string) => {
    const clamped = Math.min(8.8, Math.max(4.2, Number(nextValue.toFixed(2))));
    onCalibratePh(selectedPlot.id, clamped, methodLabel);
    const time = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setPhHistoryByPlot((prev) => {
      const base = prev[selectedPlot.id] || buildSeedPhSeries(clamped, selectedPlot.soilMoisturePct);
      const next = [
        ...base,
        { value: clamped, moisturePct: selectedPlot.soilMoisturePct, time },
      ].slice(-12);
      return { ...prev, [selectedPlot.id]: next };
    });
  };

  const phRecommendation = (() => {
    if (livePh < idealPh.min && isLowMoisture) {
      return `pH tanah rendah (${livePh}) disertai tanah kering (${selectedPlot.soilMoisturePct}%). Nyalakan irigasi tetes terlebih dahulu lalu taburkan kapur dolomit ±40 g/m² agar reaksi penyangga berjalan merata.`;
    }
    if (livePh < idealPh.min) {
      return `Tanah cenderung asam (${livePh} < ${idealPh.min}). Tambahkan kapur dolomit halus atau abu sekam terfermentasi untuk menaikkan ketersediaan kalsium, magnesium, dan fosfor.`;
    }
    if (livePh > idealPh.max) {
      return `pH sedikit basa (${livePh} > ${idealPh.max}). Berikan kompos matang kaya asam humat atau POC organik agar penyerapan zat besi (Fe) dan mangan (Mn) tetap lancar.`;
    }
    if (isLowMoisture) {
      return `pH tanah berada di rentang optimal (${livePh}), namun kelembapan masih ${selectedPlot.soilMoisturePct}%. Aktifkan irigasi tetes agar larutan hara terserap akar maksimal.`;
    }
    return `Kombinasi pH (${livePh}) dan kelembapan (${selectedPlot.soilMoisturePct}%) sangat seimbang. Efisiensi serapan hara N, P, K, dan mikroorganisme kompos berada di zona puncak.`;
  })();

  // SVG coordinates for Real-Time Soil pH Sparkline (pH range 4.5 - 8.5)
  const phChartW = 480;
  const phChartH = 128;
  const phPadX = 22;
  const phPadY = 16;
  const phScaleMin = 4.5;
  const phScaleMax = 8.5;
  const phToY = (val: number) => {
    const clamped = Math.min(phScaleMax, Math.max(phScaleMin, val));
    return (
      phChartH -
      phPadY -
      ((clamped - phScaleMin) / (phScaleMax - phScaleMin)) * (phChartH - phPadY * 2)
    );
  };
  const phPoints = phSeries
    .map((pt, idx) => {
      const x =
        phSeries.length === 1
          ? phChartW / 2
          : phPadX + (idx / (phSeries.length - 1)) * (phChartW - phPadX * 2);
      return `${x},${phToY(pt.value)}`;
    })
    .join(' ');
  const idealBandTop = phToY(idealPh.max);
  const idealBandBottom = phToY(idealPh.min);

  // SVG pH Spectrum Gauge coordinates (4.0 - 9.0)
  const gaugeW = 400;
  const gaugeToX = (val: number) => {
    const clamped = Math.min(9.0, Math.max(4.0, val));
    return 12 + ((clamped - 4.0) / 5.0) * (gaugeW - 24);
  };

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
              <p className="text-xs text-slate-500 dark:text-slate-400">pH Tanah Live</p>
              <p className={`text-xl font-semibold font-mono tabular-nums mt-1 ${phMeta.tone}`}>
                {livePh.toFixed(2)}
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

      {/* Real-Time Soil pH Monitoring Card (Complements Moisture Sensor) */}
      <section
        aria-label="Kartu Pemantauan pH Tanah Real-Time"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 shrink-0">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Pemantauan pH Tanah Real-Time
                </h3>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium ${phMeta.badge}`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>{phMeta.label}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Target {idealPh.label} · {probeSourceLabel} · Sampel terakhir:{' '}
                <span className="font-mono">{latestPhPoint?.time || '--:--:--'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLivePhStream((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                livePhStream
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {livePhStream ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{livePhStream ? 'Live · 4 dtk' : 'Stream Dijeda'}</span>
            </button>

            <button
              type="button"
              onClick={() => void samplePlotPh(selectedPlot)}
              disabled={isSamplingPh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSamplingPh ? 'animate-spin' : ''}`} />
              <span>Baca Sensor</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Live Readout, Spectrum Bar & Moisture Pairing */}
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                <p className="text-xs text-slate-500 dark:text-slate-400">Pembacaan Probe pH</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className={`text-3xl font-bold font-mono tabular-nums ${phMeta.tone}`}>
                    {livePh.toFixed(2)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {phDelta === 0
                      ? '0.00'
                      : phDelta > 0
                        ? `+${phDelta.toFixed(2)}`
                        : phDelta.toFixed(2)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Basis terkalibrasi: <span className="font-mono">{selectedPlot.soilPh.toFixed(2)}</span>
                </p>
              </div>

              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Korelasi Kelembapan
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className={`text-3xl font-bold font-mono tabular-nums ${
                      isLowMoisture
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {selectedPlot.soilMoisturePct}%
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    EC {selectedPlot.ecNutrientMs}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {isLowMoisture
                    ? 'Butuh siram sebelum koreksi pH'
                    : 'Pelarutan hara & ion optimal'}
                </p>
              </div>
            </div>

            {/* SVG pH Spectrum Gauge (4.0 - 9.0) */}
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span className="font-medium">Spektrum Keasaman Tanah (pH 4.0 – 9.0)</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                  Ideal {idealPh.min.toFixed(1)}–{idealPh.max.toFixed(1)}
                </span>
              </div>
              <svg
                viewBox={`0 0 ${gaugeW} 44`}
                className="w-full h-11"
                role="img"
                aria-label={`Indikator spektrum pH tanah saat ini ${livePh}`}
              >
                <defs>
                  <linearGradient id="komposPhGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#e11d48" />
                    <stop offset="30%" stopColor="#f59e0b" />
                    <stop offset="50%" stopColor="#16a34a" />
                    <stop offset="70%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#4f46e5" />
                  </linearGradient>
                </defs>
                <rect
                  x={12}
                  y={14}
                  width={gaugeW - 24}
                  height={10}
                  rx={5}
                  fill="url(#komposPhGrad)"
                  opacity="0.85"
                />
                {/* Optimal Target Range Bracket */}
                <rect
                  x={gaugeToX(idealPh.min)}
                  y={10}
                  width={Math.max(8, gaugeToX(idealPh.max) - gaugeToX(idealPh.min))}
                  height={18}
                  rx={3}
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="1.5"
                  strokeDasharray="3 2"
                />
                {/* Live Probe Needle */}
                <circle
                  cx={gaugeToX(livePh)}
                  cy={19}
                  r={6.5}
                  fill="#ffffff"
                  stroke={phMeta.stroke}
                  strokeWidth="3"
                />
                {[4.0, 5.5, 6.5, 7.5, 9.0].map((tick) => (
                  <text
                    key={tick}
                    x={gaugeToX(tick)}
                    y={41}
                    textAnchor="middle"
                    fontSize="10"
                    fill="currentColor"
                    className="text-slate-500 dark:text-slate-400"
                  >
                    {tick.toFixed(1)}
                  </text>
                ))}
              </svg>
            </div>

            {/* Quick Soil pH Adjustment Controls */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  handleAdjustPh(livePh + 0.25, 'Aplikasi Kapur Dolomit (+0.25 pH)')
                }
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                +0.25 Kapur Dolomit
              </button>
              <button
                type="button"
                onClick={() =>
                  handleAdjustPh(livePh - 0.25, 'Aplikasi Kompos & Asam Humat (-0.25 pH)')
                }
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                -0.25 Kompos / Humat
              </button>
              <button
                type="button"
                onClick={() =>
                  handleAdjustPh(
                    Number(((idealPh.min + idealPh.max) / 2).toFixed(2)),
                    'Kalibrasi Ulang Buffer Netral'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
              >
                Kalibrasi Ideal ({((idealPh.min + idealPh.max) / 2).toFixed(1)})
              </button>
            </div>
          </div>

          {/* Right: Real-Time Sparkline & Agronomic Recommendation */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Grafik Fluktuasi pH Tanah Real-Time (12 Sampel Terakhir)
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  Zona Hijau: pH {idealPh.min.toFixed(1)}–{idealPh.max.toFixed(1)}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${phChartW} ${phChartH}`}
                className="w-full h-36 text-slate-400 dark:text-slate-500"
                role="img"
                aria-label="Grafik tren pemantauan pH tanah real-time"
              >
                {/* Optimal pH shaded band */}
                <rect
                  x={phPadX}
                  y={idealBandTop}
                  width={phChartW - phPadX * 2}
                  height={Math.max(4, idealBandBottom - idealBandTop)}
                  fill="#16a34a"
                  opacity="0.12"
                />
                <line
                  x1={phPadX}
                  y1={idealBandTop}
                  x2={phChartW - phPadX}
                  y2={idealBandTop}
                  stroke="#16a34a"
                  strokeOpacity="0.45"
                  strokeDasharray="4 4"
                />
                <line
                  x1={phPadX}
                  y1={idealBandBottom}
                  x2={phChartW - phPadX}
                  y2={idealBandBottom}
                  stroke="#16a34a"
                  strokeOpacity="0.45"
                  strokeDasharray="4 4"
                />
                <line
                  x1={phPadX}
                  y1={phChartH - phPadY}
                  x2={phChartW - phPadX}
                  y2={phChartH - phPadY}
                  stroke="currentColor"
                  strokeOpacity="0.2"
                />
                {phSeries.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={phMeta.stroke}
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    points={phPoints}
                  />
                )}
                {phSeries.map((pt, idx) => {
                  const x =
                    phSeries.length === 1
                      ? phChartW / 2
                      : phPadX + (idx / (phSeries.length - 1)) * (phChartW - phPadX * 2);
                  const y = phToY(pt.value);
                  const isLast = idx === phSeries.length - 1;
                  return (
                    <g key={`${pt.time}-${idx}`}>
                      <circle
                        cx={x}
                        cy={y}
                        r={isLast ? 4.5 : 3}
                        fill={isLast ? phMeta.stroke : '#ffffff'}
                        stroke={phMeta.stroke}
                        strokeWidth="2"
                      />
                      {(isLast || idx === 0 || idx === Math.floor(phSeries.length / 2)) && (
                        <text
                          x={x}
                          y={phChartH - 2}
                          textAnchor="middle"
                          fontSize="9"
                          fill="currentColor"
                        >
                          {pt.time}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1.5">
              <p className="font-semibold text-slate-900 dark:text-white">
                Analisis Terpadu Kelembapan &amp; pH Tanah
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {phRecommendation}
              </p>
            </div>
          </div>
        </div>
      </section>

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
