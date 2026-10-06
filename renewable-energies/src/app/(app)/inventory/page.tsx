'use client'

import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { Product, InventoryItem } from '@/lib/types'
import QRCode from 'qrcode'

// ─── Types ──────────────────────────────────────────────────────────────────

interface GeneratedLabel {
  token: string
  productName: string
  price: number
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function InventoryPage() {
  const { supabase, profile } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [items, setItems] = useState<InventoryItem[]>([])
  const [selectedProductId, setSelectedProductId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [generating, setGenerating] = useState(false)
  const [labels, setLabels] = useState<GeneratedLabel[]>([])
  const [qrDataUrls, setQrDataUrls] = useState<Record<string, string>>({})
  const [activeTab, setActiveTab] = useState<'generate' | 'stock'>('generate')
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'IN_STOCK' | 'SOLD' | 'INSTALLED'>('ALL')
  const printRef = useRef<HTMLDivElement>(null)

  // Redirect non-owners
  useEffect(() => {
    if (profile && profile.role !== 'owner') {
      window.location.href = '/dashboard'
    }
  }, [profile])

  // Load products
  useEffect(() => {
    if (!supabase) return
    supabase
      .from('products')
      .select('*')
      .eq('is_archived', false)
      .order('name')
      .then(({ data }) => setProducts(data || []))
  }, [supabase])

  // Load existing inventory items
  useEffect(() => {
    if (!supabase || activeTab !== 'stock') return
    let query = supabase
      .from('inventory_items')
      .select('*, product:products(name, selling_price)')
      .order('created_at', { ascending: false })
    if (filterStatus !== 'ALL') query = query.eq('status', filterStatus)
    query.then(({ data }) => setItems(data || []))
  }, [supabase, activeTab, filterStatus])

  // Generate QR data URLs for labels
  useEffect(() => {
    if (!labels.length) return
    const gen = async () => {
      const map: Record<string, string> = {}
      for (const label of labels) {
        map[label.token] = await QRCode.toDataURL(label.token, {
          width: 300,
          margin: 2,
          color: { dark: '#000', light: '#fff' },
        })
      }
      setQrDataUrls(map)
    }
    gen()
  }, [labels])

  const handleGenerate = async () => {
    if (!supabase || !selectedProductId || quantity < 1) return
    setGenerating(true)
    const product = products.find((p) => p.id === selectedProductId)
    if (!product) { setGenerating(false); return }

    // Insert N rows into inventory_items
    const rows = Array.from({ length: quantity }).map(() => ({
      product_id: selectedProductId,
      status: 'IN_STOCK' as const,
    }))

    const { data, error } = await supabase
      .from('inventory_items')
      .insert(rows)
      .select()

    if (error) {
      alert('Error generating items: ' + error.message)
      setGenerating(false)
      return
    }

    const newLabels: GeneratedLabel[] = (data || []).map((item: InventoryItem) => ({
      token: item.token,
      productName: product.name,
      price: product.selling_price,
    }))
    setLabels(newLabels)
    setGenerating(false)
  }

  const handlePrint = () => {
    window.print()
  }

  // ─── Status helpers ──────────────────────────────────────────────────────
  const statusColor = (s: string) =>
    s === 'IN_STOCK'
      ? 'bg-emerald-100 text-emerald-700'
      : s === 'SOLD'
      ? 'bg-amber-100 text-amber-700'
      : 'bg-blue-100 text-blue-700'

  const statusLabel = (s: string) =>
    s === 'IN_STOCK' ? 'In Stock' : s === 'SOLD' ? 'Sold' : 'Installed'

  // ─── Stock summary ───────────────────────────────────────────────────────
  const summary = {
    inStock: items.filter((i) => i.status === 'IN_STOCK').length,
    sold: items.filter((i) => i.status === 'SOLD').length,
    installed: items.filter((i) => i.status === 'INSTALLED').length,
  }

  return (
    <>
      {/* ── Print styles (only apply on window.print()) ─────────────────── */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #print-labels, #print-labels * { visibility: visible !important; }
          #print-labels { position: fixed; top: 0; left: 0; width: 100%; }
        }
      `}</style>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 3.5a.5.5 0 11-1 0 .5.5 0 011 0zM6 20h.01M6 12h.01M12 20h.01M4 20h.01M4 4h.01M16 4h.01M12 4h.01"/>
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Inventory QR Codes</h1>
            <p className="text-sm text-gray-500">Generate tamper-proof QR labels for physical products</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200">
          {(['generate', 'stock'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2.5 text-sm font-semibold capitalize rounded-t-lg border-b-2 transition
                ${activeTab === tab
                  ? 'border-emerald-600 text-emerald-700 bg-emerald-50'
                  : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              {tab === 'generate' ? '🖨️ Generate Labels' : '📦 View Stock'}
            </button>
          ))}
        </div>

        {/* ── TAB: Generate ─────────────────────────────────────────── */}
        {activeTab === 'generate' && (
          <div className="space-y-6">
            {/* Form card */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h2 className="font-semibold text-gray-800 mb-4">Generate QR Labels</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Product
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">-- Select product --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ₹{p.selling_price.toLocaleString('en-IN')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Number of units received
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  onClick={handleGenerate}
                  disabled={generating || !selectedProductId}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-sm disabled:opacity-50 transition flex items-center gap-2"
                >
                  {generating ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Generating…
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Generate {quantity} QR Label{quantity > 1 ? 's' : ''}
                    </>
                  )}
                </button>

                {labels.length > 0 && (
                  <button
                    onClick={handlePrint}
                    className="px-6 py-2.5 bg-gray-800 hover:bg-gray-900 text-white rounded-xl font-semibold text-sm transition flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
                    </svg>
                    Print Labels
                  </button>
                )}
              </div>
            </div>

            {/* Instructions */}
            {labels.length === 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
                <p className="font-semibold mb-1">📌 How it works</p>
                <ol className="list-decimal ml-4 space-y-1">
                  <li>Select a product and enter the number of units you received.</li>
                  <li>Click Generate — each unit gets a <strong>unique QR code</strong> stored in the database.</li>
                  <li>Print the labels and stick them on each physical box.</li>
                  <li>Cover the QR with a <strong>VOID hologram sticker</strong> — if anyone peels it, the sticker shows VOID.</li>
                  <li>Workers scan the QR to sell. Technicians scan to verify before installation.</li>
                </ol>
              </div>
            )}

            {/* Generated labels grid */}
            {labels.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="font-semibold text-gray-800">
                    ✅ {labels.length} label{labels.length > 1 ? 's' : ''} generated — ready to print
                  </p>
                </div>

                {/* Print area */}
                <div id="print-labels" ref={printRef}>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {labels.map((label, idx) => (
                      <div
                        key={label.token}
                        className="border-2 border-dashed border-gray-300 rounded-xl p-3 flex flex-col items-center gap-2 bg-white"
                      >
                        {qrDataUrls[label.token] ? (
                          <img
                            src={qrDataUrls[label.token]}
                            alt={`QR ${idx + 1}`}
                            className="w-32 h-32"
                          />
                        ) : (
                          <div className="w-32 h-32 bg-gray-100 animate-pulse rounded" />
                        )}
                        <div className="text-center">
                          <p className="font-bold text-xs text-gray-900 leading-tight">{label.productName}</p>
                          <p className="text-xs text-emerald-700 font-semibold mt-0.5">
                            ₹{label.price.toLocaleString('en-IN')}
                          </p>
                          <p className="text-[9px] text-gray-400 mt-1 font-mono break-all">
                            {label.token.slice(0, 8).toUpperCase()}…
                          </p>
                          <p className="text-[8px] text-gray-400">Renewable Energies</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: View Stock ─────────────────────────────────────── */}
        {activeTab === 'stock' && (
          <div className="space-y-5">
            {/* Summary KPI cards */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {[
                { label: 'In Stock', value: summary.inStock, color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
                { label: 'Sold', value: summary.sold, color: 'bg-amber-50 border-amber-200 text-amber-700' },
                { label: 'Installed', value: summary.installed, color: 'bg-blue-50 border-blue-200 text-blue-700' },
              ].map((kpi) => (
                <div key={kpi.label} className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 text-center ${kpi.color}`}>
                  <p className="text-xl sm:text-2xl font-bold">{kpi.value}</p>
                  <p className="text-[11px] sm:text-xs font-medium mt-0.5">{kpi.label}</p>
                </div>
              ))}
            </div>

            {/* Filter */}
            <div className="flex gap-2 flex-wrap">
              {(['ALL', 'IN_STOCK', 'SOLD', 'INSTALLED'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer
                    ${filterStatus === s
                      ? 'bg-gray-900 text-white border-gray-900'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
                >
                  {s === 'ALL' ? 'All Units' : s === 'IN_STOCK' ? 'In Stock' : s === 'SOLD' ? 'Sold' : 'Installed'}
                </button>
              ))}
            </div>

            {/* Table */}
            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Product</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Token (short)</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Created</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Sold At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                        No items found. Generate QR labels first.
                      </td>
                    </tr>
                  )}
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {(item.product as { name: string } | null | undefined)?.name ?? '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">
                        {item.token.slice(0, 12).toUpperCase()}…
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor(item.status)}`}>
                          {statusLabel(item.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {new Date(item.created_at).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {item.sold_at ? new Date(item.sold_at).toLocaleDateString('en-IN') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  )
}
