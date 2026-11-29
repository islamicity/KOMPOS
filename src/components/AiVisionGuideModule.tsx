import React, { useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  Loader2,
  ScanLine,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AiCareGuideResult,
  AiPhotoAnalysisResult,
  FarmPlot,
  HarvestRecord,
  LanguageCode,
  WeatherForecast,
} from '../types/kompos';
import { TRANSLATIONS } from '../i18n/translations';
import { downloadOfflineGardeningGuide } from '../utils/exportReports';
import { speakText, stopSpeaking } from '../utils/voiceGuide';

interface AiVisionGuideModuleProps {
  plots: FarmPlot[];
  weather: WeatherForecast | null;
  language: LanguageCode;
  isEffectiveOnline: boolean;
  onSaveHarvestFromAi: (harvest: HarvestRecord) => void;
}

const SAMPLE_LEAF_IMG = '/src/assets/images/kompos_leaf_sample_1795952209937.jpg';
const SAMPLE_HARVEST_IMG = '/src/assets/images/kompos_harvest_chili_1795952209355.jpg';

export const AiVisionGuideModule: React.FC<AiVisionGuideModuleProps> = ({
  plots,
  weather,
  language,
  isEffectiveOnline,
  onSaveHarvestFromAi,
}) => {
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<'vision' | 'guide'>('vision');

  // Photo Vision state
  const [mode, setMode] = useState<'health' | 'harvest'>('health');
  const [commodityHint, setCommodityHint] = useState('Pakcoy Organik');
  const [previewUrl, setPreviewUrl] = useState<string>(SAMPLE_LEAF_IMG);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [analyzing, setAnalyzing] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [visionResult, setVisionResult] = useState<AiPhotoAnalysisResult | null>(null);
  const [harvestWeightKg, setHarvestWeightKg] = useState('25');

  // Care Guide state
  const [cropName, setCropName] = useState('Cabai Rawit Merah');
  const [phase, setPhase] = useState('Generatif');
  const [userLevel, setUserLevel] = useState<'pemula' | 'lapangan'>('pemula');
  const [generatingGuide, setGeneratingGuide] = useState(false);
  const [guideError, setGuideError] = useState<string | null>(null);
  const [careGuide, setCareGuide] = useState<AiCareGuideResult | null>(null);

  const [isSpeaking, setIsSpeaking] = useState(false);

  const loadSampleImageAsBase64 = async (url: string): Promise<{ base64: string; mime: string }> => {
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({ base64: String(reader.result), mime: blob.type || 'image/jpeg' });
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result);
      setPreviewUrl(result);
      setImageBase64(result);
      setVisionResult(null);
      setVisionError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (presetMode: 'health' | 'harvest') => {
    setMode(presetMode);
    setVisionResult(null);
    setVisionError(null);
    if (presetMode === 'health') {
      setPreviewUrl(SAMPLE_LEAF_IMG);
      setCommodityHint('Pakcoy Organik Media Kompos');
    } else {
      setPreviewUrl(SAMPLE_HARVEST_IMG);
      setCommodityHint('Cabai Rawit Merah & Tomat Organik');
    }
    setImageBase64(null);
  };

  const handleAnalyzePhoto = async () => {
    if (!isEffectiveOnline) {
      setVisionError(
        'Pemindai AI memerlukan koneksi internet aktif. Saat offline, gunakan Panduan Lapangan Offline yang dapat diunduh.'
      );
      return;
    }
    setAnalyzing(true);
    setVisionError(null);
    try {
      let payloadBase64 = imageBase64;
      let payloadMime = imageMime;
      if (!payloadBase64) {
        const loaded = await loadSampleImageAsBase64(previewUrl);
        payloadBase64 = loaded.base64;
        payloadMime = loaded.mime;
      }

      const res = await fetch('/api/ai/analyze-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: payloadBase64,
          mimeType: payloadMime,
          mode,
          language,
          commodityHint,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menjalankan analisis AI.');
      }
      setVisionResult(data as AiPhotoAnalysisResult);
    } catch (err) {
      setVisionError(err instanceof Error ? err.message : 'Terjadi kesalahan saat analisis foto.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveToHarvest = () => {
    if (!visionResult) return;
    const plot = plots[0];
    const weight = Number(harvestWeightKg) || 20;
    const gradeClean = visionResult.grade.includes('B')
      ? 'Grade B'
      : visionResult.grade.includes('C')
        ? 'Grade C'
        : 'Grade A';
    onSaveHarvestFromAi({
      id: `harv-${Date.now()}`,
      plotId: plot?.id || 'plot-01',
      plotName: plot?.name || 'Greenhouse KOMPOS',
      commodity: commodityHint,
      weightKg: weight,
      grade: gradeClean,
      date: new Date().toISOString().slice(0, 10),
      revenueIdr: Math.round(weight * 32000),
      photoUrl: previewUrl,
      aiNotes: visionResult.summary,
      farmerName: plot?.owner || 'Anggota Koperasi',
    });
  };

  const handleGenerateCareGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEffectiveOnline) {
      setGuideError('Penyusunan panduan AI baru memerlukan koneksi internet. Anda tetap dapat mengunduh panduan offline.');
      return;
    }
    setGeneratingGuide(true);
    setGuideError(null);
    try {
      const plot = plots[0];
      const res = await fetch('/api/ai/care-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropName,
          phase,
          soilMoisturePct: plot?.soilMoisturePct ?? 55,
          temperatureC: weather?.temperatureC ?? plot?.microTempC ?? 27,
          weatherLabel: weather?.conditionLabel ?? 'Cerah Berawan',
          level: userLevel,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun panduan perawatan.');
      }
      setCareGuide(data as AiCareGuideResult);
    } catch (err) {
      setGuideError(err instanceof Error ? err.message : 'Gagal menyusun panduan.');
    } finally {
      setGeneratingGuide(false);
    }
  };

  const toggleSpeak = (text: string) => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const ok = speakText(text, language, () => setIsSpeaking(false));
    if (ok) setIsSpeaking(true);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation & Offline Download */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('vision')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'vision'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Pemindai Foto Kesehatan & Panen AI
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Panduan Langkah demi Langkah AI
          </button>
        </div>

        <button
          type="button"
          onClick={() => downloadOfflineGardeningGuide(language)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer w-fit"
        >
          <Download className="w-4 h-4" />
          <span>{t.actions.downloadGuide}</span>
        </button>
      </div>

      {activeTab === 'vision' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upload & Controls */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Unggah Foto Tanaman atau Hasil Panen
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Analisis otomatis penyakit daun, defisiensi nutrisi, atau grading kualitas panen koperasi.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => handleSelectPreset('health')}
                className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'health'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Kesehatan Tanaman
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset('harvest')}
                className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'harvest'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Kualitas Hasil Panen
              </button>
            </div>

            <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
              <img
                src={previewUrl}
                alt="Pratinjau foto tanaman atau hasil panen untuk pemindaian AI"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nama Komoditas / Tanaman
                <input
                  type="text"
                  value={commodityHint}
                  onChange={(e) => setCommodityHint(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>

              <label className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Pilih Foto dari Kamera / Galeri</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={handleAnalyzePhoto}
                disabled={analyzing}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menganalisis Foto...</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="w-4 h-4" />
                    <span>Jalankan Pemindaian AI</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* AI Result Output */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-5">
            {visionError && (
              <div className="p-4 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-800 dark:text-rose-200">
                {visionError}
              </div>
            )}

            {!visionResult && !analyzing && !visionError && (
              <div className="py-16 text-center space-y-3">
                <Camera className="w-8 h-8 mx-auto text-slate-400" />
                <p className="text-base font-medium text-slate-900 dark:text-white">
                  Siap Memindai Foto Tanaman & Hasil Panen
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Unggah foto daun atau hasil panen Anda, lalu klik &ldquo;Jalankan Pemindaian AI&rdquo; untuk mendapatkan diagnosis instan dan rekomendasi pemupukan.
                </p>
              </div>
            )}

            {analyzing && (
              <div className="py-16 text-center space-y-3">
                <Loader2 className="w-8 h-8 mx-auto text-emerald-700 animate-spin" />
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Memeriksa warna klorofil, tekstur permukaan, dan indikator mutu koperasi...
                </p>
              </div>
            )}

            {visionResult && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Hasil Diagnosis AI · Keyakinan {visionResult.confidencePct}%
                    </p>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
                      {visionResult.status} — {visionResult.grade}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleSpeak(
                        `Status ${visionResult.status}, ${visionResult.grade}. ${visionResult.summary}. Saran tindakan: ${visionResult.immediateActions.join('. ')}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {isSpeaking ? <VolumeX className="w-4 h-4 text-rose-600" /> : <Volume2 className="w-4 h-4 text-emerald-700" />}
                    <span>{isSpeaking ? t.actions.voiceStop : t.actions.voiceRead}</span>
                  </button>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {visionResult.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Temuan Visual Terdeteksi
                    </p>
                    <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-4">
                      {visionResult.issuesDetected.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Tindakan Lapangan Segera
                    </p>
                    <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-4">
                      {visionResult.immediateActions.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Rekomendasi Pupuk & Kompos
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">
                      {visionResult.fertilizerAdvice}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Estimasi Pemulihan / Daya Simpan
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">
                      {visionResult.shelfLifeOrRecovery}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-600 dark:text-slate-300">Bobot Panen (kg):</span>
                    <input
                      type="number"
                      value={harvestWeightKg}
                      onChange={(e) => setHarvestWeightKg(e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveToHarvest}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Simpan ke Pelaporan Panen</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleGenerateCareGuide}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 h-fit"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Penyusun Panduan Tanaman AI
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menyesuaikan jadwal siram & pemupukan otomatis berdasarkan sensor tanah dan cuaca lokal.
              </p>
            </div>

            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Jenis Tanaman
              <input
                type="text"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="Misal: Tomat Cherry, Cabai, Pakcoy, Melati"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Fase Pertumbuhan
              <select
                value={phase}
                onChange={(e) => setPhase(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Persemaian">Persemaian / Bibit</option>
                <option value="Vegetatif">Vegetatif (Pertumbuhan Daun)</option>
                <option value="Generatif">Generatif (Berbunga / Berbuah)</option>
                <option value="Pemulihan">Pemulihan Pasca Hama</option>
              </select>
            </label>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tingkat Pengalaman
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setUserLevel('pemula')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    userLevel === 'pemula'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Pemula / Rumah
                </button>
                <button
                  type="button"
                  onClick={() => setUserLevel('lapangan')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    userLevel === 'lapangan'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Petani Lapangan
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={generatingGuide}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
            >
              {generatingGuide ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyusun Panduan...</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4" />
                  <span>Buat Panduan Interaktif</span>
                </>
              )}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            {guideError && (
              <div className="p-4 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-800 dark:text-rose-200">
                {guideError}
              </div>
            )}

            {!careGuide && !generatingGuide && !guideError && (
              <div className="py-12 space-y-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Panduan Cepat Berkebun Pemula (Siap Pakai Offline)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Langkah 1 · Media Tanam Kompos
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Campurkan kompos matang, sekam bakar, dan tanah gembur dengan perbandingan 2:1:1 agar akar bernapas optimal.
                    </p>
                  </div>
                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Langkah 2 · Penyiraman Pagi
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Siram pangkal tanaman pukul 06:30–08:00. Hindari membasahi daun di malam hari untuk mencegah jamur.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {careGuide && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Panduan Adaptif · Level {careGuide.level === 'pemula' ? 'Pemula / Rumah' : 'Petani Lapangan'}
                    </p>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                      Perawatan {careGuide.cropName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleSpeak(
                        `Panduan ${careGuide.cropName}. Jadwal siram: ${careGuide.dailyWateringSchedule}. Langkah-langkah: ${careGuide.steps
                          .map((s) => `Langkah ${s.stepNumber}, ${s.title}. ${s.instruction}`)
                          .join('. ')}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {isSpeaking ? <VolumeX className="w-4 h-4 text-rose-600" /> : <Volume2 className="w-4 h-4 text-emerald-700" />}
                    <span>{isSpeaking ? t.actions.voiceStop : t.actions.voiceRead}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Jadwal Siram</p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{careGuide.dailyWateringSchedule}</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Rencana Pupuk</p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{careGuide.fertilizerPlan}</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Penyesuaian Cuaca</p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{careGuide.weatherAdjustmentNote}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {careGuide.steps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start gap-4"
                    >
                      <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        0{step.stepNumber}
                      </span>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                            {step.title}
                          </h4>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            · {step.timing}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{step.instruction}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
