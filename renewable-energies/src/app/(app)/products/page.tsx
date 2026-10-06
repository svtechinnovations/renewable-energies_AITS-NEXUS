'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatCurrency, formatCurrencyShort, formatNumber, cn } from '@/lib/utils'
import { Plus, Search, Package, Pencil, X, Loader2, ChevronDown } from 'lucide-react'
import VisualChart from '@/components/charts/VisualChart'

const CATEGORIES = ['Solar System', 'Water Softener', 'Scaler', 'Control Panel', 'RO System', 'Other']

export default function ProductsPage() {
  const { profile, supabase } = useAuth()
  const isOwner = profile?.role === 'owner'

  const [products, setProducts] = useState<any[]>([])
  const [companies, setCompanies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editProduct, setEditProduct] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', company_id: '', category: 'Solar System', total_quantity: '', selling_price: '', margin: '' })

  async function loadData() {
    const [{ data: prods }, { data: comps }] = await Promise.all([
      supabase.from('products').select('*, company:companies(name)').eq('is_archived', false).order('name'),
      supabase.from('companies').select('*').order('name'),
    ])
    setProducts(prods ?? [])
    setCompanies(comps ?? [])
    setLoading(false)
  }

  useEffect(() => { loadData() }, [])

  function openAdd() {
    setEditProduct(null)
    setForm({ name: '', company_id: '', category: 'Solar System', total_quantity: '', selling_price: '', margin: '' })
    setShowModal(true)
  }

  function openEdit(p: any) {
    setEditProduct(p)
    setForm({ name: p.name, company_id: p.company_id ?? '', category: p.category, total_quantity: String(p.total_quantity), selling_price: String(p.selling_price), margin: String(p.margin) })
    setShowModal(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const payload = {
      name: form.name,
      company_id: form.company_id || null,
      category: form.category,
      selling_price: parseFloat(form.selling_price),
      margin: parseFloat(form.margin || '0'),
      warehouse_id: profile?.warehouse_id,
      ...(editProduct ? {} : { total_quantity: parseInt(form.total_quantity), sold_quantity: 0 }),
      ...(editProduct ? { total_quantity: parseInt(form.total_quantity) } : {}),
    }

    if (editProduct) {
      await supabase.from('products').update(payload).eq('id', editProduct.id)
    } else {
      await supabase.from('products').insert(payload)
    }

    await loadData()
    setSaving(false)
    setShowModal(false)
  }

  async function handleArchive(id: string) {
    if (!confirm('Archive this product? It will be hidden but never deleted.')) return
    await supabase.from('products').update({ is_archived: true }).eq('id', id)
    setProducts(ps => ps.filter(p => p.id !== id))
  }

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.company?.name ?? '').toLowerCase().includes(search.toLowerCase())
  )

  /* Category rollup for the analytics charts — no extra queries. */
  const stockByCategory = Object.entries(
    products.reduce<Record<string, { value: number; received: number; sold: number }>>((acc, p) => {
      const key = p.category ?? 'Uncategorised'
      const entry = acc[key] ?? { value: 0, received: 0, sold: 0 }
      entry.value += Math.max(0, (p.total_quantity ?? 0) - (p.sold_quantity ?? 0)) * (p.selling_price ?? 0)
      entry.received += p.total_quantity ?? 0
      entry.sold += p.sold_quantity ?? 0
      acc[key] = entry
      return acc
    }, {})
  )
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 7)

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-40 bg-slate-100 rounded-lg animate-pulse" />
      <div className="card h-96 animate-pulse bg-slate-50" />
    </div>
  )

  return (
    <div className="space-y-5 fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500 mt-0.5">{products.length} products in inventory</p>
        </div>
        {isOwner && (
          <button onClick={openAdd} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-medium px-3.5 py-2 rounded-lg transition-colors cursor-pointer">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        )}
      </div>

      <div className="card p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-green-400 outline-none" />
        </div>
      </div>

      {/* Inventory analytics — derived from the products already loaded */}
      <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
        <VisualChart
          type="doughnut"
          title="Stock Value by Category"
          description="Capital held per product category"
          labels={stockByCategory.map(c => c.name)}
          series={[{ label: 'Value', values: stockByCategory.map(c => c.value), color: '#34d399' }]}
          formatValue={formatCurrencyShort}
          height={150}
          showValuesList
        />
        <div className="xl:col-span-2">
          <VisualChart
            type="bar"
            title="Units Received vs Sold"
            description="How much of each category has moved"
            labels={stockByCategory.map(c => c.name)}
            series={[
              { label: 'Received', values: stockByCategory.map(c => c.received), color: '#60a5fa' },
              { label: 'Sold', values: stockByCategory.map(c => c.sold), color: '#34d399' },
            ]}
            height={150}
          />
        </div>
      </div>

      {/* Mobile Card List (< md) */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-400">
            <Package className="w-8 h-8 mx-auto mb-2 text-slate-200" />
            {search ? 'No products match your search.' : 'No products yet. Add your first one!'}
          </div>
        ) : (
          filtered.map(p => {
            const available = p.total_quantity - p.sold_quantity
            const pct = p.total_quantity > 0 ? (available / p.total_quantity) * 100 : 0
            return (
              <div key={p.id} className="card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{p.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{p.company?.name ?? '—'}</p>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium shrink-0">
                    {p.category}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                  <div className="bg-slate-50 rounded-lg p-2">
                    <span className="text-[10px] text-slate-400 block">Total</span>
                    <span className="text-xs font-semibold text-slate-800">{formatNumber(p.total_quantity)}</span>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2">
                    <span className="text-[10px] text-slate-400 block">Available</span>
                    <span className={cn('text-xs font-bold', available === 0 ? 'text-red-600' : pct < 20 ? 'text-orange-600' : 'text-emerald-700')}>
                      {formatNumber(available)}
                    </span>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2">
                    <span className="text-[10px] text-slate-400 block">Price</span>
                    <span className="text-xs font-semibold text-slate-800 tabular-nums">{formatCurrency(p.selling_price)}</span>
                  </div>
                </div>

                {isOwner && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Margin: <strong className="text-emerald-600 font-semibold">{formatCurrency(p.margin)}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(p)}
                        className="px-2.5 py-1 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        onClick={() => handleArchive(p.id)}
                        className="px-2.5 py-1 text-xs text-red-600 bg-red-50 hover:bg-red-100 rounded-md font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" /> Archive
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left text-xs font-medium text-slate-400 px-5 py-3.5 uppercase tracking-wide">Product</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Company</th>
                <th className="text-left text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Category</th>
                <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Total</th>
                <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Available</th>
                <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Price</th>
                {isOwner && <th className="text-right text-xs font-medium text-slate-400 px-4 py-3.5 uppercase tracking-wide">Margin</th>}
                {isOwner && <th className="px-4 py-3.5" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.length === 0 ? (
                <tr><td colSpan={isOwner ? 8 : 6} className="text-center py-12 text-sm text-slate-400">
                  <Package className="w-8 h-8 mx-auto mb-2 text-slate-200" />
                  {search ? 'No products match your search.' : 'No products yet. Add your first one!'}
                </td></tr>
              ) : filtered.map(p => {
                const available = p.total_quantity - p.sold_quantity
                const pct = p.total_quantity > 0 ? (available / p.total_quantity) * 100 : 0
                return (
                  <tr key={p.id} className="table-row-hover">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-medium text-slate-900">{p.name}</p>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-600">{p.company?.name ?? '—'}</td>
                    <td className="px-4 py-3.5"><span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-md">{p.category}</span></td>
                    <td className="px-4 py-3.5 text-right text-sm text-slate-700">{formatNumber(p.total_quantity)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <span className={cn('text-sm font-medium', available === 0 ? 'text-red-600' : pct < 20 ? 'text-orange-600' : 'text-slate-700')}>
                        {formatNumber(available)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm text-slate-700">{formatCurrency(p.selling_price)}</td>
                    {isOwner && <td className="px-4 py-3.5 text-right text-sm font-medium text-green-600">{formatCurrency(p.margin)}</td>}
                    {isOwner && (
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <button onClick={() => openEdit(p)} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handleArchive(p.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && isOwner && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">{editProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1.5">Product Name *</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none" placeholder="e.g. Solar Panel 300W" />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1.5">Company</label>
                <div className="relative">
                  <select value={form.company_id} onChange={e => setForm(f => ({ ...f, company_id: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-green-400 outline-none appearance-none bg-white">
                    <option value="">Select company</option>
                    {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1.5">Category *</label>
                <div className="relative">
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-green-400 outline-none appearance-none bg-white">
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1.5">Total Qty *</label>
                  <input required type="number" min="0" value={form.total_quantity} onChange={e => setForm(f => ({ ...f, total_quantity: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-green-400 outline-none" placeholder="0" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1.5">Price (₹) *</label>
                  <input required type="number" min="0" value={form.selling_price} onChange={e => setForm(f => ({ ...f, selling_price: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-green-400 outline-none" placeholder="0" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1.5">Margin (₹)</label>
                <input type="number" min="0" value={form.margin} onChange={e => setForm(f => ({ ...f, margin: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-green-400 outline-none" placeholder="0" />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2.5 rounded-lg">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editProduct ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
