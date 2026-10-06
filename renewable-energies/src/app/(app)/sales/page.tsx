'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatCurrency, formatCurrencyShort, formatDate, cn } from '@/lib/utils'
import {
  Plus, Search, ShoppingCart, X, Loader2, ChevronDown, CheckCircle,
  MapPin, Phone, QrCode, ScanLine, AlertCircle
} from 'lucide-react'
import dynamic from 'next/dynamic'
import VisualChart from '@/components/charts/VisualChart'

// Dynamically import the QR scanner (requires browser camera API — no SSR)
const QrScanner = dynamic(() => import('@/components/QrScanner'), { ssr: false })

// ─── Types ──────────────────────────────────────────────────────────────────
interface ScannedItem {
  inventoryItemId: string
  token: string
  productId: string
  productName: string
  price: number
}

// ─── Page ───────────────────────────────────────────────────────────────────
export default function SalesPage() {
  const { profile, supabase } = useAuth()
  const isOwner = profile?.role === 'owner'

  const [sales, setSales] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [paymentFilter, setPaymentFilter] = useState<'All' | 'Cash' | 'Online'>('All')
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)

  // QR scanner state
  const [showScanner, setShowScanner] = useState(false)
  const [scannedItem, setScannedItem] = useState<ScannedItem | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [saleMode, setSaleMode] = useState<'qr' | 'manual'>('qr')

  const [form, setForm] = useState({
    customer_name: '', customer_phone: '', customer_address: '',
    product_id: '', quantity_sold: '1',
    sale_date: new Date().toISOString().split('T')[0],
    payment_mode: 'Cash' as 'Cash' | 'Online',
  })

  async function loadData() {
    let q = supabase
      .from('sales')
      .select('*, product:products(name, selling_price), seller:profiles(name)')
      .order('created_at', { ascending: false })
    if (!isOwner) q = q.eq('sold_by', profile!.id)

    const [{ data: s }, { data: p }] = await Promise.all([
      q,
      supabase.from('products').select('id, name, selling_price, total_quantity, sold_quantity').eq('is_archived', false).order('name'),
    ])
    setSales(s ?? [])
    setProducts(p ?? [])
    setLoading(false)
  }

  useEffect(() => { loadData() }, [])

  const selectedProduct = products.find(p => p.id === form.product_id)
  const availableQty = selectedProduct ? selectedProduct.total_quantity - selectedProduct.sold_quantity : 0

  function openQrSale() {
    setForm({ customer_name: '', customer_phone: '', customer_address: '', product_id: '', quantity_sold: '1', sale_date: new Date().toISOString().split('T')[0], payment_mode: 'Cash' })
    setScannedItem(null)
    setScanError(null)
    setSuccess(false)
    setSaleMode('qr')
    setShowScanner(true)
  }

  function openManualSale() {
    setForm({ customer_name: '', customer_phone: '', customer_address: '', product_id: '', quantity_sold: '1', sale_date: new Date().toISOString().split('T')[0], payment_mode: 'Cash' })
    setScannedItem(null)
    setScanError(null)
    setSuccess(false)
    setSaleMode('manual')
    setShowModal(true)
  }

  function openModal() {
    openQrSale()
  }

  // ─── QR scan handler ────────────────────────────────────────────────────
  const handleQrScan = useCallback(async (rawToken: string) => {
    setShowScanner(false)
    setScanning(true)
    setScanError(null)

    // Token is the UUID stored in the QR code (support raw token or url)
    let token = rawToken.trim()
    if (token.includes('/')) {
      token = token.split('/').pop() || token
    }

    const { data, error } = await supabase
      .from('inventory_items')
      .select('*, product:products(id, name, selling_price)')
      .eq('token', token)
      .single()

    if (error || !data) {
      setScanError('⚠️ QR code not recognized. This product is not registered in the system.')
      setScanning(false)
      setShowModal(true)
      return
    }

    if (data.status === 'SOLD') {
      setScanError('🚫 This unit is already SOLD. The QR code has been used. Do NOT sell this product.')
      setScanning(false)
      setShowModal(true)
      return
    }

    if (data.status === 'INSTALLED') {
      setScanError('🚫 This unit is already marked as INSTALLED at a customer site.')
      setScanning(false)
      setShowModal(true)
      return
    }

    // IN_STOCK — valid!
    const product = data.product as { id: string; name: string; selling_price: number }
    setScannedItem({
      inventoryItemId: data.id,
      token: data.token,
      productId: product.id,
      productName: product.name,
      price: product.selling_price,
    })
    setForm(f => ({ ...f, product_id: product.id }))
    setSaleMode('qr')
    setScanning(false)
    setShowModal(true)
  }, [supabase])

  // ─── Submit ──────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    // QR mode requires a scanned item
    if (saleMode === 'qr' && !scannedItem) {
      setScanError('Please scan the product QR code first.')
      return
    }

    const qty = parseInt(form.quantity_sold)
    if (saleMode === 'manual') {
      if (qty > availableQty) return
    }

    setSaving(true)

    // Build sale payload
    const salePayload: any = {
      sold_by: profile!.id,
      warehouse_id: profile!.warehouse_id,
      customer_name: form.customer_name,
      customer_phone: form.customer_phone,
      customer_address: form.customer_address || null,
      quantity_sold: saleMode === 'qr' ? 1 : qty,
      sale_date: form.sale_date,
      payment_mode: form.payment_mode,
      product_id: saleMode === 'qr' ? scannedItem!.productId : form.product_id,
    }
    if (saleMode === 'qr') {
      salePayload.inventory_item_id = scannedItem!.inventoryItemId
    }

    const { data: saleData, error: saleErr } = await supabase
      .from('sales')
      .insert(salePayload)
      .select('id')
      .single()

    if (saleErr) { alert(saleErr.message); setSaving(false); return }

    // Burn the QR token to SOLD
    if (saleMode === 'qr' && scannedItem) {
      await supabase
        .from('inventory_items')
        .update({ status: 'SOLD', sale_id: saleData.id, sold_at: new Date().toISOString() })
        .eq('id', scannedItem.inventoryItemId)
    }

    await loadData()
    setSaving(false)
    setSuccess(true)
    setTimeout(() => setShowModal(false), 1800)
  }

  const filtered = sales.filter(s => {
    const matchSearch =
      s.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.customer_phone?.includes(search) ||
      s.customer_address?.toLowerCase().includes(search.toLowerCase()) ||
      s.product?.name?.toLowerCase().includes(search.toLowerCase())
    const matchPayment = paymentFilter === 'All' || s.payment_mode === paymentFilter
    return matchSearch && matchPayment
  })

  const totalRevenue = sales.reduce((sum, s) => sum + (s.total_amount ?? 0), 0)
  const totalUnits = sales.reduce((sum, s) => sum + (s.quantity_sold ?? 0), 0)
  const cashSales = sales.filter(s => s.payment_mode === 'Cash').reduce((sum, s) => sum + (s.total_amount ?? 0), 0)
  const onlineSales = sales.filter(s => s.payment_mode === 'Online').reduce((sum, s) => sum + (s.total_amount ?? 0), 0)

  /* Chart series derived from the sales already loaded — no extra queries.
     Grouped by category so owners can see where revenue actually comes from. */
  const categoryRevenue = Object.entries(
    sales.reduce<Record<string, number>>((acc, s) => {
      const key = s.product?.name ? String(s.product.name).split(' ').slice(0, 2).join(' ') : 'Unassigned'
      acc[key] = (acc[key] ?? 0) + (s.total_amount ?? 0)
      return acc
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-40 bg-slate-100 rounded-lg animate-pulse" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-slate-50" />)}
      </div>
      <div className="card h-96 animate-pulse bg-slate-50" />
    </div>
  )

  return (
    <div className="space-y-6 fade-in">
      {/* QR Scanner overlay */}
      {showScanner && (
        <QrScanner
          onScan={handleQrScan}
          onClose={() => setShowScanner(false)}
        />
      )}

      {/* 1. TOP HEADER & ACTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isOwner ? 'Sales Overview' : 'My Sales'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customer transactions, invoices &amp; dispatch records
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            onClick={openQrSale}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm shadow-emerald-600/20 transition-all cursor-pointer active:scale-98"
          >
            <ScanLine className="w-4 h-4" />
            <span>Scan QR to Sell</span>
          </button>
          <button
            onClick={openManualSale}
            className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-slate-500" />
            <span>Manual Sale</span>
          </button>
        </div>
      </div>

      {/* 2. SUMMARY METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <span className="text-xs text-slate-500 block">Total Revenue</span>
          <span className="text-2xl font-bold text-slate-900 mt-1 block font-mono">
            {formatCurrency(totalRevenue)}
          </span>
          <span className="text-[11px] text-emerald-700 mt-0.5 block font-medium">
            {sales.length} transactions completed
          </span>
        </div>

        <div className="card p-4">
          <span className="text-xs text-slate-500 block">Units Delivered</span>
          <span className="text-2xl font-bold text-slate-900 mt-1 block font-mono">
            {totalUnits} Units
          </span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            Across all categories
          </span>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 block">Online Payment</span>
            <span className="w-2 h-2 rounded-full bg-blue-500" />
          </div>
          <span className="text-xl font-bold text-slate-900 mt-1 block font-mono">
            {formatCurrency(onlineSales)}
          </span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            Bank / UPI Transfers
          </span>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 block">Cash Payment</span>
            <span className="w-2 h-2 rounded-full bg-amber-500" />
          </div>
          <span className="text-xl font-bold text-slate-900 mt-1 block font-mono">
            {formatCurrency(cashSales)}
          </span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            On-site collections
          </span>
        </div>
      </div>

      {/* 2b. CHART PANEL — payment split + revenue by product */}
      <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
        <VisualChart
          type="doughnut"
          title="Payment Mode Split"
          description="How customers paid"
          labels={['Online', 'Cash']}
          series={[{ label: 'Collected', values: [onlineSales, cashSales], color: '#34d399' }]}
          formatValue={formatCurrencyShort}
          height={150}
          showValuesList
        />
        <div className="xl:col-span-2">
          <VisualChart
            type="bar"
            title="Revenue by Product"
            description="Top earners across all recorded sales"
            labels={categoryRevenue.map(([name]) => name)}
            series={[{ label: 'Revenue', values: categoryRevenue.map(([, v]) => v), color: '#60a5fa' }]}
            formatValue={formatCurrencyShort}
            height={150}
            showLegend={false}
          />
        </div>
      </div>

      {/* 3. SEARCH & PAYMENT FILTER */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by customer name, phone, address, or product..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
          />
        </div>

        <div className="flex gap-1.5 self-start sm:self-auto">
          {(['All', 'Online', 'Cash'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setPaymentFilter(mode)}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer',
                paymentFilter === mode
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {mode === 'All' ? 'All Payments' : mode}
            </button>
          ))}
        </div>
      </div>

      {/* 4. COMPACT SALE CARDS GRID */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          <p className="text-sm font-semibold text-slate-600">No matching sales records</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map(sale => (
            <div
              key={sale.id}
              className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-emerald-300 hover:shadow-sm transition-all flex flex-col gap-2.5"
            >
              {/* Top row: avatar + name + QR badge */}
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0 font-bold text-sm">
                  {sale.customer_name?.charAt(0)?.toUpperCase() || 'C'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[14px] font-extrabold text-slate-900 leading-tight truncate">{sale.customer_name}</span>
                    {sale.inventory_item_id && (
                      <span className="flex items-center gap-0.5 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-1.5 py-0.5 shrink-0">
                        <QrCode className="w-2.5 h-2.5" /> QR
                      </span>
                    )}
                  </div>
                  <a href={`tel:${sale.customer_phone}`} className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-emerald-600 tabular-nums mt-0.5">
                    <Phone className="w-3 h-3" />{sale.customer_phone}
                  </a>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-slate-100" />

              {/* Middle: address + product */}
              <div className="space-y-1">
                {sale.customer_address && (
                  <div className="flex items-start gap-1 text-[11px] text-slate-400">
                    <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
                    <span className="leading-tight line-clamp-1">{sale.customer_address}</span>
                  </div>
                )}
                <p className="text-[11.5px] text-slate-700 font-semibold leading-tight">
                  {sale.product?.name ?? '—'} <span className="text-slate-400 font-normal">×</span> {sale.quantity_sold} <span className="text-slate-400 font-normal text-[10px]">unit{sale.quantity_sold !== 1 ? 's' : ''}</span>
                </p>
                {isOwner && sale.seller && (
                  <p className="text-[10px] text-slate-400">by <strong className="text-slate-500">{sale.seller.name}</strong></p>
                )}
              </div>

              {/* Bottom row: amount + payment pill + date */}
              <div className="flex items-center justify-between mt-auto pt-1 border-t border-slate-100">
                <span className="text-[14px] font-bold font-mono text-slate-900 tabular-nums">{formatCurrency(sale.total_amount ?? 0)}</span>
                <div className="flex items-center gap-1.5">
                  {sale.payment_mode === 'Cash' ? (
                    <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">💵 Cash</span>
                  ) : (
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5">📲 Online</span>
                  )}
                  <span className="text-[10px] text-slate-400 tabular-nums">{formatDate(sale.sale_date)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. RECORD SALE MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Record a New Sale</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {success ? (
              <div className="p-10 flex flex-col items-center gap-3 text-center">
                <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-7 h-7 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Sale Successfully Recorded!</h3>
                <p className="text-xs text-slate-500">
                  QR code burned ✅ · Inventory decremented · Service job created for technician.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">

                {/* ── Mode toggle ── */}
                <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => { setSaleMode('qr'); setScannedItem(null); setScanError(null) }}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition',
                      saleMode === 'qr'
                        ? 'bg-white text-emerald-700 shadow-sm border border-emerald-200'
                        : 'text-slate-500 hover:text-slate-700'
                    )}
                  >
                    <ScanLine className="w-3.5 h-3.5" />
                    Scan QR Code
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSaleMode('manual'); setScannedItem(null); setScanError(null) }}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition',
                      saleMode === 'manual'
                        ? 'bg-white text-slate-800 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    )}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    Manual Select
                  </button>
                </div>

                {/* ── QR scan area ── */}
                {saleMode === 'qr' && (
                  <div>
                    {!scannedItem ? (
                      <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center space-y-3.5">
                        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mx-auto">
                          <QrCode className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">Scan Product QR Code First</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Scan the VOID sticker on the unit to unlock customer details entry
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => { setScanError(null); setShowScanner(true) }}
                          disabled={scanning}
                          className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-bold px-5 py-3 rounded-xl transition shadow-md active:scale-98 cursor-pointer disabled:opacity-60"
                        >
                          {scanning ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <ScanLine className="w-4 h-4" />
                          )}
                          {scanning ? 'Looking up product…' : 'Open Camera / Snap QR'}
                        </button>

                        {/* Scan error */}
                        {scanError && (
                          <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2 text-left">
                            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                            <p className="text-xs text-red-700">{scanError}</p>
                          </div>
                        )}

                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => setShowModal(false)}
                            className="text-xs text-slate-400 hover:text-slate-600 underline cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Scanned item confirmation card */
                      <div className="bg-emerald-50/90 border border-emerald-200 rounded-2xl p-4">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                            <CheckCircle className="w-4 h-4 text-emerald-600" />
                            Product Verified &amp; In Stock
                          </span>
                          <button
                            type="button"
                            onClick={() => { setScannedItem(null); setScanError(null); setShowScanner(true) }}
                            className="text-xs text-emerald-700 hover:text-emerald-900 underline font-semibold cursor-pointer"
                          >
                            Scan Different Unit
                          </button>
                        </div>
                        <div className="flex items-baseline justify-between">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{scannedItem.productName}</p>
                            <p className="text-[10.5px] text-slate-500 font-mono mt-0.5">
                              Token: {scannedItem.token.slice(0, 16)}…
                            </p>
                          </div>
                          <span className="text-sm font-bold text-emerald-700 font-mono">
                            ₹{scannedItem.price.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── Manual product select ── */}
                {saleMode === 'manual' && (
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Select Product *</label>
                    <div className="relative">
                      <select
                        required
                        value={form.product_id}
                        onChange={e => setForm(f => ({ ...f, product_id: e.target.value, quantity_sold: '1' }))}
                        className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 outline-none appearance-none bg-white"
                      >
                        <option value="">Select product</option>
                        {products.filter(p => p.total_quantity - p.sold_quantity > 0).map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.total_quantity - p.sold_quantity} available)
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                    {selectedProduct && (
                      <p className="text-[11px] text-slate-500 mt-1">
                        ₹{selectedProduct.selling_price?.toLocaleString('en-IN')} / unit · {availableQty} units in warehouse
                      </p>
                    )}
                  </div>
                )}

                {/* ── Qty (manual mode only) ── */}
                {saleMode === 'manual' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Quantity *</label>
                      <input
                        required
                        type="number"
                        min="1"
                        max={availableQty || 999}
                        value={form.quantity_sold}
                        onChange={e => setForm(f => ({ ...f, quantity_sold: e.target.value }))}
                        className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 outline-none"
                        placeholder="1"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Sale Date *</label>
                      <input
                        required
                        type="date"
                        value={form.sale_date}
                        onChange={e => setForm(f => ({ ...f, sale_date: e.target.value }))}
                        className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* ── SPACES TO ADD CUSTOMER DETAILS & RECORD SALE (shown after QR is scanned or in manual mode) ── */}
                {(scannedItem || saleMode === 'manual') && (
                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                        {saleMode === 'qr' ? '2' : '✓'}
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Customer &amp; Dispatch Details
                      </h4>
                    </div>

                    {/* Customer details */}
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Customer Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        required
                        autoFocus
                        value={form.customer_name}
                        onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))}
                        className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-slate-50 focus:bg-white"
                        placeholder="e.g. K. Narayana Rao"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        required
                        type="tel"
                        value={form.customer_phone}
                        onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))}
                        className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-slate-50 focus:bg-white"
                        placeholder="+91 98765 43210"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1 flex items-center justify-between">
                        <span>Customer Address / Site Location</span>
                        <span className="text-[10.5px] text-slate-400 font-normal">Sent to technician for GPS routing</span>
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                        <input
                          value={form.customer_address}
                          onChange={e => setForm(f => ({ ...f, customer_address: e.target.value }))}
                          className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-slate-50 focus:bg-white"
                          placeholder="Plot no, street, landmark, town"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {saleMode === 'qr' && (
                        <div>
                          <label className="text-xs font-bold text-slate-700 block mb-1">Sale Date *</label>
                          <input
                            required
                            type="date"
                            value={form.sale_date}
                            onChange={e => setForm(f => ({ ...f, sale_date: e.target.value }))}
                            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 outline-none"
                          />
                        </div>
                      )}

                      <div className={saleMode === 'manual' ? 'col-span-2' : ''}>
                        <label className="text-xs font-bold text-slate-700 block mb-1">Payment Mode *</label>
                        <div className="grid grid-cols-2 gap-2">
                          {(['Cash', 'Online'] as const).map(mode => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setForm(f => ({ ...f, payment_mode: mode }))}
                              className={cn(
                                'py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer',
                                form.payment_mode === mode
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                              )}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Total preview */}
                    {saleMode === 'qr' && scannedItem && (
                      <div className="bg-emerald-50 rounded-xl px-4 py-2.5 flex items-center justify-between border border-emerald-200/80">
                        <span className="text-xs text-emerald-800 font-semibold">Total Invoice Amount:</span>
                        <span className="text-sm font-bold text-emerald-950 font-mono">
                          {formatCurrency(scannedItem.price)}
                        </span>
                      </div>
                    )}
                    {saleMode === 'manual' && selectedProduct && form.quantity_sold && (
                      <div className="bg-emerald-50 rounded-xl px-4 py-2.5 flex items-center justify-between border border-emerald-200/80">
                        <span className="text-xs text-emerald-800 font-semibold">Total Invoice Amount:</span>
                        <span className="text-sm font-bold text-emerald-950 font-mono">
                          {formatCurrency(selectedProduct.selling_price * parseInt(form.quantity_sold || '0'))}
                        </span>
                      </div>
                    )}

                    <div className="flex gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowModal(false)}
                        className="flex-1 px-4 py-2.5 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-2 flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-bold py-2.5 rounded-xl transition shadow-md cursor-pointer disabled:opacity-50 active:scale-98"
                      >
                        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {saving ? 'Recording Sale...' : 'Record Sale & Dispatch'}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
