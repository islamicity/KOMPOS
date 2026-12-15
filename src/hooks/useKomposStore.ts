import { useCallback, useEffect, useState } from 'react';
import type {
  AppNotification,
  CareTask,
  CommunityPartner,
  DevelopmentStage,
  FarmFinanceEntry,
  ForumPost,
  ForumReply,
  GrowthLog,
  HarvestRecord,
  KomposCloudState,
  MarketPriceItem,
  MarketplaceOrder,
  OfflineMutation,
  OrderStatus,
  SdgFeatureItem,
  SharedMember,
  WeatherForecast,
} from '../types/kompos';

const STATE_KEY = 'kompos_cloud_state_v1';
const QUEUE_KEY = 'kompos_offline_queue_v1';
const NOTIF_KEY = 'kompos_notifications_v1';
const WEATHER_KEY = 'kompos_weather_cache_v1';
const PRICES_KEY = 'kompos_market_prices_v1';

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSave<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

const initialNotifications: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Kelembapan Blok Lembang Rendah (43%)',
    message: 'Kebun Urban Pakcoy Lembang di bawah ambang 58%. Rekomendasi aktifkan irigasi tetes segera.',
    category: 'irigasi',
    severity: 'warning',
    timestamp: new Date().toISOString(),
    read: false,
    offlineCapable: true,
  },
  {
    id: 'notif-2',
    title: 'Harga Cabai Rawit Merah Naik +8.1%',
    message: 'Pembaruan API Pasar Induk: harga referensi kini Rp 46.500/kg.',
    category: 'harga',
    severity: 'info',
    timestamp: new Date().toISOString(),
    read: false,
  },
  {
    id: 'notif-3',
    title: 'Pesanan ORD-2611-01 Dalam Pengiriman',
    message: 'Pembayaran QRIS terverifikasi. Kurir koperasi sedang menuju Warung Segar Nusantara.',
    category: 'pesanan',
    severity: 'success',
    timestamp: new Date().toISOString(),
    read: true,
  },
];

const defaultEmptyState: KomposCloudState = {
  plots: [],
  harvests: [],
  products: [],
  orders: [],
  tasks: [],
  posts: [],
  financeEntries: [],
  safetyChecklist: [],
  hydrationCountToday: 0,
  lastRestBreakAt: null,
  sdgFeatures: [],
  partners: [],
  lastSyncedAt: new Date().toISOString(),
};

function normalizeState(raw: Partial<KomposCloudState> | null | undefined): KomposCloudState {
  return {
    ...defaultEmptyState,
    ...(raw || {}),
    plots: Array.isArray(raw?.plots) ? raw.plots : [],
    harvests: Array.isArray(raw?.harvests) ? raw.harvests : [],
    products: Array.isArray(raw?.products) ? raw.products : [],
    orders: Array.isArray(raw?.orders) ? raw.orders : [],
    tasks: Array.isArray(raw?.tasks) ? raw.tasks : [],
    posts: Array.isArray(raw?.posts) ? raw.posts : [],
    financeEntries: Array.isArray(raw?.financeEntries) ? raw.financeEntries : [],
    safetyChecklist: Array.isArray(raw?.safetyChecklist) ? raw.safetyChecklist : [],
    hydrationCountToday: typeof raw?.hydrationCountToday === 'number' ? raw.hydrationCountToday : 0,
    lastRestBreakAt: typeof raw?.lastRestBreakAt === 'string' ? raw.lastRestBreakAt : null,
    sdgFeatures: Array.isArray(raw?.sdgFeatures) ? raw.sdgFeatures : [],
    partners: Array.isArray(raw?.partners) ? raw.partners : [],
    lastSyncedAt: raw?.lastSyncedAt || new Date().toISOString(),
  };
}

export function useKomposStore() {
  const [state, setState] = useState<KomposCloudState>(() =>
    normalizeState(safeLoad<Partial<KomposCloudState>>(STATE_KEY, defaultEmptyState))
  );
  const [offlineQueue, setOfflineQueue] = useState<OfflineMutation[]>(() =>
    safeLoad<OfflineMutation[]>(QUEUE_KEY, [])
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    safeLoad<AppNotification[]>(NOTIF_KEY, initialNotifications)
  );
  const [weather, setWeather] = useState<WeatherForecast | null>(() =>
    safeLoad<WeatherForecast | null>(WEATHER_KEY, null)
  );
  const [marketPrices, setMarketPrices] = useState<MarketPriceItem[]>(() =>
    safeLoad<MarketPriceItem[]>(PRICES_KEY, [])
  );

  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [isLoading, setIsLoading] = useState(state.plots.length === 0);
  const [isSyncing, setIsSyncing] = useState(false);

  const isEffectiveOnline = browserOnline && !simulatedOffline;

  const pushNotification = useCallback(
    (item: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
      const next: AppNotification = {
        ...item,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => {
        const updated = [next, ...prev].slice(0, 30);
        safeSave(NOTIF_KEY, updated);
        return updated;
      });
    },
    []
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      safeSave(NOTIF_KEY, updated);
      return updated;
    });
  }, []);

  const fetchMarketPrices = useCallback(
    async (refresh = false) => {
      if (!isEffectiveOnline) return;
      try {
        const res = await fetch(`/api/market-prices${refresh ? '?refresh=1' : ''}`);
        if (!res.ok) return;
        const data = (await res.json()) as { items: MarketPriceItem[] };
        setMarketPrices(data.items);
        safeSave(PRICES_KEY, data.items);
        if (refresh) {
          const topMover = [...data.items].sort(
            (a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)
          )[0];
          if (topMover) {
            pushNotification({
              title: `Pembaruan Harga Real-Time: ${topMover.commodity}`,
              message: `Harga terkini Rp ${topMover.priceIdr.toLocaleString('id-ID')}/${topMover.unit} (${topMover.changePct >= 0 ? '+' : ''}${topMover.changePct}%) di ${topMover.marketCenter}.`,
              category: 'harga',
              severity: 'info',
            });
          }
        }
      } catch {
        // Keep cached prices when offline
      }
    },
    [isEffectiveOnline, pushNotification]
  );

  const fetchWeather = useCallback(
    async (location = 'Sleman, DI Yogyakarta', lat = -7.7156, lon = 110.3556) => {
      if (!isEffectiveOnline) return;
      try {
        const res = await fetch(
          `/api/weather?lat=${lat}&lon=${lon}&location=${encodeURIComponent(location)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as WeatherForecast;
        setWeather(data);
        safeSave(WEATHER_KEY, data);
        if (data.extremeAlert) {
          pushNotification({
            title: 'Peringatan Cuaca Ekstrem',
            message: data.extremeAlert,
            category: 'cuaca',
            severity: 'critical',
          });
        }
      } catch {
        // Keep cached weather
      }
    },
    [isEffectiveOnline, pushNotification]
  );

  const syncWithCloud = useCallback(
    async (pendingOverride?: OfflineMutation[]) => {
      if (!isEffectiveOnline) return false;
      const toSend = pendingOverride ?? offlineQueue;
      setIsSyncing(true);
      try {
        const res = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mutations: toSend }),
        });
        if (!res.ok) throw new Error('Sync failed');
        const data = (await res.json()) as { syncedCount: number; state: KomposCloudState };
        const normalized = normalizeState(data.state);
        setState(normalized);
        safeSave(STATE_KEY, normalized);
        if (toSend.length > 0) {
          setOfflineQueue([]);
          safeSave(QUEUE_KEY, []);
          pushNotification({
            title: 'Sinkronisasi Cloud Berhasil',
            message: `${toSend.length} perubahan offline telah tersimpan aman di server koperasi KOMPOS.`,
            category: 'sinkronisasi',
            severity: 'success',
          });
        }
        return true;
      } catch {
        return false;
      } finally {
        setIsSyncing(false);
      }
    },
    [isEffectiveOnline, offlineQueue, pushNotification]
  );

  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => {
      setBrowserOnline(false);
      pushNotification({
        title: 'Koneksi Terputus — Mode Offline Aktif',
        message: 'Data lapangan tetap tersimpan lokal dan akan disinkronkan otomatis saat online.',
        category: 'sinkronisasi',
        severity: 'warning',
        offlineCapable: true,
      });
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [pushNotification]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch('/api/state');
        if (res.ok && active) {
          const serverState = (await res.json()) as KomposCloudState;
          if (offlineQueue.length > 0) {
            await syncWithCloud(offlineQueue);
          } else {
            const normalized = normalizeState(serverState);
            setState(normalized);
            safeSave(STATE_KEY, normalized);
          }
        }
      } catch {
        // Offline boot from localStorage
      } finally {
        if (active) setIsLoading(false);
      }
    }
    init();
    fetchWeather();
    fetchMarketPrices(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isEffectiveOnline && offlineQueue.length > 0) {
      syncWithCloud(offlineQueue);
    }
  }, [isEffectiveOnline, offlineQueue, syncWithCloud]);

  const enqueueAndApply = useCallback(
    async (
      mutation: Omit<OfflineMutation, 'id' | 'createdAt'>,
      optimisticUpdater: (prev: KomposCloudState) => KomposCloudState
    ) => {
      const fullMut: OfflineMutation = {
        ...mutation,
        id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        const next = optimisticUpdater(prev);
        safeSave(STATE_KEY, next);
        return next;
      });

      const nextQueue = [...offlineQueue, fullMut];
      setOfflineQueue(nextQueue);
      safeSave(QUEUE_KEY, nextQueue);

      if (isEffectiveOnline) {
        await syncWithCloud(nextQueue);
      } else {
        pushNotification({
          title: 'Tersimpan di Antrean Offline',
          message: 'Perubahan dicatat di perangkat lokal dan siap sinkron saat internet tersedia.',
          category: 'sinkronisasi',
          severity: 'info',
          offlineCapable: true,
        });
      }
    },
    [isEffectiveOnline, offlineQueue, pushNotification, syncWithCloud]
  );

  const toggleIrrigation = useCallback(
    (plotId: string, active: boolean) => {
      enqueueAndApply({ type: 'toggle_irrigation', payload: { plotId, active } }, (prev) => ({
        ...prev,
        plots: prev.plots.map((p) =>
          p.id === plotId
            ? {
                ...p,
                dripIrrigationOn: active,
                soilMoisturePct: active ? Math.min(82, p.soilMoisturePct + 6) : p.soilMoisturePct,
                waterSavedLiters: active ? p.waterSavedLiters + 24 : p.waterSavedLiters,
                lastUpdated: new Date().toISOString(),
              }
            : p
        ),
      }));
      pushNotification({
        title: active ? 'Irigasi Tetes Diaktifkan' : 'Irigasi Tetes Dimatikan',
        message: active
          ? 'Katup solenoid dibuka sesuai jadwal presisi.'
          : 'Katup solenoid ditutup untuk penghematan air.',
        category: 'irigasi',
        severity: 'info',
        offlineCapable: true,
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const toggleFertigation = useCallback(
    (plotId: string, active: boolean) => {
      enqueueAndApply({ type: 'toggle_fertigation', payload: { plotId, active } }, (prev) => ({
        ...prev,
        plots: prev.plots.map((p) =>
          p.id === plotId
            ? { ...p, fertigationOn: active, lastUpdated: new Date().toISOString() }
            : p
        ),
      }));
    },
    [enqueueAndApply]
  );

  const updateMoistureThreshold = useCallback(
    (plotId: string, threshold: number) => {
      enqueueAndApply({ type: 'update_threshold', payload: { plotId, threshold } }, (prev) => ({
        ...prev,
        plots: prev.plots.map((p) =>
          p.id === plotId ? { ...p, moistureThresholdPct: threshold } : p
        ),
      }));
    },
    [enqueueAndApply]
  );

  const calibratePlotPh = useCallback(
    (plotId: string, nextPh: number, methodLabel: string) => {
      const clamped = Math.min(8.8, Math.max(4.2, Number(nextPh.toFixed(2))));
      enqueueAndApply(
        { type: 'calibrate_ph', payload: { plotId, soilPh: clamped, methodLabel } },
        (prev) => ({
          ...prev,
          plots: prev.plots.map((p) =>
            p.id === plotId
              ? { ...p, soilPh: clamped, lastUpdated: new Date().toISOString() }
              : p
          ),
        })
      );
      pushNotification({
        title: `Penyesuaian pH Tanah (${clamped})`,
        message: `${methodLabel} diterapkan. Sensor probe pH lahan diperbarui.`,
        category: 'irigasi',
        severity: 'success',
        offlineCapable: true,
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const addGrowthLog = useCallback(
    (plotId: string, log: GrowthLog) => {
      enqueueAndApply({ type: 'add_growth_log', payload: { plotId, log } }, (prev) => ({
        ...prev,
        plots: prev.plots.map((p) =>
          p.id === plotId ? { ...p, growthLogs: [...p.growthLogs, log] } : p
        ),
      }));
    },
    [enqueueAndApply]
  );

  const addHarvestRecord = useCallback(
    (harvest: HarvestRecord) => {
      enqueueAndApply({ type: 'add_harvest', payload: { harvest } }, (prev) => ({
        ...prev,
        harvests: [harvest, ...prev.harvests],
      }));
      pushNotification({
        title: 'Laporan Panen Dicatat',
        message: `${harvest.commodity} (${harvest.weightKg} kg · ${harvest.grade}) berhasil ditambahkan ke dasbor koperasi.`,
        category: 'komunitas',
        severity: 'success',
        offlineCapable: true,
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const sharePlotWithMember = useCallback(
    (plotId: string, member: SharedMember) => {
      enqueueAndApply({ type: 'share_plot', payload: { plotId, member } }, (prev) => ({
        ...prev,
        plots: prev.plots.map((p) =>
          p.id === plotId ? { ...p, sharedWith: [...p.sharedWith, member] } : p
        ),
      }));
      pushNotification({
        title: 'Akses Kolaboratif Dibagikan',
        message: `${member.name} (${member.role}) kini dapat memantau lahan secara bersama-sama.`,
        category: 'komunitas',
        severity: 'success',
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const addTask = useCallback(
    (task: CareTask) => {
      enqueueAndApply({ type: 'add_task', payload: { task } }, (prev) => ({
        ...prev,
        tasks: [task, ...prev.tasks],
      }));
    },
    [enqueueAndApply]
  );

  const toggleTask = useCallback(
    (taskId: string, completed: boolean) => {
      enqueueAndApply({ type: 'toggle_task', payload: { taskId, completed } }, (prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed } : t)),
      }));
    },
    [enqueueAndApply]
  );

  const createOrder = useCallback(
    (order: MarketplaceOrder) => {
      enqueueAndApply({ type: 'create_order', payload: { order } }, (prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        products: prev.products.map((prod) =>
          prod.id === order.productId
            ? { ...prod, stock: Math.max(0, prod.stock - order.quantity) }
            : prod
        ),
      }));
      pushNotification({
        title: `Pesanan Baru ${order.id}`,
        message: `Pembayaran ${order.paymentMethod} sebesar Rp ${order.totalIdr.toLocaleString('id-ID')} diterima.`,
        category: 'pesanan',
        severity: 'success',
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const advanceOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      enqueueAndApply({ type: 'advance_order', payload: { orderId, status } }, (prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
        ),
      }));
      pushNotification({
        title: `Status Pesanan ${orderId} Diperbarui`,
        message: `Status distribusi kini: ${status}.`,
        category: 'pesanan',
        severity: 'info',
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const addForumPost = useCallback(
    (post: ForumPost) => {
      enqueueAndApply({ type: 'add_post', payload: { post } }, (prev) => ({
        ...prev,
        posts: [post, ...prev.posts],
      }));
      pushNotification({
        title: 'Diskusi Komunitas Baru',
        message: `${post.author} membagikan topik "${post.title}".`,
        category: 'komunitas',
        severity: 'info',
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const addForumReply = useCallback(
    (postId: string, reply: ForumReply) => {
      enqueueAndApply({ type: 'add_reply', payload: { postId, reply } }, (prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === postId ? { ...p, replies: [...p.replies, reply] } : p
        ),
      }));
    },
    [enqueueAndApply]
  );

  const addFinanceEntry = useCallback(
    (entry: FarmFinanceEntry) => {
      enqueueAndApply({ type: 'add_finance_entry', payload: { entry } }, (prev) => ({
        ...prev,
        financeEntries: [entry, ...prev.financeEntries],
      }));
      pushNotification({
        title: `${entry.type} Usaha Tani Dicatat`,
        message: `${entry.description} — Rp ${entry.amountIdr.toLocaleString('id-ID')}.`,
        category: 'pesanan',
        severity: entry.type === 'Pemasukan' ? 'success' : 'info',
        offlineCapable: true,
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const deleteFinanceEntry = useCallback(
    (entryId: string) => {
      enqueueAndApply({ type: 'delete_finance_entry', payload: { entryId } }, (prev) => ({
        ...prev,
        financeEntries: prev.financeEntries.filter((f) => f.id !== entryId),
      }));
    },
    [enqueueAndApply]
  );

  const toggleSafetyItem = useCallback(
    (itemId: string, checked: boolean) => {
      enqueueAndApply({ type: 'toggle_safety_item', payload: { itemId, checked } }, (prev) => ({
        ...prev,
        safetyChecklist: prev.safetyChecklist.map((s) =>
          s.id === itemId ? { ...s, checked } : s
        ),
      }));
    },
    [enqueueAndApply]
  );

  const resetSafetyChecklist = useCallback(() => {
    enqueueAndApply({ type: 'reset_safety_checklist', payload: {} }, (prev) => ({
      ...prev,
      safetyChecklist: prev.safetyChecklist.map((s) => ({ ...s, checked: false })),
    }));
  }, [enqueueAndApply]);

  const logHydrationBreak = useCallback(
    (nextCount: number) => {
      const clamped = Math.max(0, Math.min(12, nextCount));
      const nowLabel = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      enqueueAndApply(
        { type: 'log_hydration', payload: { count: clamped, timeLabel: nowLabel } },
        (prev) => ({
          ...prev,
          hydrationCountToday: clamped,
          lastRestBreakAt: nowLabel,
        })
      );
      if (clamped >= 8) {
        pushNotification({
          title: 'Target Hidrasi Harian Tercapai',
          message: '8 gelas air bersih tercatat hari ini. Jaga pola istirahat teduh tiap 2 jam.',
          category: 'komunitas',
          severity: 'success',
          offlineCapable: true,
        });
      }
    },
    [enqueueAndApply, pushNotification]
  );

  const addSdgFeature = useCallback(
    (feature: SdgFeatureItem) => {
      enqueueAndApply({ type: 'add_sdg_feature', payload: { feature } }, (prev) => ({
        ...prev,
        sdgFeatures: [feature, ...prev.sdgFeatures],
      }));
      pushNotification({
        title: 'Fitur Tervalidasi SDGs Ditambahkan',
        message: `${feature.name} (${feature.sdgCodes.join(', ')}) masuk ke backlog ${feature.stage}.`,
        category: 'komunitas',
        severity: 'success',
        offlineCapable: true,
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const cycleSdgFeatureStage = useCallback(
    (featureId: string, stage: DevelopmentStage) => {
      enqueueAndApply({ type: 'cycle_sdg_feature', payload: { featureId, stage } }, (prev) => ({
        ...prev,
        sdgFeatures: prev.sdgFeatures.map((f) =>
          f.id === featureId ? { ...f, stage } : f
        ),
      }));
    },
    [enqueueAndApply]
  );

  const addPartner = useCallback(
    (partner: CommunityPartner) => {
      enqueueAndApply({ type: 'add_partner', payload: { partner } }, (prev) => ({
        ...prev,
        partners: [partner, ...prev.partners],
      }));
      pushNotification({
        title: 'Mitra Kemitraan Baru Terdaftar',
        message: `${partner.name} (${partner.category}) bergabung dalam jejaring SDG 17 KOMPOS.`,
        category: 'komunitas',
        severity: 'success',
      });
    },
    [enqueueAndApply, pushNotification]
  );

  const toggleSimulatedOffline = useCallback(() => {
    setSimulatedOffline((prev) => {
      const next = !prev;
      pushNotification({
        title: next ? 'Simulasi Mode Offline Diaktifkan' : 'Kembali ke Mode Online',
        message: next
          ? 'Seluruh aksi lapangan disimpan ke memori lokal hingga koneksi pulih.'
          : 'Koneksi aktif kembali. Sinkronisasi cloud otomatis dijalankan.',
        category: 'sinkronisasi',
        severity: next ? 'warning' : 'success',
        offlineCapable: true,
      });
      return next;
    });
  }, [pushNotification]);

  return {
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
  };
}
