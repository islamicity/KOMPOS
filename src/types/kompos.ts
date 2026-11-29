export type LanguageCode = 'id' | 'en' | 'jv' | 'su';

export type NavSection =
  | 'overview'
  | 'iot'
  | 'scanner'
  | 'calendar'
  | 'marketplace'
  | 'analytics'
  | 'community';

export interface GrowthLog {
  id: string;
  date: string;
  heightCm: number;
  leafCount: number;
  healthIndex: number; // 0 - 100
  note: string;
  recordedBy: string;
  photoUrl?: string;
}

export interface HarvestRecord {
  id: string;
  plotId: string;
  plotName: string;
  commodity: string;
  weightKg: number;
  grade: 'Grade A' | 'Grade B' | 'Grade C';
  date: string;
  revenueIdr: number;
  photoUrl?: string;
  aiNotes?: string;
  farmerName: string;
}

export interface SharedMember {
  id: string;
  name: string;
  role: 'Pemantau' | 'Agronom' | 'Operator Irigasi';
  location: string;
}

export interface FarmPlot {
  id: string;
  name: string;
  owner: string;
  location: string;
  areaSqm: number;
  commodity: string;
  phase: 'Persemaian' | 'Vegetatif' | 'Generatif' | 'Siap Panen';
  soilMoisturePct: number;
  moistureThresholdPct: number;
  microTempC: number;
  airHumidityPct: number;
  soilPh: number;
  ecNutrientMs: number;
  dripIrrigationOn: boolean;
  fertigationOn: boolean;
  compostRatioPct: number;
  waterSavedLiters: number;
  lastUpdated: string;
  sharedWith: SharedMember[];
  growthLogs: GrowthLog[];
}

export interface MarketPriceItem {
  id: string;
  commodity: string;
  unit: string;
  priceIdr: number;
  previousPriceIdr: number;
  changePct: number;
  marketCenter: string;
  updatedAt: string;
}

export interface MarketplaceProduct {
  id: string;
  title: string;
  category: 'Hasil Panen' | 'Kompos & Media' | 'Sarana IoT & Bibit';
  sellerName: string;
  originPlot: string;
  priceIdr: number;
  unit: string;
  stock: number;
  grade: string;
  farmerSharePct: number;
  coopFeePct: number;
  socialFundPct: number;
  imageUrl: string;
  description: string;
}

export type OrderStatus =
  | 'Menunggu Pembayaran'
  | 'Diproses Koperasi'
  | 'Dalam Pengiriman'
  | 'Selesai';

export interface MarketplaceOrder {
  id: string;
  productId: string;
  productTitle: string;
  quantity: number;
  totalIdr: number;
  paymentMethod: 'QRIS Koperasi' | 'Virtual Account' | 'Saldo Anggota KOMPOS';
  status: OrderStatus;
  buyerName: string;
  createdAt: string;
  updatedAt: string;
  distributionEfficiencyPct: number;
}

export interface CareTask {
  id: string;
  plotId: string;
  plotName: string;
  title: string;
  type: 'Penyiraman' | 'Pemupukan' | 'Kompos' | 'Inspeksi';
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  dosageNote: string;
  weatherAdjusted: boolean;
  completed: boolean;
}

export interface ForumReply {
  id: string;
  author: string;
  role: string;
  content: string;
  createdAt: string;
}

export interface ForumPost {
  id: string;
  author: string;
  location: string;
  topic: 'Hama & Penyakit' | 'Irigasi & IoT' | 'Kompos Organik' | 'Pemula';
  title: string;
  body: string;
  likes: number;
  createdAt: string;
  replies: ForumReply[];
}

export interface WeatherForecast {
  locationName: string;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  rainProbabilityPct: number;
  conditionLabel: string;
  extremeAlert: string | null;
  irrigationAdvice: string;
  fetchedAt: string;
  source: 'live' | 'cached';
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: 'cuaca' | 'irigasi' | 'harga' | 'pesanan' | 'komunitas' | 'sinkronisasi';
  severity: 'info' | 'warning' | 'critical' | 'success';
  timestamp: string;
  read: boolean;
  offlineCapable?: boolean;
}

export interface OfflineMutation {
  id: string;
  type:
    | 'toggle_irrigation'
    | 'toggle_fertigation'
    | 'update_threshold'
    | 'add_growth_log'
    | 'add_harvest'
    | 'share_plot'
    | 'add_task'
    | 'toggle_task'
    | 'create_order'
    | 'advance_order'
    | 'add_post'
    | 'add_reply';
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface KomposCloudState {
  plots: FarmPlot[];
  harvests: HarvestRecord[];
  products: MarketplaceProduct[];
  orders: MarketplaceOrder[];
  tasks: CareTask[];
  posts: ForumPost[];
  lastSyncedAt: string;
}

export interface AiPhotoAnalysisResult {
  mode: 'health' | 'harvest';
  status: 'Sehat Optimal' | 'Perlu Perhatian' | 'Kritis / Terinfeksi' | 'Layak Pasar Premium';
  grade: string;
  confidencePct: number;
  summary: string;
  issuesDetected: string[];
  immediateActions: string[];
  fertilizerAdvice: string;
  shelfLifeOrRecovery: string;
}

export interface AiCareGuideResult {
  cropName: string;
  level: 'pemula' | 'lapangan';
  dailyWateringSchedule: string;
  fertilizerPlan: string;
  weatherAdjustmentNote: string;
  steps: {
    stepNumber: number;
    title: string;
    instruction: string;
    timing: string;
  }[];
  warningSigns: string[];
}
