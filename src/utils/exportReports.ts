import { jsPDF } from 'jspdf';
import type { FarmPlot, HarvestRecord, LanguageCode, MarketplaceOrder } from '../types/kompos';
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
