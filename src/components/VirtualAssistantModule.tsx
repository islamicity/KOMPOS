import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  ImagePlus,
  Loader2,
  Maximize2,
  MessageSquarePlus,
  Mic,
  SendHorizontal,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AssistantChatMessage,
  AssistantChatSession,
  AssistantExecutedAction,
  AssistantPersona,
  AssistantReasoningDepth,
  AssistantWebSource,
  KomposCloudState,
  LanguageCode,
  MarketPriceItem,
  NavSection,
  WeatherForecast,
} from '../types/kompos';
import { speakText, stopSpeaking } from '../utils/voiceGuide';
import { SafeMarkdown } from './SafeMarkdown';

interface VirtualAssistantModuleProps {
  variant?: 'full' | 'drawer';
  state: KomposCloudState;
  weather: WeatherForecast | null;
  marketPrices: MarketPriceItem[];
  language: LanguageCode;
  isEffectiveOnline: boolean;
  activeSection: NavSection;
  sessions: AssistantChatSession[];
  activeSession: AssistantChatSession;
  onSelectSession: (id: string) => void;
  onCreateSession: (persona?: AssistantPersona) => string;
  onUpdateSessionMessages: (
    sessionId: string,
    updater: (messages: AssistantChatMessage[]) => AssistantChatMessage[],
    meta?: { titleCandidate?: string; persona?: AssistantPersona }
  ) => void;
  onChangePersona: (sessionId: string, persona: AssistantPersona) => void;
  onDeleteSession: (id: string) => void;
  onExecuteClientAction: (action: AssistantExecutedAction) => void;
  onNavigate: (section: NavSection) => void;
  onExpandToFull?: () => void;
  onCloseDrawer?: () => void;
  queuedPrompt?: { id: string; text: string; persona?: AssistantPersona } | null;
  onConsumeQueuedPrompt?: () => void;
}

const PERSONA_OPTIONS: { id: AssistantPersona; label: string; hint: string }[] = [
  {
    id: 'general',
    label: 'Terpadu',
    hint: 'Semua modul lahan, IoT, pasar, kas, K3 & SDGs',
  },
  {
    id: 'developer',
    label: 'Pengembangan',
    hint: 'Arsitektur KOMPOS, roadmap SDGs, mitra & draf RAB',
  },
  {
    id: 'agronomy',
    label: 'Agronomi',
    hint: 'Hama, penyakit, nutrisi POC & kompos sirkular',
  },
  {
    id: 'iot',
    label: 'Irigasi & IoT',
    hint: 'Sensor kelembapan, solenoid, pH/EC & cuaca',
  },
  {
    id: 'finance',
    label: 'Keuangan & SDGs',
    hint: 'Buku kas, margin pasar, RAB & narasi proposal',
  },
  {
    id: 'safety',
    label: 'Kesehatan K3',
    hint: 'APD, penyemprotan aman, hidrasi & rujukan',
  },
];

const DEPTH_OPTIONS: { id: AssistantReasoningDepth; label: string }[] = [
  { id: 'fast', label: 'Cepat' },
  { id: 'balanced', label: 'Cerdas' },
  { id: 'deep', label: 'Mendalam' },
];

function formatRp(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas media.'));
    reader.readAsDataURL(blob);
  });
}

function base64WavToObjectUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function buildOfflineLocalAnswer(
  query: string,
  state: KomposCloudState,
  weather: WeatherForecast | null,
  marketPrices: MarketPriceItem[]
): string {
  const q = query.toLowerCase();
  const dryPlots = state.plots.filter((p) => p.soilMoisturePct < p.moistureThresholdPct);
  const pendingTasks = state.tasks.filter((t) => !t.completed);
  const income = state.financeEntries
    .filter((f) => f.type === 'Pemasukan')
    .reduce((acc, f) => acc + f.amountIdr, 0);
  const expense = state.financeEntries
    .filter((f) => f.type === 'Pengeluaran')
    .reduce((acc, f) => acc + f.amountIdr, 0);
  const net = income - expense;
  const safetyDone = state.safetyChecklist.filter((s) => s.checked).length;

  const lines: string[] = [
    '**Mode Asisten Lokal (Offline · Data Perangkat)**',
    '',
  ];

  if (q.includes('kas') || q.includes('uang') || q.includes('keuangan') || q.includes('laba') || q.includes('proposal') || q.includes('rab')) {
    lines.push(
      `1. **Ringkasan Buku Kas**: Pemasukan ${formatRp(income)}, Pengeluaran ${formatRp(expense)}, **Saldo Bersih ${formatRp(net)}** (${state.financeEntries.length} transaksi).`,
      `2. **Dampak SDGs & Roadmap**: ${state.sdgFeatures.length} fitur tervalidasi SDGs dan ${state.partners.length} mitra aktif tersimpan di perangkat. Draf Proposal & RAB dapat langsung disunting dan diekspor ke PDF secara offline di modul **Proposal & PDF**.`
    );
  } else if (q.includes('sehat') || q.includes('k3') || q.includes('apd') || q.includes('minum') || q.includes('semprot')) {
    lines.push(
      `1. **Kepatuhan APD & K3**: ${safetyDone} dari ${state.safetyChecklist.length} poin keselamatan terpenuhi.`,
      `2. **Hidrasi Harian**: ${state.hydrationCountToday}/8 gelas air bersih (istirahat terakhir ${state.lastRestBreakAt || 'belum tercatat'}).`,
      `3. **Pengingat Lapangan**: Pastikan masker respirator, sarung tangan nitril, dan periksa arah angin sebelum meracik atau menyemprot pupuk cair.`
    );
  } else if (q.includes('harga') || q.includes('pasar') || q.includes('jual')) {
    const topPrices = marketPrices
      .slice(0, 4)
      .map((m) => `- **${m.commodity}**: ${formatRp(m.priceIdr)}/${m.unit} (${m.changePct >= 0 ? '+' : ''}${m.changePct}%)`)
      .join('\n');
    lines.push(
      '**Data Harga Pasar Terakhir (Cache Lokal):**',
      topPrices || '- Belum ada cache harga pasar tersimpan.'
    );
  } else {
    lines.push(
      `1. **Kondisi Lahan (${state.plots.length} blok)**: ${
        dryPlots.length > 0
          ? `${dryPlots.map((p) => `${p.name} (${p.soilMoisturePct}% < ambang ${p.moistureThresholdPct}%)`).join(', ')} butuh penyiraman segera.`
          : 'Seluruh blok berada di atas ambang kelembapan minimum.'
      }`,
      `2. **Jadwal Tugas Aktif**: ${pendingTasks.length} tugas belum selesai (${
        pendingTasks
          .slice(0, 2)
          .map((t) => `${t.title} pukul ${t.time}`)
          .join('; ') || 'tidak ada tugas mendesak'
      }).`,
      `3. **Cuaca & Kas**: ${
        weather
          ? `${weather.temperatureC}°C, peluang hujan ${weather.rainProbabilityPct}% (${weather.conditionLabel})`
          : 'Gunakan pembacaan sensor kelembapan lokal'
      } · Saldo kas bersih **${formatRp(net)}**.`
    );
  }

  lines.push(
    '',
    '_Catatan: Saat sinyal kembali, kirim pertanyaan yang sama untuk analisis AI penuh, pengenalan foto, atau eksekusi aksi otomatis._'
  );
  return lines.join('\n');
}

export const VirtualAssistantModule: React.FC<VirtualAssistantModuleProps> = ({
  variant = 'full',
  state,
  weather,
  marketPrices,
  language,
  isEffectiveOnline,
  activeSection,
  sessions,
  activeSession,
  onSelectSession,
  onCreateSession,
  onUpdateSessionMessages,
  onChangePersona,
  onDeleteSession,
  onExecuteClientAction,
  onNavigate,
  onExpandToFull,
  onCloseDrawer,
  queuedPrompt,
  onConsumeQueuedPrompt,
}) => {
  const isDrawer = variant === 'drawer';
  const [input, setInput] = useState('');
  const [reasoningDepth, setReasoningDepth] = useState<AssistantReasoningDepth>('balanced');
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [pendingImage, setPendingImage] = useState<{
    dataUrl: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Voice recording (speech-to-text)
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  // Voice playback (neural WAV TTS with browser offline fallback)
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const summary = useMemo(() => {
    const dryPlots = state.plots.filter((p) => p.soilMoisturePct < p.moistureThresholdPct);
    const pendingTasks = state.tasks.filter((t) => !t.completed);
    const income = state.financeEntries
      .filter((f) => f.type === 'Pemasukan')
      .reduce((acc, f) => acc + f.amountIdr, 0);
    const expense = state.financeEntries
      .filter((f) => f.type === 'Pengeluaran')
      .reduce((acc, f) => acc + f.amountIdr, 0);
    const safetyDone = state.safetyChecklist.filter((s) => s.checked).length;
    return {
      dryPlots,
      pendingTasksCount: pendingTasks.length,
      netBalance: income - expense,
      safetyDone,
      safetyTotal: state.safetyChecklist.length,
    };
  }, [state.plots, state.tasks, state.financeEntries, state.safetyChecklist]);

  const starterPrompts = useMemo(() => {
    const dryPlot = summary.dryPlots[0];
    return [
      {
        title: 'Ringkasan prioritas lahan hari ini',
        prompt:
          'Evaluasi seluruh lahan KOMPOS, cuaca terkini, dan tugas yang belum selesai. Urutkan 3 tindakan paling prioritas hari ini.',
        persona: 'general' as AssistantPersona,
        web: false,
      },
      {
        title: 'Susun draf Proposal & RAB ke Studio PDF',
        prompt:
          'Susunkan judul proposal pendanaan CSR, ringkasan eksekutif 2 paragraf berbasis data aktual KOMPOS, dan 4 pos Rencana Anggaran Biaya (RAB) SDGs, lalu sinkronkan langsung ke Studio Proposal & PDF.',
        persona: 'developer' as AssistantPersona,
        web: false,
      },
      {
        title: 'Tambah inisiatif SDGs baru ke roadmap',
        prompt:
          'Usulkan 1 fitur pengembangan inovatif KOMPOS (misalnya Bank Kompos Bioflok Terukur atau Telemedisin Tani) lengkap dengan kode SDGs dan metrik buktinya, lalu tambahkan langsung ke Roadmap SDGs.',
        persona: 'developer' as AssistantPersona,
        web: false,
      },
      {
        title: dryPlot
          ? `Nyalakan irigasi ${dryPlot.name.split(' ').slice(0, 3).join(' ')}`
          : 'Optimalkan ambang kelembapan IoT',
        prompt: dryPlot
          ? `Kelembapan ${dryPlot.name} saat ini ${dryPlot.soilMoisturePct}% (di bawah ambang ${dryPlot.moistureThresholdPct}%). Tolong nyalakan irigasi tetesnya dan beri estimasi durasi siram yang efisien.`
          : 'Tinjau ambang kelembapan dan status irigasi semua lahan KOMPOS, lalu rekomendasikan pengaturan hemat air terbaik.',
        persona: 'iot' as AssistantPersona,
        web: false,
      },
      {
        title: 'Catat transaksi kas otomatis',
        prompt:
          'Catat pengeluaran buku kas sebesar Rp 150.000 kategori Pupuk & Organik untuk pembelian molase dan EM4 kompos di Greenhouse Merapi Blok A.',
        persona: 'finance' as AssistantPersona,
        web: false,
      },
      {
        title: 'Audit K3 & keselamatan semprot petani',
        prompt:
          'Evaluasi status checklist APD dan hidrasi hari ini, lalu berikan panduan keselamatan kerja praktis sebelum penyemprotan pupuk organik cair.',
        persona: 'safety' as AssistantPersona,
        web: false,
      },
    ];
  }, [summary.dryPlots]);

  useEffect(() => {
    if (queuedPrompt && queuedPrompt.text && !isStreaming) {
      const targetPrompt = queuedPrompt;
      onConsumeQueuedPrompt?.();
      void handleSend({
        text: targetPrompt.text,
        persona: targetPrompt.persona ?? activeSession.persona,
        web: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
  }, [activeSession.messages, statusNote, isStreaming]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      if (audioObjectUrlRef.current) {
        URL.revokeObjectURL(audioObjectUrlRef.current);
      }
      stopSpeaking();
    };
  }, []);

  const stopAudioPlayback = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    if (audioObjectUrlRef.current) {
      URL.revokeObjectURL(audioObjectUrlRef.current);
      audioObjectUrlRef.current = null;
    }
    stopSpeaking();
    setSpeakingMsgId(null);
    setLoadingAudioId(null);
  };

  const handleToggleSpeak = async (msg: AssistantChatMessage) => {
    if (!msg.content.trim()) return;
    if (speakingMsgId === msg.id || loadingAudioId === msg.id) {
      stopAudioPlayback();
      return;
    }
    stopAudioPlayback();

    if (!isEffectiveOnline) {
      const ok = speakText(msg.content, language, () => setSpeakingMsgId(null));
      if (ok) {
        setSpeakingMsgId(msg.id);
      } else {
        setInlineNotice('Peramban ini belum mendukung pembacaan suara offline.');
      }
      return;
    }

    setLoadingAudioId(msg.id);
    setInlineNotice(null);
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.content, language }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Gagal membuat suara.');
      }
      const data = (await res.json()) as { audioBase64: string; mimeType?: string };
      const url = base64WavToObjectUrl(data.audioBase64, data.mimeType || 'audio/wav');
      audioObjectUrlRef.current = url;
      const audio = new Audio(url);
      audioPlayerRef.current = audio;
      audio.onended = () => stopAudioPlayback();
      audio.onerror = () => stopAudioPlayback();
      setLoadingAudioId(null);
      setSpeakingMsgId(msg.id);
      await audio.play();
    } catch {
      setLoadingAudioId(null);
      const ok = speakText(msg.content, language, () => setSpeakingMsgId(null));
      if (ok) {
        setSpeakingMsgId(msg.id);
      } else {
        setInlineNotice('Pemutaran suara gagal dijalankan pada perangkat ini.');
      }
    }
  };

  const handleCopy = async (msg: AssistantChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1800);
    } catch {
      setInlineNotice('Tidak dapat menyalin teks ke clipboard.');
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setInlineNotice('Pilih foto berformat JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setInlineNotice('Ukuran foto maksimal 7 MB.');
      return;
    }
    try {
      const dataUrl = await readBlobAsDataUrl(file);
      setPendingImage({ dataUrl, mimeType: file.type, name: file.name });
      setInlineNotice(null);
    } catch {
      setInlineNotice('Foto tidak dapat dibaca. Coba pilih ulang.');
    }
  };

  const handleToggleRecord = async () => {
    setInlineNotice(null);
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      return;
    }

    if (!isEffectiveOnline) {
      setInlineNotice('Transkripsi suara membutuhkan koneksi internet aktif.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setInlineNotice('Perekaman mikrofon tidak tersedia pada peramban ini.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blobType = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: blobType });
        if (blob.size < 400) return;

        setIsTranscribing(true);
        try {
          const dataUrl = await readBlobAsDataUrl(blob);
          const res = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: dataUrl,
              mimeType: blobType,
              language,
            }),
          });
          const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
          if (!res.ok) {
            throw new Error(data.error || 'Gagal mentranskripsikan suara.');
          }
          if (data.text) {
            setInput((prev) => (prev.trim() ? `${prev.trim()} ${data.text}` : data.text!));
            textareaRef.current?.focus();
          } else {
            setInlineNotice('Suara tidak terdengar jelas. Silakan ulangi lebih dekat ke mikrofon.');
          }
        } catch (err) {
          setInlineNotice(
            err instanceof Error ? err.message : 'Gagal mengubah rekaman suara menjadi teks.'
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 59) {
            recorder.stop();
            setIsRecording(false);
            if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
            return 60;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setInlineNotice(
        'Izin mikrofon belum diberikan. Aktifkan akses mikrofon pada browser untuk mendikte pertanyaan.'
      );
    }
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setStatusNote('');
  };

  const handleSend = async (override?: {
    text: string;
    persona?: AssistantPersona;
    web?: boolean;
  }) => {
    if (isStreaming) return;
    const rawText = (override ? override.text : input).trim();
    const attached = override ? null : pendingImage;

    if (!rawText && !attached) return;

    if (!isEffectiveOnline) {
      const sessionId = activeSession.id;
      const chosenPersona = override?.persona ?? activeSession.persona;
      const offlineText = buildOfflineLocalAnswer(
        rawText || 'ringkasan lahan',
        state,
        weather,
        marketPrices
      );
      const userMsg: AssistantChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: rawText || 'Ringkasan data lokal offline.',
        createdAt: new Date().toISOString(),
        persona: chosenPersona,
      };
      const localAssistantMsg: AssistantChatMessage = {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        content: offlineText,
        createdAt: new Date().toISOString(),
        persona: chosenPersona,
      };
      onUpdateSessionMessages(
        sessionId,
        (prev) => [...prev, userMsg, localAssistantMsg],
        { titleCandidate: rawText || 'Konsultasi Lokal Offline', persona: chosenPersona }
      );
      if (!override) {
        setInput('');
        setPendingImage(null);
      }
      if (autoSpeak) {
        void handleToggleSpeak(localAssistantMsg);
      }
      return;
    }

    const sessionId = activeSession.id;
    const chosenPersona = override?.persona ?? activeSession.persona;
    const chosenWeb = override?.web !== undefined ? override.web : useWebSearch;

    if (override?.persona && override.persona !== activeSession.persona) {
      onChangePersona(sessionId, override.persona);
    }
    if (override?.web !== undefined) {
      setUseWebSearch(override.web);
    }

    const historyPayload = activeSession.messages
      .filter((m) => !m.isError && m.content.trim().length > 0)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: AssistantChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: rawText || 'Analisis foto lampiran ini.',
      createdAt: new Date().toISOString(),
      imagePreview: attached?.dataUrl,
      persona: chosenPersona,
    };
    const assistantMsgId = `msg-a-${Date.now() + 1}`;
    const assistantPlaceholder: AssistantChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      actions: [],
      sources: [],
      persona: chosenPersona,
      reasoningDepth,
    };

    onUpdateSessionMessages(
      sessionId,
      (prev) => [...prev, userMsg, assistantPlaceholder],
      {
        titleCandidate: rawText || attached?.name || 'Analisis Foto Lahan',
        persona: chosenPersona,
      }
    );

    if (!override) {
      setInput('');
      setPendingImage(null);
    }
    setInlineNotice(null);
    setIsStreaming(true);
    setStatusNote('Menghubungi Asisten KOMPOS...');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: rawText,
          history: historyPayload,
          imageBase64: attached?.dataUrl,
          imageMimeType: attached?.mimeType,
          language,
          persona: chosenPersona,
          reasoningDepth,
          useWebSearch: chosenWeb,
          activeSection,
          contextSnapshot: {
            plots: state.plots,
            tasks: state.tasks,
            harvests: state.harvests,
            orders: state.orders,
            financeEntries: state.financeEntries,
            safetyChecklist: state.safetyChecklist,
            hydrationCountToday: state.hydrationCountToday,
            lastRestBreakAt: state.lastRestBreakAt,
            sdgFeatures: state.sdgFeatures,
            partners: state.partners,
            weather,
            marketPrices,
          },
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || `Gagal memproses permintaan (HTTP ${res.status}).`);
      }
      if (!res.body) {
        throw new Error('Aliran respons server tidak tersedia.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let streamError: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const frame of parts) {
          const dataLine = frame
            .split('\n')
            .filter((l) => l.startsWith('data:'))
            .map((l) => l.slice(5).trim())
            .join('');
          if (!dataLine) continue;

          let evt: {
            type?: string;
            text?: string;
            action?: AssistantExecutedAction;
            sources?: AssistantWebSource[];
            error?: string;
          };
          try {
            evt = JSON.parse(dataLine);
          } catch {
            continue;
          }

          if (evt.type === 'status' && evt.text) {
            setStatusNote(evt.text);
          } else if (evt.type === 'chunk' && evt.text) {
            setStatusNote('');
            const delta = evt.text;
            onUpdateSessionMessages(sessionId, (prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, content: m.content + delta } : m))
            );
          } else if (evt.type === 'action' && evt.action) {
            const act = evt.action;
            onExecuteClientAction(act);
            onUpdateSessionMessages(sessionId, (prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, actions: [...(m.actions || []), act] } : m
              )
            );
          } else if (evt.type === 'sources' && Array.isArray(evt.sources)) {
            const srcs = evt.sources;
            onUpdateSessionMessages(sessionId, (prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, sources: srcs } : m))
            );
          } else if (evt.type === 'error' && evt.error) {
            streamError = evt.error;
          }
        }
      }

      if (streamError) {
        throw new Error(streamError);
      }

      let finalReplyText = '';
      onUpdateSessionMessages(sessionId, (prev) =>
        prev.map((m) => {
          if (m.id !== assistantMsgId) return m;
          const resolved = m.content.trim()
            ? m.content
            : m.actions && m.actions.length > 0
              ? 'Aksi yang Anda minta telah berhasil dijalankan pada sistem KOMPOS.'
              : 'Respons kosong diterima. Silakan coba kirim ulang pertanyaan Anda.';
          finalReplyText = resolved;
          return { ...m, content: resolved };
        })
      );
      if (autoSpeak && finalReplyText.trim()) {
        void handleToggleSpeak({
          ...assistantPlaceholder,
          content: finalReplyText,
        });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        onUpdateSessionMessages(sessionId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId && !m.content.trim()
              ? { ...m, content: 'Pembuatan jawaban dihentikan.' }
              : m
          )
        );
      } else {
        const msg =
          err instanceof Error ? err.message : 'Terjadi kendala saat menghubungi layanan asisten.';
        onUpdateSessionMessages(sessionId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: msg, isError: true }
              : m
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
      setStatusNote('');
    }
  };

  const handleExportChat = () => {
    if (activeSession.messages.length === 0) return;
    const lines = [
      `# ${activeSession.title}`,
      `Tanggal Ekspor: ${new Date().toLocaleString('id-ID')}`,
      `Asisten Virtual KOMPOS`,
      '',
      ...activeSession.messages.flatMap((m) => [
        `## ${m.role === 'user' ? 'Pengguna' : 'Asisten KOMPOS'} (${new Date(m.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})`,
        m.content,
        ...(m.actions && m.actions.length > 0
          ? ['', ...m.actions.map((a) => `- Aksi sistem: ${a.label} (${a.detail})`)]
          : []),
        '',
      ]),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transkrip-asisten-kompos-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const activePersonaMeta =
    PERSONA_OPTIONS.find((p) => p.id === activeSession.persona) || PERSONA_OPTIONS[0];

  const chatPanel = (
    <div
      className={`flex flex-col bg-white dark:bg-slate-900 min-w-0 ${
        isDrawer
          ? 'h-full'
          : 'rounded-xl border border-slate-200 dark:border-slate-800 h-[calc(100vh-14.5rem)] min-h-[540px]'
      }`}
    >
      {/* Top Assistant Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-white truncate">
                Asisten KOMPOS
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {activePersonaMeta.hint}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              title="Bacakan otomatis setiap jawaban asisten dengan suara"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                autoSpeak
                  ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{autoSpeak ? 'Suara Otomatis' : 'Auto-Baca'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopAudioPlayback();
                handleStopStreaming();
                onCreateSession(activeSession.persona);
              }}
              title="Percakapan baru"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Baru</span>
            </button>

            {!isDrawer && activeSession.messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportChat}
                title="Unduh transkrip percakapan"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Unduh</span>
              </button>
            )}

            {isDrawer && onExpandToFull && (
              <button
                type="button"
                onClick={onExpandToFull}
                aria-label="Buka layar penuh"
                title="Buka tampilan penuh"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}

            {isDrawer && onCloseDrawer && (
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Tutup asisten"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mode & Depth Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {PERSONA_OPTIONS.map((opt) => {
              const selected = activeSession.persona === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangePersona(activeSession.id, opt.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <span>Analisis:</span>
            <select
              value={reasoningDepth}
              onChange={(e) => setReasoningDepth(e.target.value as AssistantReasoningDepth)}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              {DEPTH_OPTIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Offline Banner */}
      {!isEffectiveOnline && (
        <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2 shrink-0">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            Mode Lokal Offline aktif: Anda tetap bisa menanyakan ringkasan lahan, buku kas, K3, dan harga pasar dari cache perangkat.
          </span>
        </div>
      )}

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-5">
        {activeSession.messages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-3 sm:py-6 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
                Apa yang ingin Anda cek atau kerjakan hari ini?
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Saya terhubung langsung ke sensor lahan, cuaca, buku kas, jadwal perawatan, harga pasar, dan data SDGs KOMPOS. Anda dapat bertanya dengan teks, suara, atau foto tanaman.
              </p>
            </div>

            {/* Compact Live Farm Snapshot Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Butuh Irigasi</p>
                <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {summary.dryPlots.length} / {state.plots.length} lahan
                </p>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Tugas Aktif</p>
                <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {summary.pendingTasksCount} jadwal
                </p>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Saldo Kas Bersih</p>
                <p className="text-sm font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5 truncate">
                  {formatRp(summary.netBalance)}
                </p>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Checklist K3</p>
                <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {summary.safetyDone} / {summary.safetyTotal} poin
                </p>
              </div>
            </div>

            {/* Suggested Smart Actions & Prompts */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Perintah Cepat
              </p>
              <div className={`grid gap-2 ${isDrawer ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                {(isDrawer ? starterPrompts.slice(0, 4) : starterPrompts).map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isStreaming}
                    onClick={() =>
                      void handleSend({
                        text: item.prompt,
                        persona: item.persona,
                        web: item.web,
                      })
                    }
                    className="group p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-600 dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 text-left transition-colors disabled:opacity-50 cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {item.prompt}
                      </p>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 shrink-0 mt-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          activeSession.messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isLastAssistant = !isUser && idx === activeSession.messages.length - 1;
            const timeLabel = new Date(msg.createdAt).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            });

            if (isUser) {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-xl bg-emerald-700 text-white px-4 py-3 space-y-2">
                    {msg.imagePreview && (
                      <img
                        src={msg.imagePreview}
                        alt="Lampiran pengguna"
                        className="max-h-56 w-auto rounded-lg border border-emerald-600 object-cover"
                      />
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {msg.content}
                    </p>
                    <p className="text-[10px] font-mono text-emerald-100/80 text-right">
                      {timeLabel}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0 space-y-2.5">
                  {/* Executed Live Actions */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="space-y-1.5">
                      {msg.actions.map((act) => (
                        <div
                          key={act.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-xs"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                                {act.label}
                              </p>
                              <p className="text-emerald-800/80 dark:text-emerald-300/80 truncate">
                                {act.detail}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onNavigate(act.targetSection);
                              onCloseDrawer?.();
                            }}
                            className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-300 font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Lihat</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Assistant Body */}
                  <div
                    className={`rounded-xl border px-4 py-3 ${
                      msg.isError
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60'
                    }`}
                  >
                    {msg.content ? (
                      msg.isError ? (
                        <p className="leading-relaxed">{msg.content}</p>
                      ) : (
                        <SafeMarkdown content={msg.content} />
                      )
                    ) : (
                      isLastAssistant &&
                      isStreaming && (
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                          <span>{statusNote || 'Sedang menyiapkan jawaban...'}</span>
                        </div>
                      )
                    )}

                    {msg.content && isLastAssistant && isStreaming && statusNote && (
                      <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                        <span>{statusNote}</span>
                      </div>
                    )}
                  </div>

                  {/* Verified Web Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Sumber web rujukan:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.map((src, si) => (
                          <a
                            key={si}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] text-slate-700 dark:text-slate-200 hover:border-emerald-600 dark:hover:border-emerald-500 max-w-full"
                          >
                            <Globe className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            <span className="truncate max-w-[220px]">{src.title}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Per-message Utility Row */}
                  {msg.content && !msg.isError && !(isLastAssistant && isStreaming) && (
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => void handleToggleSpeak(msg)}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        {loadingAudioId === msg.id ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Menyiapkan suara...</span>
                          </>
                        ) : speakingMsgId === msg.id ? (
                          <>
                            <VolumeX className="w-3 h-3 text-rose-600" />
                            <span className="text-rose-600 dark:text-rose-400">Hentikan</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            <span>Dengarkan</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopy(msg)}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700 dark:text-emerald-400">Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>

                      <span className="font-mono">{timeLabel}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Composer Dock */}
      <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0 bg-white dark:bg-slate-900 rounded-b-xl">
        {inlineNotice && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            <span>{inlineNotice}</span>
            <button
              type="button"
              onClick={() => setInlineNotice(null)}
              aria-label="Tutup pemberitahuan"
              className="shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {pendingImage && (
          <div className="inline-flex items-center gap-2.5 p-1.5 pr-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
            <img
              src={pendingImage.dataUrl}
              alt={pendingImage.name}
              className="w-10 h-10 rounded object-cover"
            />
            <span className="text-xs text-slate-700 dark:text-slate-200 truncate max-w-[180px]">
              {pendingImage.name}
            </span>
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              aria-label="Hapus foto lampiran"
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus-within:border-emerald-600 dark:focus-within:border-emerald-500 transition-colors p-2">
          <textarea
            ref={textareaRef}
            rows={isDrawer ? 2 : 2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isTranscribing
                ? 'Mengubah suara menjadi teks...'
                : !isEffectiveOnline
                  ? 'Mode offline: tanyakan kondisi lahan, kas, K3, atau harga dari data lokal...'
                  : 'Tanyakan pengembangan KOMPOS, kondisi lahan, unggah foto, atau beri perintah...'
            }
            className="w-full resize-none bg-transparent px-2 py-1 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />

          <div className="flex items-center justify-between gap-2 pt-1.5 px-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImagePick}
                className="hidden"
              />
              <button
                type="button"
                disabled={!isEffectiveOnline || isStreaming}
                onClick={() => fileInputRef.current?.click()}
                title="Lampirkan foto daun, panen, kompos, atau struk"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Foto</span>
              </button>

              <button
                type="button"
                disabled={!isEffectiveOnline || isStreaming || isTranscribing}
                onClick={() => void handleToggleRecord()}
                title={isRecording ? 'Hentikan rekaman suara' : 'Rekam pertanyaan dengan suara'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer ${
                  isRecording
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isTranscribing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : isRecording ? (
                  <Square className="w-3 h-3 fill-current" />
                ) : (
                  <Mic className="w-3.5 h-3.5" />
                )}
                <span className={isRecording ? 'font-mono tabular-nums' : 'hidden sm:inline'}>
                  {isTranscribing
                    ? 'Memproses'
                    : isRecording
                      ? `00:${String(recordSeconds).padStart(2, '0')}`
                      : 'Suara'}
                </span>
              </button>

              <button
                type="button"
                disabled={!isEffectiveOnline || isStreaming}
                onClick={() => setUseWebSearch((v) => !v)}
                title="Cari informasi web terbaru saat menjawab"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer ${
                  useWebSearch
                    ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cari Web</span>
              </button>
            </div>

            {isStreaming ? (
              <button
                type="button"
                onClick={handleStopStreaming}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Hentikan</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={(!input.trim() && !pendingImage) || isTranscribing}
                onClick={() => void handleSend()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SendHorizontal className="w-3.5 h-3.5" />
                <span>Kirim</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (isDrawer) {
    return chatPanel;
  }

  return (
    <section className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-6 items-start">
      {chatPanel}

      {/* Right Context & Session History Rail */}
      <aside className="space-y-4">
        {/* Saved Conversations */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Riwayat Percakapan
            </h2>
            <button
              type="button"
              onClick={() => {
                stopAudioPlayback();
                handleStopStreaming();
                onCreateSession(activeSession.persona);
              }}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              + Baru
            </button>
          </div>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {sessions.map((sess) => {
              const selected = sess.id === activeSession.id;
              return (
                <div
                  key={sess.id}
                  className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                    selected
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isStreaming) onSelectSession(sess.id);
                    }}
                    className="flex-1 text-left truncate cursor-pointer"
                  >
                    {sess.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isStreaming) onDeleteSession(sess.id);
                    }}
                    aria-label={`Hapus percakapan ${sess.title}`}
                    className="opacity-60 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Connected Live Context */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Data Lahan Terhubung
          </h2>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Lahan dipantau</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {state.plots.length} blok
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Kelembapan rendah</dt>
              <dd
                className={`font-mono tabular-nums font-semibold ${
                  summary.dryPlots.length > 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {summary.dryPlots.length} blok
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Cuaca lokal</dt>
              <dd className="font-medium text-slate-900 dark:text-white text-right truncate">
                {weather ? `${weather.temperatureC}°C · ${weather.rainProbabilityPct}% hujan` : 'Menunggu sinkron'}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Saldo kas bersih</dt>
              <dd className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                {formatRp(summary.netBalance)}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Hidrasi hari ini</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {state.hydrationCountToday} / 8 gelas
              </dd>
            </div>
          </dl>
        </div>

        {/* Direct Action Capabilities */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Aksi yang Bisa Diminta
          </h2>
          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <li>• Nyalakan / matikan irigasi tetes & fertigasi POC</li>
            <li>• Ubah ambang kelembapan sensor per lahan</li>
            <li>• Tambah jadwal tugas & catat hasil panen baru</li>
            <li>• Catat pemasukan & pengeluaran buku kas</li>
            <li>• Tambah inisiatif Roadmap SDGs & mitra SDG 17</li>
            <li>• Susun & sinkronkan draf Proposal + RAB ke PDF</li>
            <li>• Analisis foto daun, hama, panen, atau struk</li>
          </ul>
        </div>
      </aside>
    </section>
  );
};
