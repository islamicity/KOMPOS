import type { LanguageCode } from '../types/kompos';

export interface TranslationBundle {
  brandTitle: string;
  brandSubtitle: string;
  nav: {
    overview: string;
    iot: string;
    scanner: string;
    calendar: string;
    marketplace: string;
    analytics: string;
    community: string;
    sdgs: string;
    reports: string;
    assistant: string;
  };
  actions: {
    logHarvest: string;
    scanAi: string;
    syncNow: string;
    installApp: string;
    voiceRead: string;
    voiceStop: string;
    exportPdf: string;
    exportCsv: string;
    downloadGuide: string;
  };
  accessibility: {
    language: string;
    darkMode: string;
    lightMode: string;
    largeFont: string;
    highContrast: string;
    lowData: string;
    offlineTest: string;
    onlineLabel: string;
    offlineLabel: string;
    queuedItems: string;
  };
  overview: {
    heroTitle: string;
    heroDesc: string;
    pillarsTitle: string;
    architectureTitle: string;
  };
  offlineManual: {
    title: string;
    content: string;
  };
}

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  id: 'Bahasa Indonesia',
  en: 'English',
  jv: 'Basa Jawa',
  su: 'Basa Sunda',
};

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  id: {
    brandTitle: 'KOMPOS',
    brandSubtitle: 'Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera',
    nav: {
      overview: 'Beranda & Arsitektur',
      iot: 'Lahan, IoT & Cuaca',
      scanner: 'Pemindai AI & Panduan',
      calendar: 'Kalender & Kalkulator',
      marketplace: 'Marketplace & Harga',
      analytics: 'Analitik & Ekspor',
      community: 'Forum & Galeri',
      sdgs: 'Dampak SDGs & K3',
      reports: 'Proposal & PDF',
      assistant: 'Asisten Cerdas',
    },
    actions: {
      logHarvest: 'Catat Panen',
      scanAi: 'Pindai Tanaman',
      syncNow: 'Sinkron Cloud',
      installApp: 'Pasang Aplikasi',
      voiceRead: 'Bacakan Suara',
      voiceStop: 'Hentikan Suara',
      exportPdf: 'Ekspor PDF',
      exportCsv: 'Ekspor CSV',
      downloadGuide: 'Unduh Panduan Offline',
    },
    accessibility: {
      language: 'Bahasa',
      darkMode: 'Mode Gelap',
      lightMode: 'Mode Terang',
      largeFont: 'Font Besar Lapangan',
      highContrast: 'Kontras Tinggi',
      lowData: 'Hemat Data',
      offlineTest: 'Simulasi Offline',
      onlineLabel: 'Terhubung Cloud',
      offlineLabel: 'Mode Offline Aktif',
      queuedItems: 'antrean sinkron',
    },
    overview: {
      heroTitle: 'Infrastruktur Pertanian Cerdas & Koperasi Terpadu Satu Pintu',
      heroDesc:
        'Menggabungkan sensor IoT irigasi tetes, ekonomi sirkular kompos mandiri, analisis kesehatan tanaman berbasis AI, dan marketplace koperasi transparan untuk kesejahteraan petani.',
      pillarsTitle: 'Empat Pilar Operasional KOMPOS',
      architectureTitle: 'Draf Arsitektur Sistem Platform & Dokumen Koperasi',
    },
    offlineManual: {
      title: 'PANDUAN LAPANGAN OFFLINE KOMPOS (BAHASA INDONESIA)',
      content: `PANDUAN BERKEBUN & OTOMATISASI LAPANGAN KOMPOS
1. KALIBRASI KELEMBAPAN TANAH:
   - Sayuran daun (Pakcoy, Selada): jaga kelembapan tanah 55% - 70%.
   - Tanaman buah (Cabai, Tomat): jaga kelembapan 50% - 65%, kurangi air saat pematangan buah.
2. IRIGASI TETES & FERTIGASI:
   - Siram pada pukul 06:00 - 08:00 atau 16:30 - 17:30 untuk meminimalkan penguapan.
   - Bersihkan filter selang drip setiap 14 hari bila menggunakan Pupuk Organik Cair (POC).
3. KOMPOSTING MANDIRI SIRKULAR:
   - Campurkan 2 bagian limbah hijau (sisa sayuran/gulma) dengan 1 bagian limbah cokelat (sekam/daun kering).
   - Balik tumpukan setiap 4 hari dan jaga suhu inti 50-58°C agar patogen mati.
4. MODE OFFLINE APLIKASI:
   - Semua pencatatan panen, pertumbuhan, dan perubahan jadwal tersimpan otomatis di memori perangkat dan akan disinkronkan saat sinyal kembali.`,
    },
  },
  en: {
    brandTitle: 'KOMPOS',
    brandSubtitle: 'Healthy & Prosperous Automated Farmers Community',
    nav: {
      overview: 'Home & Blueprint',
      iot: 'Plots, IoT & Weather',
      scanner: 'AI Scanner & Guide',
      calendar: 'Calendar & Calculator',
      marketplace: 'Market & Prices',
      analytics: 'Analytics & Export',
      community: 'Forum & Gallery',
      sdgs: 'SDGs & Health',
      reports: 'Proposal & PDF',
      assistant: 'Smart Assistant',
    },
    actions: {
      logHarvest: 'Log Harvest',
      scanAi: 'Scan Plant',
      syncNow: 'Sync Cloud',
      installApp: 'Install App',
      voiceRead: 'Read Aloud',
      voiceStop: 'Stop Voice',
      exportPdf: 'Export PDF',
      exportCsv: 'Export CSV',
      downloadGuide: 'Download Offline Guide',
    },
    accessibility: {
      language: 'Language',
      darkMode: 'Dark Mode',
      lightMode: 'Light Mode',
      largeFont: 'Large Field Font',
      highContrast: 'High Contrast',
      lowData: 'Data Saver',
      offlineTest: 'Simulate Offline',
      onlineLabel: 'Cloud Connected',
      offlineLabel: 'Offline Mode Active',
      queuedItems: 'pending sync',
    },
    overview: {
      heroTitle: 'Smart Cooperative Agriculture & Automated Community Infrastructure',
      heroDesc:
        'Uniting affordable IoT drip irrigation, circular self-composting, AI plant & harvest diagnostics, and transparent direct-to-market cooperative trading.',
      pillarsTitle: 'Four Operational Pillars of KOMPOS',
      architectureTitle: 'Platform System Architecture & Cooperative Blueprint',
    },
    offlineManual: {
      title: 'KOMPOS OFFLINE FIELD MANUAL (ENGLISH)',
      content: `KOMPOS SMART FARMING & AUTOMATION FIELD GUIDE
1. SOIL MOISTURE TARGETS:
   - Leafy greens (Pakcoy, Lettuce): maintain 55% - 70% soil moisture.
   - Fruiting crops (Chili, Tomato): maintain 50% - 65%, taper water slightly during ripening.
2. DRIP IRRIGATION & FERTIGATION:
   - Irrigate early morning (06:00-08:00) or late afternoon (16:30-17:30) to minimize evaporation.
   - Flush drip disk filters every 14 days when injecting liquid organic fertilizer.
3. CIRCULAR COMPOSTING:
   - Combine 2 parts green nitrogen waste with 1 part brown carbon material (rice husks/dry leaves).
   - Turn pile every 4 days and keep core temperature between 50-58°C.
4. OFFLINE SYNC:
   - Harvest logs and schedule updates queue safely in local storage and auto-sync when connectivity returns.`,
    },
  },
  jv: {
    brandTitle: 'KOMPOS',
    brandSubtitle: 'Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera',
    nav: {
      overview: 'Ngarep & Arsitektur',
      iot: 'Lahan, IoT & Cuaca',
      scanner: 'Pindai AI & Panduan',
      calendar: 'Kalender & Pupuk',
      marketplace: 'Pasar & Rega',
      analytics: 'Analitik & Ekspor',
      community: 'Rembug & Galeri',
      sdgs: 'Dampak SDGs & K3',
      reports: 'Proposal & PDF',
      assistant: 'Asisten Pinter',
    },
    actions: {
      logHarvest: 'Cathet Panen',
      scanAi: 'Pindai Wit',
      syncNow: 'Sinkron Cloud',
      installApp: 'Pasang Aplikasi',
      voiceRead: 'Wacakna Swara',
      voiceStop: 'Mandheg Swara',
      exportPdf: 'Ekspor PDF',
      exportCsv: 'Ekspor CSV',
      downloadGuide: 'Undhuh Panduan Offline',
    },
    accessibility: {
      language: 'Basa',
      darkMode: 'Mode Peteng',
      lightMode: 'Mode Padhang',
      largeFont: 'Tulisan Gedhe',
      highContrast: 'Kontras Dhuwur',
      lowData: 'Irit Kuota',
      offlineTest: 'Coba Offline',
      onlineLabel: 'Nyambung Cloud',
      offlineLabel: 'Mode Offline Aktif',
      queuedItems: 'antrean sinkron',
    },
    overview: {
      heroTitle: 'Infrastruktur Tani Pinter & Koperasi Terpadu Saklawase',
      heroDesc:
        'Nggabungake sensor IoT siram tetes otomatis, kompos mandiri, pindai AI kasarasan tanduran, lan pasar koperasi sing adil kanggo petani.',
      pillarsTitle: 'Papat Pilar Operasional KOMPOS',
      architectureTitle: 'Rancangan Arsitektur Sistem & Dokumen Koperasi',
    },
    offlineManual: {
      title: 'PANDUAN LAPANGAN OFFLINE KOMPOS (BASA JAWA)',
      content: `PANDUAN TANDUR LAN OTOMATISASI KOMPOS
1. UKURAN TELES LEMAH:
   - Tanduran godhong (Sawi, Selada): jaga kelembapan lemah 55% - 70%.
   - Tanduran woh (Lombok, Tomat): jaga 50% - 65%.
2. SIRAM TETES OTOMATIS:
   - Siram esuk jam 06:00 - 08:00 utawa sore jam 16:30 supaya ora gampang nguap.
   - Resiki saringan selang tetes saben 2 minggu yen nganggo pupuk cair organik.
3. GAWE KOMPOS MANDIRI:
   - Campur 2 bagean sampah ijo karo 1 bagean sekam utawa godhong garing.
   - Walik tumpukan saben 4 dina.
4. MODE OFFLINE:
   - Cathetan panen tetep kesimpen ing HP sanajan ora ana sinyal lan otomatis dikirim yen sinyal bali.`,
    },
  },
  su: {
    brandTitle: 'KOMPOS',
    brandSubtitle: 'Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera',
    nav: {
      overview: 'Tepas & Arsitéktur',
      iot: 'Lahan, IoT & Cuaca',
      scanner: 'Pindai AI & Pituduh',
      calendar: 'Kalénder & Pupuk',
      marketplace: 'Pasar & Harga',
      analytics: 'Analitik & Ékspor',
      community: 'Sawala & Galéri',
      sdgs: 'Dampak SDGs & K3',
      reports: 'Proposal & PDF',
      assistant: 'Asistén Pinter',
    },
    actions: {
      logHarvest: 'Catet Panén',
      scanAi: 'Pindai Pepelakan',
      syncNow: 'Sinkron Cloud',
      installApp: 'Pasang Aplikasi',
      voiceRead: 'Bacakéun Sora',
      voiceStop: 'Eureunkeun Sora',
      exportPdf: 'Ékspor PDF',
      exportCsv: 'Ékspor CSV',
      downloadGuide: 'Unduh Pituduh Offline',
    },
    accessibility: {
      language: 'Basa',
      darkMode: 'Mode Poék',
      lightMode: 'Mode Caang',
      largeFont: 'Huruf Gedé',
      highContrast: 'Kontras Luhur',
      lowData: 'Hémat Data',
      offlineTest: 'Simulasi Offline',
      onlineLabel: 'Nyambung Cloud',
      offlineLabel: 'Mode Offline Aktif',
      queuedItems: 'antrean sinkron',
    },
    overview: {
      heroTitle: 'Infrastruktur Tani Pinter & Koperasi Terpadu Sahiji Panto',
      heroDesc:
        'Ngahijikeun sénsor IoT irigasi keclak, daur ulang kompos mandiri, pamariksaan AI kaséhatan pepelakan, sareng pasar koperasi nu transparan.',
      pillarsTitle: 'Opat Pilar Operasional KOMPOS',
      architectureTitle: 'Draf Arsitéktur Sistem Platform & Dokumén Koperasi',
    },
    offlineManual: {
      title: 'PITUDUH LAPANGAN OFFLINE KOMPOS (BASA SUNDA)',
      content: `PITUDUH MELAK SAREng OTOMATISASI KOMPOS
1. KASEUEURAN TANEUH:
   - Sayuran daun (Pakcoy, Salada): jaga kaseueuran taneuh 55% - 70%.
   - Pepelakan buah (Cabé, Tomat): jaga 50% - 65%.
2. IRIGASI KECLAK OTOMATIS:
   - Siram isuk-isuk tabuh 06:00 - 08:00 atanapi soré tabuh 16:30.
   - Bersihan saringan selang unggal 14 dinten upami nganggo pupuk cair organik.
3. NGADAMEL KOMPOS MANDIRI:
   - Campurkeun 2 bagian runtah héjo sareng 1 bagian huut atanapi daun garing.
   - Balikkeun tumpukan unggal 4 dinten.
4. MODE OFFLINE:
   - Sadaya catetan panén disimpen aman dina alat anjeun sarta otomatis sinkron nalika jaringan nyambung deui.`,
    },
  },
};
