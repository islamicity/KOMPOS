import { jsPDF } from 'jspdf';
import type {
  BudgetLineItem,
  CommunityPartner,
  DevelopmentStage,
  FarmFinanceEntry,
  FarmPlot,
  HarvestRecord,
  LanguageCode,
  MarketplaceOrder,
  SdgFeatureItem,
} from '../types/kompos';
import { TRANSLATIONS } from '../i18n/translations';

export function exportProductivityCsv(
  plots: FarmPlot[],
  harvests: HarvestRecord[],
  orders: MarketplaceOrder[]
): void {
  const rows: string[] = [
    'Tipe,Tanggal,Nama Lahan/Produk,Komoditas/Status,Nilai/Berat,Satuan,Catatan',
  ];

  plots.forEach((p) => {
    rows.push(
      `Plot IoT,${p.lastUpdated.slice(0, 10)},"${p.name}","${p.commodity}",${p.soilMoisturePct},% Kelembapan,"Suhu ${p.microTempC}C | Hemat Air ${p.waterSavedLiters}L"`
    );
  });

  harvests.forEach((h) => {
    rows.push(
      `Panen,${h.date},"${h.plotName}","${h.commodity} (${h.grade})",${h.weightKg},kg,"Pendapatan Rp ${h.revenueIdr}"`
    );
  });

  orders.forEach((o) => {
    rows.push(
      `Pesanan,${o.updatedAt.slice(0, 10)},"${o.productTitle}","${o.status}",${o.totalIdr},IDR,"Efisiensi Distribusi ${o.distributionEfficiencyPct}%"`
    );
  });

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-kompos-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportProductivityPdf(
  period: 'Harian' | 'Mingguan' | 'Bulanan',
  plots: FarmPlot[],
  harvests: HarvestRecord[],
  orders: MarketplaceOrder[]
): void {
  const doc = new jsPDF();
  const today = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  doc.setFontSize(16);
  doc.text(`LAPORAN PRODUKTIVITAS KOPERASI KOMPOS (${period.toUpperCase()})`, 14, 18);
  doc.setFontSize(10);
  doc.text(`Tanggal Cetak: ${today}`, 14, 25);
  doc.text('Komunitas Masyarakat Petani Otomatisasi Sejahtera', 14, 30);

  let y = 40;
  doc.setFontSize(12);
  doc.text('1. Ringkasan Lahan & Sensor IoT', 14, y);
  y += 7;
  doc.setFontSize(9.5);

  plots.forEach((p, idx) => {
    const line = `${idx + 1}. ${p.name} (${p.commodity}) - Kelembapan: ${p.soilMoisturePct}% | Suhu: ${p.microTempC}C | Hemat Air: ${p.waterSavedLiters} L`;
    doc.text(line, 14, y, { maxWidth: 182 });
    y += 7;
  });

  y += 5;
  doc.setFontSize(12);
  doc.text('2. Laporan Progres Hasil Panen', 14, y);
  y += 7;
  doc.setFontSize(9.5);

  harvests.slice(0, 10).forEach((h, idx) => {
    const line = `${idx + 1}. [${h.date}] ${h.commodity} - ${h.weightKg} kg (${h.grade}) - Rp ${h.revenueIdr.toLocaleString('id-ID')} (${h.farmerName})`;
    doc.text(line, 14, y, { maxWidth: 182 });
    y += 7;
    if (y > 265) {
      doc.addPage();
      y = 20;
    }
  });

  y += 5;
  doc.setFontSize(12);
  doc.text('3. Distribusi & Transaksi Marketplace Koperasi', 14, y);
  y += 7;
  doc.setFontSize(9.5);

  orders.slice(0, 8).forEach((o, idx) => {
    const line = `${idx + 1}. ${o.id} | ${o.productTitle} x${o.quantity} | Status: ${o.status} | Efisiensi: ${o.distributionEfficiencyPct}%`;
    doc.text(line, 14, y, { maxWidth: 182 });
    y += 7;
    if (y > 275) {
      doc.addPage();
      y = 20;
    }
  });

  doc.save(`laporan-${period.toLowerCase()}-kompos-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportArchitectureBlueprintPdf(): void {
  const doc = new jsPDF();
  doc.setFontSize(15);
  doc.text('DRAF ARSITEKTUR SISTEM & PROPOSAL PROGRAM KOMPOS', 14, 18);
  doc.setFontSize(10);
  doc.text('Komunitas Masyarakat Petani Otomatisasi Sejahtera', 14, 25);

  const sections = [
    {
      heading: 'A. Empat Pilar Operasional',
      lines: [
        '1. Integrasi Otomatisasi Terjangkau: Sensor IoT tanah, irigasi tetes otomatis, fertigasi terukur, kontrol iklim mikro.',
        '2. Efisiensi & Daur Ulang Sumber Daya: Komposting mandiri, pakan & bioflok terintegrasi, optimalisasi media tanam.',
        '3. Kemandirian Finansial & Akses Pasar: Pemangkasan rantai pasok melalui marketplace satu pintu & pembayaran digital.',
        '4. Pengembangan Skala Komunitas: Pertukaran ilmu teknis, berbagi akses pemantauan kebun, standarisasi mutu panen.',
      ],
    },
    {
      heading: 'B. Arsitektur Lapisan Sistem Digital (4-Layer)',
      lines: [
        '1. Lapisan Edge & IoT Lapangan: Node sensor kelembapan, suhu, EC/pH, katup solenoid 12V dengan penyangga lokal.',
        '2. Lapisan Klien Offline-First (PWA Web & Mobile): Cache lokal + antrean sinkronisasi otomatis + aksesibilitas suara.',
        '3. Lapisan Layanan Cloud & API: Sinkronisasi harga pasar, API cuaca real-time, pelaporan panen, & manajemen koperasi.',
        '4. Lapisan Kecerdasan AI (Gemini Vision & Agronomi): Pemindaian penyakit daun, grading hasil panen, panduan personal.',
      ],
    },
  ];

  let y = 38;
  sections.forEach((sec) => {
    doc.setFontSize(12);
    doc.text(sec.heading, 14, y);
    y += 7;
    doc.setFontSize(9.5);
    sec.lines.forEach((l) => {
      const split = doc.splitTextToSize(l, 180) as string[];
      doc.text(split, 14, y);
      y += split.length * 5.5 + 2;
    });
    y += 4;
  });

  doc.save('blueprint-arsitektur-kompos.pdf');
}

export function exportFinanceCsv(entries: FarmFinanceEntry[]): void {
  const rows: string[] = ['Tanggal,Jenis,Kategori,Lahan,Keterangan,Nominal (IDR)'];
  entries.forEach((e) => {
    const signed = e.type === 'Pengeluaran' ? -e.amountIdr : e.amountIdr;
    rows.push(
      `${e.date},${e.type},"${e.category}","${e.plotName}","${e.description.replace(/"/g, '""')}",${signed}`
    );
  });
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `keuangan-usaha-tani-kompos-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildSdgRoadmap(
  stage: DevelopmentStage,
  commodity: string,
  region: string
): { phase: string; sdgs: string; focus: string; deliverables: string }[] {
  const targetArea = region.trim() || 'Desa Mitra KOMPOS';
  if (stage === 'Ideasi') {
    return [
      {
        phase: 'Fase 1 · Validasi Masalah (Bulan 1–2)',
        sdgs: 'SDG 1, 2, 12',
        focus: `Pemetaan biaya input & pascapanen ${commodity} di ${targetArea}`,
        deliverables:
          'Wawancara minimal 25 petani (termasuk petani perempuan & pemuda), audit limbah organik untuk bahan kompos, dan validasi kebutuhan buku untung-rugi sederhana.',
      },
      {
        phase: 'Fase 2 · Desain Inklusif & K3 (Bulan 3–4)',
        sdgs: 'SDG 3, 5, 10',
        focus: 'Purwarupa ringan ramah literasi digital & protokol sehat kerja',
        deliverables:
          'Uji tampilan font besar, mode hemat data, bahasa daerah, panduan suara, serta penyusunan checklist APD bersama Puskesmas setempat.',
      },
      {
        phase: 'Fase 3 · Pilot Mini & Proposal Kemitraan (Bulan 5–6)',
        sdgs: 'SDG 9, 17',
        focus: 'Proposal CSR/hibah berbasis indikator dampak terukur',
        deliverables:
          'Penetapan 3 demplot sensor kelembapan terjangkau dan penandatanganan dukungan awal penyuluh pertanian serta offtaker lokal.',
      },
    ];
  }
  if (stage === 'Prototipe') {
    return [
      {
        phase: 'Fase 1 · Uji Fungsi Lapangan Terbatas (Bulan 1–2)',
        sdgs: 'SDG 2, 6, 9, 12',
        focus: `Integrasi kalkulator kompos & sensor pada ${commodity}`,
        deliverables:
          'Kalibrasi ambang kelembapan tanah irigasi tetes di 3–5 lahan contoh, pencatatan limbah organik terolah (kg), serta pengujian sinkronisasi offline saat sinyal lemah.',
      },
      {
        phase: 'Fase 2 · Aktivasi Sehat & Ekonomi Koperasi (Bulan 3–4)',
        sdgs: 'SDG 1, 3, 8',
        focus: 'Kepatuhan APD rutin, buku untung-rugi, & uji transaksi pasar',
        deliverables: `Integrasi direktori Posyandu/Puskesmas di wilayah ${targetArea}, pencatatan margin bersih petani secara transparan, dan pelatihan literasi keuangan untuk KWT.`,
      },
      {
        phase: 'Fase 3 · Evaluasi Dampak & Kesiapan Skala (Bulan 5–6)',
        sdgs: 'SDG 5, 13, 17',
        focus: 'Laporan metrik bukti untuk perluasan desa & pendanaan',
        deliverables:
          'Kompilasi data penghematan air (%), penurunan pupuk kimia, adopsi peringatan cuaca ekstrem, serta umpan balik aksesibilitas pengguna.',
      },
    ];
  }
  return [
    {
      phase: 'Fase 1 · Standardisasi & Pengukuran Dampak (Bulan 1–3)',
      sdgs: 'SDG 1, 2, 6, 12',
      focus: `Skalasi klaster ${commodity} di ${targetArea}`,
      deliverables:
        'Audit berkala produktivitas panen (kg/m²), rasio kompos organik >= 75%, pengurangan food loss pascapanen, dan perbandingan pendapatan sebelum-sesudah bergabung KOMPOS.',
    },
    {
      phase: 'Fase 2 · Program Petani Sehat & Adaptasi Iklim (Bulan 4–6)',
      sdgs: 'SDG 3, 13, 15',
      focus: 'Monitoring K3 rutin & kesehatan tanah jangka panjang',
      deliverables:
        'Jadwal cek kesehatan berkala bersama Puskesmas, target kepatuhan APD >= 90%, pemetaan pH tanah lintas musim, dan respon cepat peringatan cuaca ekstrem.',
    },
    {
      phase: 'Fase 3 · Replikasi Kemitraan Lintas Wilayah (Bulan 7–12)',
      sdgs: 'SDG 5, 8, 10, 17',
      focus: 'Kemandirian koperasi, akses modal mikro & regenerasi petani muda',
      deliverables:
        'Kemitraan kontrak jangka panjang dengan offtaker, skema pembiayaan mikro ramah petani perempuan, dan publikasi laporan keberlanjutan tahunan berbasis PDF/CSV.',
    },
  ];
}

export type ProposalDocumentPurpose =
  | 'Proposal Pendanaan / CSR'
  | 'Proposal Hibah Inovasi Tani'
  | 'Laporan Rapat Anggota Koperasi'
  | 'Laporan Keuangan & Dampak Bulanan';

export interface SdgFinancePdfOptions {
  groupName: string;
  proposalTitle?: string;
  recipientName?: string;
  executiveSummary?: string;
  documentPurpose: ProposalDocumentPurpose;
  periodLabel: string;
  stage: DevelopmentStage;
  commodity: string;
  region: string;
  chairpersonName?: string;
  treasurerName?: string;
  includeCoverPage?: boolean;
  includeBudgetPlan?: boolean;
  budgetItems?: BudgetLineItem[];
  includeSdgMatrix: boolean;
  includeFinanceDetail: boolean;
  includeHealthK3: boolean;
  includeRoadmapFeatures: boolean;
  includePartners: boolean;
  plots: FarmPlot[];
  harvests: HarvestRecord[];
  financeEntries: FarmFinanceEntry[];
  safetyCheckedCount: number;
  safetyTotalCount: number;
  hydrationCountToday: number;
  lastRestBreakAt: string | null;
  safetyItems: { label: string; category: string; checked: boolean }[];
  roadmapPhases: { phase: string; focus: string; deliverables: string; sdgs: string }[];
  features: SdgFeatureItem[];
  partners: CommunityPartner[];
  lowDataMode: boolean;
}

function formatIdr(amount: number, showSign = false): string {
  const abs = Math.abs(Math.round(amount)).toLocaleString('id-ID');
  if (showSign) {
    return `${amount >= 0 ? '+' : '-'}Rp ${abs}`;
  }
  return amount < 0 ? `-Rp ${abs}` : `Rp ${abs}`;
}

export function exportSdgFinanceReportPdf(opts: SdgFinancePdfOptions): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentW = pageW - marginX * 2;
  const bottomLimit = pageH - 18;
  const today = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const docTitle =
    opts.proposalTitle?.trim() || 'Ringkasan Dampak SDGs & Keuangan Kelompok Tani';
  const groupTitle =
    opts.groupName?.trim() ||
    'KOMPOS — Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera';
  const budgetList = opts.budgetItems || [];
  const totalBudget = budgetList.reduce(
    (acc, item) => acc + Math.max(0, item.quantity) * Math.max(0, item.unitCostIdr),
    0
  );

  const totalWaterSaved = opts.plots.reduce((acc, p) => acc + p.waterSavedLiters, 0);
  const totalHarvestKg = opts.harvests.reduce((acc, h) => acc + h.weightKg, 0);
  const avgCompostPct = opts.plots.length
    ? Math.round(opts.plots.reduce((acc, p) => acc + p.compostRatioPct, 0) / opts.plots.length)
    : 0;
  const safetyPct = opts.safetyTotalCount
    ? Math.round((opts.safetyCheckedCount / opts.safetyTotalCount) * 100)
    : 0;

  const totalIncome = opts.financeEntries
    .filter((e) => e.type === 'Pemasukan')
    .reduce((acc, e) => acc + e.amountIdr, 0);
  const totalExpense = opts.financeEntries
    .filter((e) => e.type === 'Pengeluaran')
    .reduce((acc, e) => acc + e.amountIdr, 0);
  const netProfit = totalIncome - totalExpense;
  const marginPct = totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : 0;

  const hasCover = Boolean(opts.includeCoverPage);
  let y = 0;

  // Optional Formal Cover Page for Grant / CSR Proposals
  if (hasCover) {
    doc.setFillColor(15, 81, 50); // rich institutional forest emerald
    doc.rect(0, 0, pageW, 118, 'F');
    doc.setFillColor(21, 128, 61);
    doc.rect(0, 112, pageW, 6, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(187, 247, 208);
    doc.text('KOMPOS  ·  SEHAT SEJAHTERA', marginX, 24);

    doc.setDrawColor(134, 239, 172);
    doc.setLineWidth(0.35);
    doc.line(marginX, 28.5, marginX + 52, 28.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(220, 252, 231);
    doc.text(`${opts.documentPurpose.toUpperCase()}  |  ${opts.periodLabel.toUpperCase()}`, marginX, 46);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    const titleLines = doc.splitTextToSize(docTitle, contentW) as string[];
    doc.text(titleLines.slice(0, 4), marginX, 60);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(209, 250, 229);
    doc.text(groupTitle, marginX, 98, { maxWidth: contentW });

    // Metadata grid on white lower canvas
    let cy = 136;
    if (opts.recipientName?.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('DISIAPKAN DAN DIAJUKAN KEPADA', marginX, cy);
      cy += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text(opts.recipientName.trim(), marginX, cy, { maxWidth: contentW });
      cy += 10;
      doc.setDrawColor(226, 232, 240);
      doc.line(marginX, cy, pageW - marginX, cy);
      cy += 12;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text('IKHTISAR KUANTITATIF PROGRAM & KEUANGAN', marginX, cy);
    cy += 6;

    const coverStats = [
      {
        label: opts.includeBudgetPlan && totalBudget > 0 ? 'TOTAL DANA DIAJUKAN (RAB)' : 'LABA BERSIH TERCATAT',
        value: opts.includeBudgetPlan && totalBudget > 0 ? formatIdr(totalBudget) : formatIdr(netProfit),
        sub:
          opts.includeBudgetPlan && totalBudget > 0
            ? `${budgetList.length} pos anggaran terverifikasi SDGs`
            : `Margin usaha tani ${marginPct}%`,
      },
      {
        label: 'LABA BERSIH & MARGIN TANI',
        value: formatIdr(netProfit),
        sub: `Pemasukan ${formatIdr(totalIncome)} (${marginPct}%)`,
      },
      {
        label: 'PRODUKTIVITAS & EFISIENSI AIR',
        value: `${totalHarvestKg.toFixed(1)} kg  /  ${totalWaterSaved.toLocaleString('id-ID')} L`,
        sub: `${opts.plots.length} lahan aktif · Media kompos ${avgCompostPct}%`,
      },
      {
        label: 'KESEHATAN K3 & KEMITRAAN',
        value: `${safetyPct}% APD  /  ${opts.partners.length} Mitra`,
        sub: `SDG 1, 2, 3, 5, 6, 8, 9, 10, 12, 13, 15 & 17`,
      },
    ];

    const cGap = 4;
    const cBoxW = (contentW - cGap) / 2;
    const cBoxH = 24;
    coverStats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = marginX + col * (cBoxW + cGap);
      const by = cy + row * (cBoxH + cGap);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.roundedRect(bx, by, cBoxW, cBoxH, 2, 2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(100, 116, 139);
      doc.text(st.label, bx + 4, by + 6.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(idx === 0 ? 21 : 15, idx === 0 ? 128 : 23, idx === 0 ? 61 : 42);
      doc.text(st.value, bx + 4, by + 14.2, { maxWidth: cBoxW - 8 });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(st.sub, bx + 4, by + 20, { maxWidth: cBoxW - 8 });
    });

    // Cover Footer Block
    const footY = pageH - 36;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.line(marginX, footY, pageW - marginX, footY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${opts.region}  ·  ${today}`, marginX, footY + 7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Tahap Pengembangan: ${opts.stage}  ·  Komoditas Utama: ${opts.commodity}  ·  Periode: ${opts.periodLabel}`,
      marginX,
      footY + 13,
      { maxWidth: contentW }
    );
    doc.text(
      `Penanggung Jawab: ${opts.chairpersonName?.trim() || 'Ketua Koperasi KOMPOS'} & ${opts.treasurerName?.trim() || 'Bendahara'}`,
      marginX,
      footY + 19
    );

    doc.addPage();
  }

  // Content Page 1 Header Banner
  doc.setFillColor(21, 128, 61);
  doc.rect(0, 0, pageW, 38, 'F');
  doc.setTextColor(236, 253, 245);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${opts.documentPurpose.toUpperCase()}  ·  PERIODE: ${opts.periodLabel.toUpperCase()}`, marginX, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(docTitle, marginX, 19.5, { maxWidth: contentW });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.text(groupTitle, marginX, 26.5, { maxWidth: contentW });

  doc.setFontSize(8);
  doc.setTextColor(209, 250, 229);
  doc.text(
    `Tahap: ${opts.stage}  |  Komoditas: ${opts.commodity}  |  Wilayah: ${opts.region}  |  Dicetak: ${today}`,
    marginX,
    33,
    { maxWidth: contentW }
  );

  doc.setTextColor(15, 23, 42);
  y = 46;

  const addNewPage = () => {
    doc.addPage();
    doc.setDrawColor(226, 232, 240);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(21, 128, 61);
    doc.text('KOMPOS · RINGKASAN DAMPAK SDGs & KEUANGAN KELOMPOK TANI', marginX, 11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(opts.periodLabel, pageW - marginX, 11, { align: 'right' });
    doc.line(marginX, 13.5, pageW - marginX, 13.5);
    doc.setTextColor(15, 23, 42);
    y = 20;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      addNewPage();
    }
  };

  let sectionNum = 1;
  const drawSectionTitle = (title: string, subtitle?: string) => {
    ensureSpace(subtitle ? 15 : 11);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(21, 128, 61);
    const numLabel = `${sectionNum}. `;
    doc.text(numLabel, marginX, y);
    const numW = doc.getTextWidth(numLabel);
    doc.setTextColor(15, 23, 42);
    doc.text(title, marginX + numW, y);
    sectionNum += 1;

    if (subtitle) {
      y += 4.3;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(subtitle, marginX, y, { maxWidth: contentW });
    }
    y += 2.5;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(marginX, y, pageW - marginX, y);
    y += 4.5;
    doc.setTextColor(15, 23, 42);
  };

  const drawKpiRow = (
    items: { label: string; value: string; note: string; accent?: boolean }[]
  ) => {
    const gap = 3;
    const boxW = (contentW - gap * (items.length - 1)) / items.length;
    const boxH = 19;
    ensureSpace(boxH + 4);

    items.forEach((item, idx) => {
      const x = marginX + idx * (boxW + gap);
      doc.setFillColor(item.accent ? 240 : 248, item.accent ? 253 : 250, item.accent ? 244 : 252);
      doc.setDrawColor(item.accent ? 187 : 226, item.accent ? 247 : 232, item.accent ? 208 : 240);
      doc.setLineWidth(0.25);
      doc.roundedRect(x, y, boxW, boxH, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(71, 85, 105);
      doc.text(item.label, x + 3, y + 5.2, { maxWidth: boxW - 6 });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(item.accent ? 21 : 15, item.accent ? 128 : 23, item.accent ? 61 : 42);
      doc.text(item.value, x + 3, y + 11.8, { maxWidth: boxW - 6 });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      doc.text(item.note, x + 3, y + 16.5, { maxWidth: boxW - 6 });
    });

    y += boxH + 5;
    doc.setTextColor(15, 23, 42);
  };

  const drawTable = (
    headers: string[],
    rows: string[][],
    colWidths: number[],
    aligns: ('left' | 'right')[]
  ) => {
    const padX = 2.4;
    const padY = 2.2;
    const lineH = 3.8;

    const renderHeader = () => {
      ensureSpace(10);
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.rect(marginX, y, contentW, 6.8, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);

      let cx = marginX;
      headers.forEach((h, i) => {
        const align = aligns[i] || 'left';
        const tx = align === 'right' ? cx + colWidths[i] - padX : cx + padX;
        doc.text(h, tx, y + 4.5, { align });
        cx += colWidths[i];
      });
      y += 6.8;
    };

    renderHeader();

    rows.forEach((row, rIdx) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      const wrappedCells = row.map((cell, i) => {
        const maxW = Math.max(8, colWidths[i] - padX * 2);
        return doc.splitTextToSize(cell || '-', maxW) as string[];
      });
      const maxLines = Math.max(1, ...wrappedCells.map((lines) => lines.length));
      const rowH = maxLines * lineH + padY * 2;

      if (y + rowH > bottomLimit) {
        addNewPage();
        renderHeader();
      }

      if (rIdx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(marginX, y + rowH, pageW - marginX, y + rowH);

      doc.setTextColor(30, 41, 59);
      let cx = marginX;
      wrappedCells.forEach((lines, i) => {
        const align = aligns[i] || 'left';
        const tx = align === 'right' ? cx + colWidths[i] - padX : cx + padX;
        lines.forEach((line, lIdx) => {
          doc.text(line, tx, y + padY + 2.9 + lIdx * lineH, { align });
        });
        cx += colWidths[i];
      });
      y += rowH;
    });

    y += 5;
  };

  // Optional Executive Narrative
  if (opts.executiveSummary?.trim()) {
    drawSectionTitle('Ringkasan Eksekutif');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(30, 41, 59);
    const summaryLines = doc.splitTextToSize(opts.executiveSummary.trim(), contentW) as string[];
    const needed = summaryLines.length * 4.2 + 4;
    ensureSpace(needed);
    doc.text(summaryLines, marginX, y);
    y += needed;
  }

  // Top Executive Snapshot KPIs
  drawKpiRow([
    {
      label: 'Laba Bersih Usaha Tani',
      value: formatIdr(netProfit),
      note: `Margin bersih ${marginPct}% (SDG 1 & 8)`,
      accent: true,
    },
    {
      label: 'Volume Panen Tercatat',
      value: `${totalHarvestKg.toFixed(1)} kg`,
      note: `${opts.plots.length} lahan aktif (SDG 2 & 9)`,
    },
    {
      label: 'Air Irigasi Dihemat',
      value: `${totalWaterSaved.toLocaleString('id-ID')} L`,
      note: `Media kompos ${avgCompostPct}% (SDG 6 & 12)`,
    },
    {
      label: 'Kepatuhan APD & K3',
      value: `${safetyPct}%`,
      note: `Hidrasi ${opts.hydrationCountToday}/8 gelas (SDG 3)`,
    },
  ]);

  // Section: SDGs Impact Matrix
  if (opts.includeSdgMatrix) {
    drawSectionTitle(
      'Matriks Ringkas Dampak SDGs',
      'Pemetaan keselarasan operasional platform KOMPOS terhadap sasaran Tujuan Pembangunan Berkelanjutan (SDGs).'
    );
    drawTable(
      ['Fokus SDGs', 'Peran bagi Kelompok Tani', 'Indikator Dampak Aktual'],
      [
        [
          'SDG 1 & 8\nEkonomi & Kesejahteraan',
          'Meningkatkan margin pendapatan dan keberlanjutan usaha tani lewat pasar langsung & buku kas transparan.',
          `Pemasukan ${formatIdr(totalIncome)}, biaya ${formatIdr(totalExpense)}, laba bersih ${formatIdr(netProfit)} (bagi hasil pasar 88% ke petani).`,
        ],
        [
          'SDG 2 & 9\nPangan & Inovasi',
          'Otomatisasi irigasi tetes & sensor kelembapan terjangkau untuk menekan gagal panen.',
          `${opts.plots.length} lahan IoT aktif dengan total hasil panen tervalidasi ${totalHarvestKg.toFixed(1)} kg.`,
        ],
        [
          'SDG 3\nKesehatan & K3 Petani',
          'Melindungi petani dari paparan pestisida, kelelahan panas, dan memudahkan akses faskes desa.',
          `Kepatuhan APD ${opts.safetyCheckedCount}/${opts.safetyTotalCount} (${safetyPct}%), hidrasi ${opts.hydrationCountToday}/8 gelas/hari.`,
        ],
        [
          'SDG 6, 12, 13 & 15\nLingkungan & Sirkular',
          'Pengolahan limbah organik menjadi kompos, efisiensi air bersih, dan peringatan dini cuaca.',
          `Rata-rata media kompos organik ${avgCompostPct}% & penghematan air irigasi ${totalWaterSaved.toLocaleString('id-ID')} L.`,
        ],
        [
          'SDG 5, 10 & 17\nInklusi & Kolaborasi',
          'Akses setara bagi petani perempuan, muda, & daerah minim sinyal serta jejaring kemitraan.',
          `${opts.partners.length} mitra aktif, dukungan 4 bahasa + panduan suara, mode hemat data ${opts.lowDataMode ? 'aktif' : 'tersedia'}.`,
        ],
      ],
      [42, 68, 72],
      ['left', 'left', 'left']
    );
  }

  // Section: Cooperative Financial Report
  if (opts.includeFinanceDetail) {
    drawSectionTitle(
      'Ringkasan Keuangan & Buku Kas Kelompok Tani (SDG 1 & 8)',
      'Laporan pemasukan, pengeluaran operasional/APD, komposisi kategori, dan rekomendasi alokasi hasil bersih.'
    );

    const positiveNet = Math.max(0, netProfit);
    drawKpiRow([
      {
        label: 'Total Pemasukan',
        value: formatIdr(totalIncome),
        note: `${opts.financeEntries.filter((e) => e.type === 'Pemasukan').length} transaksi masuk`,
        accent: true,
      },
      {
        label: 'Total Pengeluaran',
        value: formatIdr(totalExpense),
        note: `${opts.financeEntries.filter((e) => e.type === 'Pengeluaran').length} transaksi keluar`,
      },
      {
        label: 'Cadangan Modal 20%',
        value: formatIdr(positiveNet * 0.2),
        note: 'Bibit, kompos & perawatan IoT',
      },
      {
        label: 'Dana Darurat 10%',
        value: formatIdr(positiveNet * 0.1),
        note: 'Kesehatan K3 & cuaca ekstrem',
      },
    ]);

    // Compact Vector Cashflow Bar Visualization
    const maxFlow = Math.max(1, totalIncome, totalExpense, Math.abs(netProfit));
    const flowBars = [
      { label: 'Pemasukan', value: totalIncome, rgb: [21, 128, 61] as [number, number, number] },
      { label: 'Pengeluaran', value: totalExpense, rgb: [100, 116, 139] as [number, number, number] },
      {
        label: 'Laba Bersih',
        value: Math.max(0, netProfit),
        rgb: [15, 118, 110] as [number, number, number],
      },
    ];
    ensureSpace(26);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(marginX, y, contentW, 22, 1.5, 1.5, 'FD');
    flowBars.forEach((bar, idx) => {
      const by = y + 4.2 + idx * 5.8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(51, 65, 85);
      doc.text(bar.label, marginX + 3, by + 2.6);

      const trackX = marginX + 30;
      const trackW = contentW - 68;
      doc.setFillColor(226, 232, 240);
      doc.roundedRect(trackX, by, trackW, 3.2, 0.8, 0.8, 'F');
      const fillW = Math.max(2, (bar.value / maxFlow) * trackW);
      doc.setFillColor(bar.rgb[0], bar.rgb[1], bar.rgb[2]);
      doc.roundedRect(trackX, by, fillW, 3.2, 0.8, 0.8, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(15, 23, 42);
      doc.text(formatIdr(bar.label === 'Laba Bersih' ? netProfit : bar.value), pageW - marginX - 3, by + 2.6, {
        align: 'right',
      });
    });
    y += 26;

    // Category aggregation
    const catMap = new Map<string, { type: string; count: number; total: number }>();
    opts.financeEntries.forEach((e) => {
      const key = `${e.type}::${e.category}`;
      const existing = catMap.get(key) || { type: e.type, count: 0, total: 0 };
      existing.count += 1;
      existing.total += e.amountIdr;
      catMap.set(key, existing);
    });

    const categoryRows = Array.from(catMap.entries()).map(([key, val]) => {
      const category = key.split('::')[1];
      const base = val.type === 'Pemasukan' ? totalIncome : totalExpense;
      const pct = base > 0 ? `${Math.round((val.total / base) * 100)}%` : '0%';
      return [category, val.type, String(val.count), pct, formatIdr(val.total)];
    });

    if (categoryRows.length > 0) {
      drawTable(
        ['Kategori', 'Jenis', 'Trx', 'Porsi', 'Subtotal'],
        categoryRows,
        [62, 34, 18, 22, 46],
        ['left', 'left', 'right', 'right', 'right']
      );
    }

    // Detailed ledger
    const ledgerRows =
      opts.financeEntries.length > 0
        ? opts.financeEntries.map((e) => [
            e.date,
            `${e.type}\n${e.category}`,
            e.plotName,
            e.description,
            formatIdr(e.type === 'Pengeluaran' ? -e.amountIdr : e.amountIdr, true),
          ])
        : [['-', '-', '-', 'Belum ada transaksi keuangan yang dicatat.', 'Rp 0']];

    drawTable(
      ['Tanggal', 'Jenis / Kategori', 'Lahan / Unit', 'Keterangan', 'Nominal'],
      [
        ...ledgerRows,
        ['', 'SALDO / LABA BERSIH', '', `Margin usaha tani ${marginPct}%`, formatIdr(netProfit, true)],
      ],
      [22, 35, 36, 56, 33],
      ['left', 'left', 'left', 'left', 'right']
    );
  }

  // Optional Section: Rencana Anggaran Biaya (RAB) Proposal Pendanaan
  if (opts.includeBudgetPlan && budgetList.length > 0) {
    drawSectionTitle(
      'Rencana Anggaran Biaya (RAB) Pengajuan Dana',
      `Rincian kebutuhan investasi program yang dipetakan langsung ke sasaran SDGs · Total: ${formatIdr(totalBudget)}.`
    );

    const rabRows = budgetList.map((item) => {
      const subtotal = Math.max(0, item.quantity) * Math.max(0, item.unitCostIdr);
      const sharePct = totalBudget > 0 ? `${Math.round((subtotal / totalBudget) * 100)}%` : '0%';
      return [
        item.title,
        item.sdgTag,
        `${item.quantity} ${item.unit}`,
        formatIdr(item.unitCostIdr),
        sharePct,
        formatIdr(subtotal),
      ];
    });
    rabRows.push(['TOTAL PENGAJUAN DANA', '', '', '', '100%', formatIdr(totalBudget)]);

    drawTable(
      ['Pos Anggaran / Kebutuhan', 'SDGs', 'Volume', 'Harga Satuan', 'Porsi', 'Subtotal'],
      rabRows,
      [62, 24, 22, 28, 14, 32],
      ['left', 'left', 'right', 'right', 'right', 'right']
    );
  }

  // Section: Farmer Health & Safety (SDG 3)
  if (opts.includeHealthK3) {
    drawSectionTitle(
      'Ringkasan Kesehatan & Keselamatan Kerja Petani (SDG 3)',
      `Kepatuhan APD: ${opts.safetyCheckedCount}/${opts.safetyTotalCount} (${safetyPct}%)  ·  Hidrasi hari ini: ${opts.hydrationCountToday}/8 gelas  ·  Jeda istirahat terakhir: ${opts.lastRestBreakAt || 'Belum tercatat'}.`
    );

    const k3Rows =
      opts.safetyItems.length > 0
        ? opts.safetyItems.map((s) => [s.category, s.label, s.checked ? 'Terpenuhi' : 'Belum Dicek'])
        : [['-', 'Belum ada daftar periksa keselamatan kerja.', '-']];

    drawTable(['Kategori', 'Item Keselamatan Kerja / APD', 'Status'], k3Rows, [28, 126, 28], [
      'left',
      'left',
      'right',
    ]);
  }

  // Section: Roadmap & Validated Features
  if (opts.includeRoadmapFeatures) {
    drawSectionTitle(
      `Roadmap Prioritas SDGs & Fitur Tervalidasi (${opts.stage})`,
      `Disusun spesifik untuk komoditas ${opts.commodity} di wilayah ${opts.region}.`
    );

    drawTable(
      ['Fase Roadmap', 'SDGs', 'Fokus & Keluaran Utama'],
      opts.roadmapPhases.map((rp) => [rp.phase, rp.sdgs, `${rp.focus} — ${rp.deliverables}`]),
      [48, 28, 106],
      ['left', 'left', 'left']
    );

    if (opts.features.length > 0) {
      drawTable(
        ['Fitur / Program Kerja', 'SDGs', 'Tahap', 'Metrik Bukti Dampak'],
        opts.features.map((f) => [f.name, f.sdgCodes.join(', '), f.stage, f.evidenceMetric]),
        [52, 32, 30, 68],
        ['left', 'left', 'left', 'left']
      );
    }
  }

  // Section: Partners (SDG 17)
  if (opts.includePartners && opts.partners.length > 0) {
    drawSectionTitle(
      'Jejaring Kemitraan Strategis (SDG 17)',
      'Kolaborasi lintas penyuluh pertanian, keuangan mikro, kelompok wanita tani, akademisi, dan offtaker.'
    );
    drawTable(
      ['Nama Mitra / Lembaga', 'Kategori & Wilayah', 'Peran Kemitraan', 'Kontak'],
      opts.partners.map((p) => [p.name, `${p.category}\n${p.region}`, p.roleNote, p.contact]),
      [46, 40, 62, 34],
      ['left', 'left', 'left', 'left']
    );
  }

  // Formal Signature Block for Proposal / RAT attachment
  ensureSpace(34);
  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`${opts.region}, ${today}`, pageW - marginX, y, { align: 'right' });
  y += 6;

  const leftCenter = marginX + 42;
  const rightCenter = pageW - marginX - 42;

  doc.text('Mengetahui,', leftCenter, y, { align: 'center' });
  doc.text('Disusun oleh,', rightCenter, y, { align: 'center' });
  y += 4.2;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Ketua Koperasi / Kelompok Tani', leftCenter, y, { align: 'center' });
  doc.text('Bendahara / Pengelola Program', rightCenter, y, { align: 'center' });

  y += 16;
  doc.setDrawColor(148, 163, 184);
  doc.line(leftCenter - 32, y, leftCenter + 32, y);
  doc.line(rightCenter - 32, y, rightCenter + 32, y);
  y += 4.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(opts.chairpersonName?.trim() || '( ____________________________ )', leftCenter, y, {
    align: 'center',
  });
  doc.text(opts.treasurerName?.trim() || '( ____________________________ )', rightCenter, y, {
    align: 'center',
  });

  // Page numbers & quiet running footer on every content page (skip formal cover page)
  const totalPages = doc.getNumberOfPages();
  const startPage = hasCover ? 2 : 1;
  const displayTotal = hasCover ? totalPages - 1 : totalPages;
  for (let i = startPage; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageH - 12, pageW - marginX, pageH - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`${groupTitle}  ·  ${opts.documentPurpose}`, marginX, pageH - 8);
    const displayNum = hasCover ? i - 1 : i;
    doc.text(`Halaman ${displayNum} dari ${displayTotal}`, pageW - marginX, pageH - 8, {
      align: 'right',
    });
  }

  const slug = opts.documentPurpose.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const filename = `ringkasan-sdgs-keuangan-kompos-${slug}-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
  return filename;
}

export function exportSdgProposalPdf(params: {
  stage: DevelopmentStage;
  commodity: string;
  region: string;
  waterSavedLiters: number;
  totalHarvestKg: number;
  avgCompostPct: number;
  netProfitIdr: number;
  safetyPct: number;
  roadmapPhases: { phase: string; focus: string; deliverables: string; sdgs: string }[];
  features: SdgFeatureItem[];
  partners: CommunityPartner[];
}): void {
  exportSdgFinanceReportPdf({
    groupName: 'KOMPOS — Komunitas Masyarakat Petani Otomatisasi Sehat Sejahtera',
    documentPurpose: 'Proposal Pendanaan / CSR',
    periodLabel: new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    stage: params.stage,
    commodity: params.commodity,
    region: params.region,
    includeSdgMatrix: true,
    includeFinanceDetail: false,
    includeHealthK3: false,
    includeRoadmapFeatures: true,
    includePartners: true,
    plots: [
      {
        id: 'summary',
        name: 'Ringkasan Lahan',
        owner: 'Koperasi KOMPOS',
        location: params.region,
        areaSqm: 0,
        commodity: params.commodity,
        phase: 'Generatif',
        soilMoisturePct: 60,
        moistureThresholdPct: 55,
        microTempC: 25,
        airHumidityPct: 72,
        soilPh: 6.5,
        ecNutrientMs: 1.8,
        dripIrrigationOn: true,
        fertigationOn: false,
        compostRatioPct: params.avgCompostPct,
        waterSavedLiters: params.waterSavedLiters,
        lastUpdated: new Date().toISOString(),
        sharedWith: [],
        growthLogs: [],
      },
    ],
    harvests: [
      {
        id: 'summary-h',
        plotId: 'summary',
        plotName: 'Ringkasan Lahan',
        commodity: params.commodity,
        weightKg: params.totalHarvestKg,
        grade: 'Grade A',
        date: new Date().toISOString().slice(0, 10),
        revenueIdr: params.netProfitIdr,
        farmerName: 'Koperasi KOMPOS',
      },
    ],
    financeEntries: [],
    safetyCheckedCount: params.safetyPct,
    safetyTotalCount: 100,
    hydrationCountToday: 0,
    lastRestBreakAt: null,
    safetyItems: [],
    roadmapPhases: params.roadmapPhases,
    features: params.features,
    partners: params.partners,
    lowDataMode: false,
  });
}

export function downloadOfflineGardeningGuide(language: LanguageCode): void {
  const bundle = TRANSLATIONS[language];
  const content = `${bundle.offlineManual.title}\n${'='.repeat(50)}\n\n${bundle.offlineManual.content}\n`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `panduan-berkebun-offline-kompos-${language}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
