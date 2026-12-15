import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  CalendarDays,
  CloudOff,
  CloudUpload,
  Compass,
  Cpu,
  Download,
  Eye,
  FileText,
  Gauge,
  Home,
  Languages,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  ScanLine,
  Store,
  Sun,
  Type as TypeIcon,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AssistantExecutedAction,
  AssistantPersona,
  CareTask,
  CommunityPartner,
  DevelopmentStage,
  FarmFinanceEntry,
  HarvestRecord,
  LanguageCode,
  NavSection,
  SdgFeatureItem,
} from './types/kompos';
import { LANGUAGE_LABELS, TRANSLATIONS } from './i18n/translations';
import { useKomposStore } from './hooks/useKomposStore';
import { useAssistantSessions } from './hooks/useAssistantSessions';
import { usePWAInstall } from './hooks/usePWAInstall';
import { speakText, stopSpeaking } from './utils/voiceGuide';
import { OverviewModule } from './components/OverviewModule';
import { IotWeatherModule } from './components/IotWeatherModule';
import { AiVisionGuideModule } from './components/AiVisionGuideModule';
import { CalendarCalculatorModule } from './components/CalendarCalculatorModule';
import { MarketplaceModule } from './components/MarketplaceModule';
import { AnalyticsModule } from './components/AnalyticsModule';
import { CommunityModule } from './components/CommunityModule';
import { SdgsModule } from './components/SdgsModule';
import { PdfProposalStudioModule } from './components/PdfProposalStudioModule';
import { VirtualAssistantModule } from './components/VirtualAssistantModule';
import { QuickHarvestModal } from './components/QuickHarvestModal';

function safeGetStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage restrictions
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [language, setLanguage] = useState<LanguageCode>(() => {
    const saved = safeGetStorage('kompos_lang');
    return saved === 'en' || saved === 'jv' || saved === 'su' ? saved : 'id';
  });
  const [darkMode, setDarkMode] = useState(() => safeGetStorage('kompos_dark') === '1');
  const [largeFont, setLargeFont] = useState(() => safeGetStorage('kompos_large_font') === '1');
  const [highContrast, setHighContrast] = useState(
    () => safeGetStorage('kompos_high_contrast') === '1'
  );
  const [lowDataMode, setLowDataMode] = useState(
    () => safeGetStorage('kompos_low_data') === '1'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [assistantDrawerOpen, setAssistantDrawerOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<{
    id: string;
    text: string;
    persona?: AssistantPersona;
  } | null>(null);
  const [harvestModalOpen, setHarvestModalOpen] = useState(false);
  const [isSpeakingNav, setIsSpeakingNav] = useState(false);

  const {
    state,
    isLoading,
    isSyncing,
    isEffectiveOnline,
    simulatedOffline,
    offlineQueue,
    notifications,
    weather,
    marketPrices,
    toggleSimulatedOffline,
    syncWithCloud,
    fetchWeather,
    fetchMarketPrices,
    markAllNotificationsRead,
    pushNotification,
    toggleIrrigation,
    toggleFertigation,
    updateMoistureThreshold,
    calibratePlotPh,
    addGrowthLog,
    addHarvestRecord,
    sharePlotWithMember,
    addTask,
    toggleTask,
    createOrder,
    advanceOrderStatus,
    addForumPost,
    addForumReply,
    addFinanceEntry,
    deleteFinanceEntry,
    toggleSafetyItem,
    resetSafetyChecklist,
    logHydrationBreak,
    addSdgFeature,
    cycleSdgFeatureStage,
    addPartner,
  } = useKomposStore();

  const {
    sessions: assistantSessions,
    activeSession: activeAssistantSession,
    setActiveSessionId: setActiveAssistantSessionId,
    createSession: createAssistantSession,
    updateSessionMessages: updateAssistantMessages,
    setSessionPersona: setAssistantPersona,
    deleteSession: deleteAssistantSession,
  } = useAssistantSessions();

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);
    safeSetStorage('kompos_dark', darkMode ? '1' : '0');
  }, [darkMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('field-large', largeFont);
    safeSetStorage('kompos_large_font', largeFont ? '1' : '0');
  }, [largeFont]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast', highContrast);
    safeSetStorage('kompos_high_contrast', highContrast ? '1' : '0');
  }, [highContrast]);

  useEffect(() => {
    safeSetStorage('kompos_low_data', lowDataMode ? '1' : '0');
  }, [lowDataMode]);

  useEffect(() => {
    safeSetStorage('kompos_lang', language);
  }, [language]);

  const t = TRANSLATIONS[language];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: t.nav.overview, icon: Home },
    { id: 'assistant', label: t.nav.assistant, icon: Bot },
    { id: 'sdgs', label: t.nav.sdgs, icon: Compass },
    { id: 'reports', label: t.nav.reports, icon: FileText },
    { id: 'iot', label: t.nav.iot, icon: Cpu },
    { id: 'scanner', label: t.nav.scanner, icon: ScanLine },
    { id: 'calendar', label: t.nav.calendar, icon: CalendarDays },
    { id: 'marketplace', label: t.nav.marketplace, icon: Store },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
    { id: 'community', label: t.nav.community, icon: MessageSquare },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeSection)?.label || t.nav.overview;

  const handleNavigate = (sec: NavSection) => {
    setActiveSection(sec);
    setMobileMenuOpen(false);
    if (sec === 'assistant') {
      setAssistantDrawerOpen(false);
    }
  };

  const openAssistantWithPrompt = (promptText?: string, persona?: AssistantPersona) => {
    if (promptText && promptText.trim()) {
      setQueuedPrompt({ id: `qp-${Date.now()}`, text: promptText.trim(), persona });
    }
    if (activeSection !== 'assistant') {
      setAssistantDrawerOpen(true);
    }
  };

  const handleExecuteAssistantAction = (action: AssistantExecutedAction) => {
    const p = action.payload;
    switch (action.name) {
      case 'toggle_drip_irrigation':
        if (typeof p.plotId === 'string') {
          toggleIrrigation(p.plotId, Boolean(p.active));
        }
        break;
      case 'toggle_fertigation':
        if (typeof p.plotId === 'string') {
          toggleFertigation(p.plotId, Boolean(p.active));
        }
        break;
      case 'update_moisture_threshold':
        if (typeof p.plotId === 'string' && typeof p.threshold === 'number') {
          updateMoistureThreshold(p.plotId, p.threshold);
        }
        break;
      case 'create_care_task':
        if (p.task && typeof p.task === 'object') {
          addTask(p.task as CareTask);
        }
        break;
      case 'record_finance_entry':
        if (p.entry && typeof p.entry === 'object') {
          addFinanceEntry(p.entry as FarmFinanceEntry);
        }
        break;
      case 'log_hydration_break':
        if (typeof p.nextCount === 'number') {
          logHydrationBreak(p.nextCount);
        }
        break;
      case 'add_sdg_feature':
        if (p.feature && typeof p.feature === 'object') {
          addSdgFeature(p.feature as SdgFeatureItem);
        }
        break;
      case 'advance_sdg_feature_stage':
        if (typeof p.featureId === 'string' && typeof p.stage === 'string') {
          cycleSdgFeatureStage(p.featureId, p.stage as DevelopmentStage);
        }
        break;
      case 'register_community_partner':
        if (p.partner && typeof p.partner === 'object') {
          addPartner(p.partner as CommunityPartner);
        }
        break;
      case 'record_harvest_log':
        if (p.harvest && typeof p.harvest === 'object') {
          addHarvestRecord(p.harvest as HarvestRecord);
        }
        break;
      case 'draft_proposal_studio': {
        try {
          const raw = localStorage.getItem('kompos_pdf_proposal_draft_v1');
          const prev = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
          const nextDraft = {
            ...prev,
            ...(typeof p.proposalTitle === 'string' ? { proposalTitle: p.proposalTitle } : {}),
            ...(typeof p.recipientName === 'string' ? { recipientName: p.recipientName } : {}),
            ...(typeof p.executiveSummary === 'string' ? { executiveSummary: p.executiveSummary } : {}),
            ...(Array.isArray(p.budgetItems) && p.budgetItems.length > 0
              ? { budgetItems: p.budgetItems, includeBudgetPlan: true }
              : {}),
            includeCoverPage: true,
          };
          localStorage.setItem('kompos_pdf_proposal_draft_v1', JSON.stringify(nextDraft));
          window.dispatchEvent(new Event('kompos:proposal-draft-updated'));
          pushNotification({
            title: 'Draf Proposal & RAB Diperbarui Asisten',
            message: `${String(p.proposalTitle || 'Draf proposal')} siap ditinjau dan diunduh di Studio Proposal & PDF.`,
            category: 'pesanan',
            severity: 'success',
            offlineCapable: true,
          });
        } catch {
          // Ignore storage error
        }
        break;
      }
      case 'navigate_module':
        if (typeof p.section === 'string') {
          setActiveSection(p.section as NavSection);
        }
        break;
    }
  };

  const handleVoiceAssistant = () => {
    if (isSpeakingNav) {
      stopSpeaking();
      setIsSpeakingNav(false);
      return;
    }
    const text = `Anda berada di modul ${activeNavLabel}. Status koneksi: ${
      isEffectiveOnline ? t.accessibility.onlineLabel : t.accessibility.offlineLabel
    }. Terdapat ${unreadCount} notifikasi belum dibaca.`;
    const ok = speakText(text, language, () => setIsSpeakingNav(false));
    if (ok) setIsSpeakingNav(true);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="text-left cursor-pointer"
          >
            <span className="text-lg font-bold tracking-tight font-display text-emerald-700 dark:text-emerald-400">
              {t.brandTitle}
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
              {t.brandSubtitle}
            </p>
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigasi Modul Utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer ${
                  active
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Accessibility, Offline & Language Controls */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-medium">
              {isEffectiveOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              )}
              <span
                className={
                  isEffectiveOnline
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }
              >
                {isEffectiveOnline ? t.accessibility.onlineLabel : t.accessibility.offlineLabel}
              </span>
            </span>
            {offlineQueue.length > 0 && (
              <span className="font-mono text-amber-700 dark:text-amber-400">
                {offlineQueue.length} {t.accessibility.queuedItems}
              </span>
            )}
          </div>

          <label className="block">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
              <Languages className="w-3.5 h-3.5" />
              <span>{t.accessibility.language}</span>
            </span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
            >
              {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="truncate">
                {darkMode ? t.accessibility.lightMode : t.accessibility.darkMode}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLargeFont((v) => !v)}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border cursor-pointer ${
                largeFont
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <TypeIcon className="w-3.5 h-3.5" />
              <span className="truncate">Font Besar</span>
            </button>

            <button
              type="button"
              onClick={() => setHighContrast((v) => !v)}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border cursor-pointer ${
                highContrast
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="truncate">Kontras</span>
            </button>

            <button
              type="button"
              onClick={toggleSimulatedOffline}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border cursor-pointer ${
                simulatedOffline
                  ? 'border-amber-600 bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <CloudOff className="w-3.5 h-3.5" />
              <span className="truncate">Uji Offline</span>
            </button>

            <button
              type="button"
              onClick={() => setLowDataMode((v) => !v)}
              className={`col-span-2 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border cursor-pointer ${
                lowDataMode
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span className="truncate">
                {t.accessibility.lowData}: {lowDataMode ? 'Aktif' : 'Standar'}
              </span>
            </button>
          </div>

          {!isInstalled && (isInstallable || isIOS) && (
            <button
              type="button"
              onClick={() => (isIOS ? setShowIosGuide(true) : install())}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-emerald-700 text-emerald-700 dark:text-emerald-400 font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.actions.installApp}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Clean 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand / Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="text-base font-bold tracking-tight font-display text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              KOMPOS
            </button>
          </div>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'overview' ? 'text-emerald-700 dark:text-emerald-400 underline underline-offset-4' : ''
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('iot')}
              className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'iot' ? 'text-emerald-700 dark:text-emerald-400 underline underline-offset-4' : ''
              }`}
            >
              IoT & Cuaca
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('scanner')}
              className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'scanner' ? 'text-emerald-700 dark:text-emerald-400 underline underline-offset-4' : ''
              }`}
            >
              Pemindai AI
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('marketplace')}
              className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'marketplace' ? 'text-emerald-700 dark:text-emerald-400 underline underline-offset-4' : ''
              }`}
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('sdgs')}
              className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'sdgs' ? 'text-emerald-700 dark:text-emerald-400 underline underline-offset-4' : ''
              }`}
            >
              Dampak SDGs
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setHarvestModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.actions.logHarvest}</span>
            </button>
          </div>
        </header>

        {/* Workspace Toolbar below header (Sync, Voice Guide, Notifications, Accessibility quick access on mobile) */}
        <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">{activeNavLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {isEffectiveOnline ? t.accessibility.onlineLabel : t.accessibility.offlineLabel}
            </span>
            {offlineQueue.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-amber-700 dark:text-amber-400">
                  {offlineQueue.length} {t.accessibility.queuedItems}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeSection !== 'assistant' && (
              <button
                type="button"
                onClick={() => setAssistantDrawerOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  assistantDrawerOpen
                    ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Bot className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Tanya Asisten</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleVoiceAssistant}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium cursor-pointer"
            >
              {isSpeakingNav ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-600" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              )}
              <span>{isSpeakingNav ? t.actions.voiceStop : 'Panduan Suara'}</span>
            </button>

            <button
              type="button"
              onClick={() => syncWithCloud()}
              disabled={!isEffectiveOnline || isSyncing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 font-medium cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>{isSyncing ? 'Menyinkronkan...' : t.actions.syncNow}</span>
            </button>

            <button
              type="button"
              onClick={() => setNotifDrawerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-slate-700 dark:text-slate-200" />
              <span>Notifikasi ({unreadCount})</span>
            </button>
          </div>
        </div>

        {/* Notifications Panel */}
        {notifDrawerOpen && (
          <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/90 px-4 sm:px-6 py-4">
            <div className="max-w-6xl mx-auto space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Pusat Notifikasi Otomatis & Peringatan Offline
                </h2>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-emerald-700 dark:text-emerald-400 font-medium hover:underline cursor-pointer"
                  >
                    Tandai Semua Dibaca
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifDrawerOpen(false)}
                    className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {notifications.slice(0, 6).map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-lg border text-xs ${
                      n.read
                        ? 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 opacity-80'
                        : 'bg-white dark:bg-slate-950 border-emerald-600/50'
                    }`}
                  >
                    <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                    <p className="text-[11px] font-mono text-slate-400 mt-1.5">
                      {n.category} · {n.offlineCapable ? 'Tersedia Offline' : 'Real-Time'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {isLoading ? (
            <div className="space-y-4">
              <div className="h-48 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewModule
                  plots={state.plots}
                  harvests={state.harvests}
                  orders={state.orders}
                  language={language}
                  lowDataMode={lowDataMode}
                  onNavigate={handleNavigate}
                  onOpenHarvestModal={() => setHarvestModalOpen(true)}
                  onOpenAssistant={(prompt) =>
                    prompt ? openAssistantWithPrompt(prompt, 'developer') : handleNavigate('assistant')
                  }
                />
              )}

              {activeSection === 'assistant' && (
                <VirtualAssistantModule
                  variant="full"
                  state={state}
                  weather={weather}
                  marketPrices={marketPrices}
                  language={language}
                  isEffectiveOnline={isEffectiveOnline}
                  activeSection={activeSection}
                  sessions={assistantSessions}
                  activeSession={activeAssistantSession}
                  onSelectSession={setActiveAssistantSessionId}
                  onCreateSession={createAssistantSession}
                  onUpdateSessionMessages={updateAssistantMessages}
                  onChangePersona={setAssistantPersona}
                  onDeleteSession={deleteAssistantSession}
                  onExecuteClientAction={handleExecuteAssistantAction}
                  onNavigate={handleNavigate}
                  queuedPrompt={queuedPrompt}
                  onConsumeQueuedPrompt={() => setQueuedPrompt(null)}
                />
              )}

              {activeSection === 'sdgs' && (
                <SdgsModule
                  plots={state.plots}
                  harvests={state.harvests}
                  financeEntries={state.financeEntries}
                  safetyChecklist={state.safetyChecklist}
                  hydrationCountToday={state.hydrationCountToday}
                  lastRestBreakAt={state.lastRestBreakAt}
                  sdgFeatures={state.sdgFeatures}
                  partners={state.partners}
                  language={language}
                  lowDataMode={lowDataMode}
                  onToggleLowData={() => setLowDataMode((v) => !v)}
                  onNavigate={handleNavigate}
                  onAddFinanceEntry={addFinanceEntry}
                  onDeleteFinanceEntry={deleteFinanceEntry}
                  onToggleSafetyItem={toggleSafetyItem}
                  onResetSafetyChecklist={resetSafetyChecklist}
                  onLogHydrationBreak={logHydrationBreak}
                  onSendHealthReminder={() =>
                    pushNotification({
                      title: 'Pengingat Hidrasi & Istirahat Teduh (SDG 3)',
                      message: 'Saatnya minum air bersih dan beristirahat 10 menit di area teduh.',
                      category: 'komunitas',
                      severity: 'info',
                      offlineCapable: true,
                    })
                  }
                  onAddSdgFeature={addSdgFeature}
                  onCycleSdgFeatureStage={cycleSdgFeatureStage}
                  onAddPartner={addPartner}
                  onPdfExported={(filename) =>
                    pushNotification({
                      title: 'Laporan SDGs & Keuangan PDF Diunduh',
                      message: `Berkas ${filename} siap dilampirkan pada proposal pendanaan atau laporan koperasi.`,
                      category: 'pesanan',
                      severity: 'success',
                      offlineCapable: true,
                    })
                  }
                  onAskAssistant={(prompt) => openAssistantWithPrompt(prompt, 'developer')}
                />
              )}

              {activeSection === 'reports' && (
                <PdfProposalStudioModule
                  plots={state.plots}
                  harvests={state.harvests}
                  financeEntries={state.financeEntries}
                  safetyChecklist={state.safetyChecklist}
                  hydrationCountToday={state.hydrationCountToday}
                  lastRestBreakAt={state.lastRestBreakAt}
                  sdgFeatures={state.sdgFeatures}
                  partners={state.partners}
                  lowDataMode={lowDataMode}
                  onExported={(filename) =>
                    pushNotification({
                      title: 'Proposal & Laporan PDF Diunduh',
                      message: `Berkas ${filename} siap dilampirkan pada proposal pendanaan atau laporan koperasi.`,
                      category: 'pesanan',
                      severity: 'success',
                      offlineCapable: true,
                    })
                  }
                  onAskAssistant={(prompt) => openAssistantWithPrompt(prompt, 'developer')}
                />
              )}

              {activeSection === 'iot' && (
                <IotWeatherModule
                  plots={state.plots}
                  weather={weather}
                  isEffectiveOnline={isEffectiveOnline}
                  onRefreshWeather={fetchWeather}
                  onToggleIrrigation={toggleIrrigation}
                  onToggleFertigation={toggleFertigation}
                  onUpdateThreshold={updateMoistureThreshold}
                  onCalibratePh={calibratePlotPh}
                  onSharePlot={sharePlotWithMember}
                  onAddGrowthLog={addGrowthLog}
                />
              )}

              {activeSection === 'scanner' && (
                <AiVisionGuideModule
                  plots={state.plots}
                  weather={weather}
                  language={language}
                  isEffectiveOnline={isEffectiveOnline}
                  onSaveHarvestFromAi={addHarvestRecord}
                />
              )}

              {activeSection === 'calendar' && (
                <CalendarCalculatorModule
                  plots={state.plots}
                  tasks={state.tasks}
                  weather={weather}
                  language={language}
                  onAddTask={addTask}
                  onToggleTask={toggleTask}
                  onSendReminderPush={(task) =>
                    pushNotification({
                      title: `Pengingat Jadwal: ${task.title}`,
                      message: `${task.plotName} pada ${task.date} ${task.time} — ${task.dosageNote}`,
                      category: 'irigasi',
                      severity: 'info',
                      offlineCapable: true,
                    })
                  }
                />
              )}

              {activeSection === 'marketplace' && (
                <MarketplaceModule
                  products={state.products}
                  orders={state.orders}
                  marketPrices={marketPrices}
                  isEffectiveOnline={isEffectiveOnline}
                  onRefreshPrices={() => fetchMarketPrices(true)}
                  onCreateOrder={createOrder}
                  onAdvanceOrderStatus={advanceOrderStatus}
                />
              )}

              {activeSection === 'analytics' && (
                <AnalyticsModule
                  plots={state.plots}
                  harvests={state.harvests}
                  orders={state.orders}
                  onExportSdgFinancePdf={() => handleNavigate('reports')}
                />
              )}

              {activeSection === 'community' && (
                <CommunityModule
                  posts={state.posts}
                  harvests={state.harvests}
                  onAddPost={addForumPost}
                  onAddReply={addForumReply}
                  onOpenHarvestModal={() => setHarvestModalOpen(true)}
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-800 px-6 py-4 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>KOMPOS · {t.brandSubtitle}</span>
          <span className="font-mono">
            Sinkron terakhir: {new Date(state.lastSyncedAt).toLocaleString('id-ID')}
          </span>
        </footer>
      </div>

      {/* Mobile Drawer Navigation & Preferences */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold font-display text-emerald-700 dark:text-emerald-400">
                  KOMPOS
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left cursor-pointer ${
                        active
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDarkMode((v) => !v)}
                  className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  {darkMode ? 'Mode Terang' : 'Mode Gelap'}
                </button>
                <button
                  type="button"
                  onClick={() => setLargeFont((v) => !v)}
                  className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  {largeFont ? 'Font Normal' : 'Font Besar'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLowDataMode((v) => !v)}
                  className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  {lowDataMode ? 'Data: Hemat' : 'Hemat Data'}
                </button>
                <button
                  type="button"
                  onClick={toggleSimulatedOffline}
                  className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  {simulatedOffline ? 'Offline: Ya' : 'Uji Offline'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Mobile Bottom Quick Nav (<= 15% height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 py-1.5 px-1 text-[11px]"
        aria-label="Navigasi Cepat Ponsel"
      >
        {[
          { id: 'overview' as NavSection, label: 'Beranda', icon: Home },
          { id: 'sdgs' as NavSection, label: 'SDGs', icon: Compass },
          { id: 'iot' as NavSection, label: 'IoT', icon: Cpu },
          { id: 'scanner' as NavSection, label: 'Pindai', icon: ScanLine },
          { id: 'marketplace' as NavSection, label: 'Pasar', icon: Store },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-md cursor-pointer ${
                active
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Floating Assistant Launcher */}
      {activeSection !== 'assistant' && !assistantDrawerOpen && (
        <button
          type="button"
          onClick={() => setAssistantDrawerOpen(true)}
          aria-label="Buka Asisten Cerdas KOMPOS"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Bot className="w-4 h-4" />
          <span>Asisten KOMPOS</span>
        </button>
      )}

      {/* Slide-Over Quick Assistant Drawer */}
      {activeSection !== 'assistant' && assistantDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setAssistantDrawerOpen(false)}
          />
          <div className="relative w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl">
            <VirtualAssistantModule
              variant="drawer"
              state={state}
              weather={weather}
              marketPrices={marketPrices}
              language={language}
              isEffectiveOnline={isEffectiveOnline}
              activeSection={activeSection}
              sessions={assistantSessions}
              activeSession={activeAssistantSession}
              onSelectSession={setActiveAssistantSessionId}
              onCreateSession={createAssistantSession}
              onUpdateSessionMessages={updateAssistantMessages}
              onChangePersona={setAssistantPersona}
              onDeleteSession={deleteAssistantSession}
              onExecuteClientAction={handleExecuteAssistantAction}
              onNavigate={handleNavigate}
              onExpandToFull={() => {
                setAssistantDrawerOpen(false);
                setActiveSection('assistant');
              }}
              onCloseDrawer={() => setAssistantDrawerOpen(false)}
              queuedPrompt={queuedPrompt}
              onConsumeQueuedPrompt={() => setQueuedPrompt(null)}
            />
          </div>
        </div>
      )}

      {/* Quick Harvest Modal */}
      <QuickHarvestModal
        isOpen={harvestModalOpen}
        plots={state.plots}
        onClose={() => setHarvestModalOpen(false)}
        onSave={addHarvestRecord}
      />

      {/* iOS PWA Install Guide Modal */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Pasang KOMPOS di iPhone / iPad
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah Safari.
              <br />
              2. Pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="w-full py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
