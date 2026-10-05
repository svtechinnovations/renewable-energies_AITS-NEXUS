'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { Building2, Plus, Pencil, X, Loader2, Check } from 'lucide-react'

export default function CompaniesPage() {
  const { supabase } = useAuth()
  const [companies, setCompanies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editCompany, setEditCompany] = useState<any>(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    const { data } = await supabase.from('companies').select('*').order('name')
    setCompanies(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function openAdd() { setEditCompany(null); setName(''); setShowModal(true) }
  function openEdit(c: any) { setEditCompany(c); setName(c.name); setShowModal(true) }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    if (editCompany) {
      await supabase.from('companies').update({ name }).eq('id', editCompany.id)
    } else {
      await supabase.from('companies').insert({ name })
    }
    await load()
    setSaving(false)
    setShowModal(false)
  }

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-40 bg-slate-100 rounded-lg animate-pulse" />
      <div className="grid grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <div key={i} className="card h-32 animate-pulse bg-slate-50" />)}</div>
    </div>
  )

  return (
    <div className="space-y-5 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Companies</h1>
          <p className="text-sm text-slate-500 mt-0.5">{companies.length} companies registered</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-4 h-4" /> Add Company
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {companies.map(c => (
          <div key={c.id} className="card p-5 card-hover transition-all">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                <Building2 className="w-5 h-5 text-green-600" />
              </div>
              <button onClick={() => openEdit(c)} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors">
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mt-3">
              <h3 className="text-base font-semibold text-slate-900">{c.name}</h3>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-green-500" />
              <span className="text-xs text-slate-400">Active</span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">{editCompany ? 'Edit Company' : 'Add Company'}</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1.5">Company Name *</label>
                <input required autoFocus value={name} onChange={e => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none"
                  placeholder="e.g. Pentair, HM, ORG" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2.5 rounded-lg">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editCompany ? 'Save' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
