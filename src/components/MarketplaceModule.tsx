import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CreditCard,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import type {
  MarketPriceItem,
  MarketplaceOrder,
  MarketplaceProduct,
  OrderStatus,
} from '../types/kompos';

interface MarketplaceModuleProps {
  products: MarketplaceProduct[];
  orders: MarketplaceOrder[];
  marketPrices: MarketPriceItem[];
  isEffectiveOnline: boolean;
  onRefreshPrices: () => void;
  onCreateOrder: (order: MarketplaceOrder) => void;
  onAdvanceOrderStatus: (orderId: string, status: OrderStatus) => void;
}

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  'Menunggu Pembayaran': 'Diproses Koperasi',
  'Diproses Koperasi': 'Dalam Pengiriman',
  'Dalam Pengiriman': 'Selesai',
  Selesai: null,
};

export const MarketplaceModule: React.FC<MarketplaceModuleProps> = ({
  products,
  orders,
  marketPrices,
  isEffectiveOnline,
  onRefreshPrices,
  onCreateOrder,
  onAdvanceOrderStatus,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [selectedProduct, setSelectedProduct] = useState<MarketplaceProduct | null>(null);
  const [orderQty, setOrderQty] = useState('2');
  const [buyerName, setBuyerName] = useState('Koperasi Tani Maju');
  const [paymentMethod, setPaymentMethod] =
    useState<MarketplaceOrder['paymentMethod']>('QRIS Koperasi');

  const filteredProducts = useMemo(() => {
    if (categoryFilter === 'Semua') return products;
    return products.filter((p) => p.category === categoryFilter);
  }, [products, categoryFilter]);

  const totalGmv = orders.reduce((acc, o) => acc + o.totalIdr, 0);
  const avgEfficiency = orders.length
    ? Math.round(orders.reduce((acc, o) => acc + o.distributionEfficiencyPct, 0) / orders.length)
    : 95;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const qty = Math.max(1, Math.min(selectedProduct.stock, Number(orderQty) || 1));
    const newOrder: MarketplaceOrder = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      productId: selectedProduct.id,
      productTitle: selectedProduct.title,
      quantity: qty,
      totalIdr: selectedProduct.priceIdr * qty,
      paymentMethod,
      status: paymentMethod === 'Virtual Account' ? 'Menunggu Pembayaran' : 'Diproses Koperasi',
      buyerName: buyerName.trim() || 'Anggota KOMPOS',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      distributionEfficiencyPct: 96,
    };
    onCreateOrder(newOrder);
    setSelectedProduct(null);
  };

  return (
    <div className="space-y-8">
      {/* Real-Time Market Price Sync Strip */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <TrendingUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Sinkronisasi API Harga Pangan Real-Time</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
              Referensi Harga Pasar Terkini
            </h2>
          </div>

          <button
            type="button"
            onClick={onRefreshPrices}
            disabled={!isEffectiveOnline}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer w-fit"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Perbarui Harga Pasar</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Komoditas</th>
                <th className="py-2.5 px-4 font-medium">Pasar Acuan</th>
                <th className="py-2.5 px-4 font-medium text-right">Harga Terkini</th>
                <th className="py-2.5 pl-4 font-medium text-right">Perubahan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {marketPrices.map((mp) => (
                <tr key={mp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                    {mp.commodity}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                    {mp.marketCenter}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                    Rp {mp.priceIdr.toLocaleString('id-ID')}/{mp.unit}
                  </td>
                  <td className="py-2.5 pl-4 text-right font-mono tabular-nums text-xs font-medium">
                    <span
                      className={`inline-flex items-center gap-0.5 ${
                        mp.changePct > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : mp.changePct < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {mp.changePct > 0 && <ArrowUpRight className="w-3.5 h-3.5" />}
                      {mp.changePct < 0 && <ArrowDownRight className="w-3.5 h-3.5" />}
                      {mp.changePct > 0 ? `+${mp.changePct}%` : `${mp.changePct}%`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cooperative Marketplace Catalog */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Marketplace Koperasi Satu Pintu
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Transaksi transparan antar-anggota & pembeli dengan pembagian hasil 88% langsung ke petani
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
            {['Semua', 'Hasil Panen', 'Kompos & Media', 'Sarana IoT & Bibit'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={product.imageUrl}
                    alt={product.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {product.category} · {product.grade}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                    {product.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {product.description}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Penjual: {product.sellerName} · Stok:{' '}
                    <span className="font-mono">{product.stock}</span> {product.unit}
                  </p>
                </div>
              </div>

              <div className="p-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                    Rp {product.priceIdr.toLocaleString('id-ID')}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">/ {product.unit}</span>
                </div>
                <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  Bagi hasil: Petani {product.farmerSharePct}% · Koperasi {product.coopFeePct}% · Dana Tani {product.socialFundPct}%
                </p>
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={() => {
                    setSelectedProduct(product);
                    setOrderQty('1');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{product.stock === 0 ? 'Stok Habis' : 'Beli & Bayar Digital'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Checkout Drawer/Panel when product selected */}
      {selectedProduct && (
        <section className="bg-white dark:bg-slate-900 border border-emerald-600 dark:border-emerald-500 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Checkout Pembayaran Digital — {selectedProduct.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Tutup
            </button>
          </div>

          <form onSubmit={handleCheckout} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Nama Pembeli / Mitra
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Jumlah ({selectedProduct.unit})
              <input
                type="number"
                min={1}
                max={selectedProduct.stock}
                value={orderQty}
                onChange={(e) => setOrderQty(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </label>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Metode Pembayaran Digital
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as MarketplaceOrder['paymentMethod'])
                }
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="QRIS Koperasi">QRIS Koperasi (Instan)</option>
                <option value="Saldo Anggota KOMPOS">Saldo Anggota KOMPOS</option>
                <option value="Virtual Account">Virtual Account Bank</option>
              </select>
            </label>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
            >
              Konfirmasi Rp{' '}
              {(selectedProduct.priceIdr * (Number(orderQty) || 1)).toLocaleString('id-ID')}
            </button>
          </form>
        </section>
      )}

      {/* Order Tracking & Distribution Performance Analytics */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Truck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Analitik Performa Distribusi Real-Time</span>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
              Pelacakan Pesanan & Efisiensi Rantai Pasok
            </h3>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Total Transaksi: </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                Rp {totalGmv.toLocaleString('id-ID')}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Efisiensi Rata-Rata: </span>
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                {avgEfficiency}%
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">ID Pesanan</th>
                <th className="py-2.5 px-4 font-medium">Produk & Pembeli</th>
                <th className="py-2.5 px-4 font-medium">Pembayaran</th>
                <th className="py-2.5 px-4 font-medium text-right">Total</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 pl-4 font-medium text-right">Aksi Koperasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.map((ord) => {
                const next = NEXT_STATUS[ord.status];
                return (
                  <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                      {ord.id}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {ord.productTitle} (x{ord.quantity})
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {ord.buyerName} · Efisiensi {ord.distributionEfficiencyPct}%
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {ord.paymentMethod}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                      Rp {ord.totalIdr.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium">
                      <span
                        className={
                          ord.status === 'Selesai'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : ord.status === 'Menunggu Pembayaran'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-700 dark:text-slate-200'
                        }
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right">
                      {next ? (
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(ord.id, next)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap cursor-pointer"
                        >
                          Ubah ke {next}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Tuntas</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
