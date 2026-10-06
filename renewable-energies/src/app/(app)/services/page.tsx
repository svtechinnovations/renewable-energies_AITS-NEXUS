'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatDate, cn } from '@/lib/utils'
import {
  ClipboardList, Phone, MapPin, Clock, CheckCircle2,
  Search, Pencil, X, Loader2, MessageSquare, Wrench, Hash, CalendarDays,
} from 'lucide-react'
import VisualChart from '@/components/charts/VisualChart'

export default function ServicesPage() {
  const { supabase } = useAuth()
  const [jobs, setJobs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Done'>('All')
  const [editJob, setEditJob] = useState<any>(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    const { data } = await supabase
      .from('service_jobs')
      .select('*')
      .order('created_at', { ascending: false })
    setJobs(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = jobs.filter(j => {
    const matchSearch =
      j.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
      j.product_name?.toLowerCase().includes(search.toLowerCase()) ||
      j.customer_phone?.includes(search) ||
      j.customer_address?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'All' || j.status === statusFilter
    return matchSearch && matchStatus
  })

  const pendingCount = jobs.filter(j => j.status === 'Pending').length
  const doneCount = jobs.filter(j => j.status === 'Done').length

  async function saveNotes() {
    setSaving(true)
    await supabase.from('service_jobs').update({ notes }).eq('id', editJob.id)
    await load()
    setSaving(false)
    setEditJob(null)
  }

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
      {/* 1. HEADER */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Field Services &amp; Installations
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Track on-site technician service requests, customer locations, and completion status
        </p>
      </div>

      {/* 2. KPI SUMMARY METRICS + WORKLOAD CHART */}
      <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
        <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Total work orders */}
          <div className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs text-slate-500 leading-none">Total Work Orders</span>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 text-slate-500 shrink-0">
                <ClipboardList className="w-3.5 h-3.5" />
              </span>
            </div>
            <span className="text-2xl font-bold text-slate-900 mt-2.5 block font-mono leading-none">
              {jobs.length}
            </span>
            <span className="text-[11px] text-slate-400 mt-1.5 block">
              Generated from recorded sales
            </span>
          </div>

          {/* Pending */}
          <div className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs text-slate-500 leading-none">Pending Technician Action</span>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-50 text-amber-600 shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </span>
            </div>
            <span className="text-2xl font-bold text-amber-600 mt-2.5 block font-mono leading-none">
              {pendingCount}
            </span>
            <span className="text-[11px] text-slate-400 mt-1.5 block">
              Immediate dispatch required
            </span>
          </div>

          {/* Completed */}
          <div className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs text-slate-500 leading-none">Completed &amp; Reviewed</span>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            </div>
            <span className="text-2xl font-bold text-emerald-600 mt-2.5 block font-mono leading-none">
              {doneCount}
            </span>
            <span className="text-[11px] text-slate-400 mt-1.5 block">
              Customer sign-off received
            </span>
          </div>
        </div>

        <VisualChart
          type="doughnut"
          title="Workload Split"
          description="Jobs awaiting action vs completed"
          labels={['Pending', 'Completed']}
          series={[{ label: 'Jobs', values: [pendingCount, doneCount], color: '#f59e0b' }]}
          height={150}
          showValuesList
        />
      </div>

      {/* 3. SEARCH & STATUS FILTER BAR */}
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
          {(['All', 'Pending', 'Done'] as const).map(st => {
            const count = st === 'All' ? jobs.length : st === 'Pending' ? pendingCount : doneCount
            const active = statusFilter === st
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer',
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {st === 'All' ? 'All Jobs' : st}
                <span
                  className={cn(
                    'text-[10px] font-bold px-1.5 py-0.5 rounded',
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 4. SERVICE JOB CARDS — Redesigned Customer Detail Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full card p-16 text-center">
            <ClipboardList className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No service jobs found</p>
            <p className="text-xs text-slate-400 mt-1">
              Service jobs are created automatically when sales are confirmed.
            </p>
          </div>
        ) : (
          filtered.map(job => {
            const isPending = job.status === 'Pending'
            return (
              <div
                key={job.id}
                className={cn(
                  'relative flex flex-col rounded-2xl overflow-hidden border bg-white shadow-sm hover:shadow-md transition-all duration-200',
                  isPending ? 'border-amber-200 hover:border-amber-300' : 'border-emerald-200 hover:border-emerald-300'
                )}
              >
                {/* ── Coloured Status Bar at top ── */}
                <div className={cn(
                  'h-1 w-full',
                  isPending
                    ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                    : 'bg-gradient-to-r from-emerald-400 to-teal-500'
                )} />

                {/* ── Card Header: Avatar + Name + Status badge ── */}
                <div className="flex items-start gap-3 px-4 pt-4 pb-3">
                  {/* Avatar */}
                  <div className={cn(
                    'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-black text-base border-2 shadow-sm',
                    isPending
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  )}>
                    {job.customer_name?.charAt(0)?.toUpperCase() || 'C'}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-extrabold text-slate-900 leading-tight truncate">
                        {job.customer_name}
                      </h3>
                      {/* Status Badge */}
                      <span className={cn(
                        'shrink-0 inline-flex items-center gap-1 text-[9.5px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider border',
                        isPending
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      )}>
                        {isPending
                          ? <><Clock className="w-2.5 h-2.5" /> Pending</>
                          : <><CheckCircle2 className="w-2.5 h-2.5" /> Done</>
                        }
                      </span>
                    </div>
                    {/* Phone — large & tappable */}
                    <a
                      href={`tel:${job.customer_phone}`}
                      className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600 hover:text-emerald-700 transition-colors tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {job.customer_phone ?? '—'}
                    </a>
                  </div>
                </div>

                {/* ── Divider ── */}
                <div className="mx-4 border-t border-slate-100" />

                {/* ── Info Rows ── */}
                <div className="px-4 py-3 space-y-2.5">
                  {/* Address */}
                  <div className="flex items-start gap-2.5">
                    <span className={cn(
                      'mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0',
                      isPending ? 'bg-amber-50' : 'bg-slate-100'
                    )}>
                      <MapPin className={cn('w-3.5 h-3.5', isPending ? 'text-amber-600' : 'text-slate-500')} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Site Address</span>
                      <span className="block text-[12.5px] text-slate-700 leading-snug mt-0.5">
                        {job.customer_address || <span className="text-slate-400 italic">Not recorded</span>}
                      </span>
                    </div>
                  </div>

                  {/* Product / Equipment */}
                  <div className="flex items-start gap-2.5">
                    <span className={cn(
                      'mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0',
                      isPending ? 'bg-amber-50' : 'bg-slate-100'
                    )}>
                      <Wrench className={cn('w-3.5 h-3.5', isPending ? 'text-amber-600' : 'text-slate-500')} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Equipment to Install</span>
                      <span className="block text-[12.5px] font-semibold text-slate-800 leading-snug mt-0.5">
                        {job.product_name ?? 'General Service Inspection'}
                      </span>
                    </div>
                  </div>

                  {/* Date Raised */}
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <CalendarDays className="w-3.5 h-3.5 text-slate-500" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Work Order Raised</span>
                      <span className="block text-[12px] text-slate-600 mt-0.5 tabular-nums">
                        {formatDate(job.created_at)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ── Notes block (if any) ── */}
                {job.notes && (
                  <div className="mx-4 mb-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 flex items-start gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="block text-[9.5px] font-bold uppercase tracking-wider text-amber-700">
                        Technician Notes
                      </span>
                      <span className="block text-[11.5px] text-amber-900 leading-snug mt-0.5">
                        {job.notes}
                      </span>
                    </div>
                  </div>
                )}

                {/* ── Job ID footer chip ── */}
                <div className="mx-4 mb-3">
                  <span className="inline-flex items-center gap-1 text-[9.5px] text-slate-400 tabular-nums">
                    <Hash className="w-3 h-3" />
                    WO-{job.id.slice(0, 8).toUpperCase()}
                  </span>
                </div>

                {/* ── Bottom Action Strip ── */}
                <div className={cn(
                  'mt-auto flex items-center gap-2 px-4 py-3 border-t',
                  isPending ? 'bg-amber-50/60 border-amber-100' : 'bg-slate-50/60 border-slate-100'
                )}>
                  {/* Call button */}
                  <a
                    href={`tel:${job.customer_phone}`}
                    className={cn(
                      'flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11.5px] font-bold transition-all active:scale-95',
                      isPending
                        ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                    )}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call Customer
                  </a>

                  {/* Notes / Instructions button */}
                  <button
                    onClick={() => {
                      setEditJob(job)
                      setNotes(job.notes ?? '')
                    }}
                    className={cn(
                      'flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11.5px] font-bold transition-all active:scale-95 cursor-pointer border',
                      isPending
                        ? 'bg-white hover:bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-transparent shadow-sm'
                    )}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {job.notes ? 'Edit Notes' : 'Add Notes'}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* 5. EDIT NOTE MODAL */}
      {editJob && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-start justify-between gap-4 p-6 border-b border-slate-100">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900">Technician Instructions</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Shown to the field technician on their job card
                </p>
              </div>
              <button
                onClick={() => setEditJob(null)}
                aria-label="Close"
                className="text-slate-400 hover:text-slate-600 shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Customer &amp; Equipment
                </span>
                <strong className="text-[13px] font-bold text-slate-900 block mt-1">
                  {editJob.customer_name}
                </strong>
                <span className="text-[12px] text-slate-600 block mt-0.5">
                  {editJob.product_name ?? 'General Service Inspection'}
                </span>
              </div>

              <div>
                <label
                  htmlFor="tech-notes"
                  className="text-xs font-bold text-slate-700 block mb-1.5"
                >
                  Notes / Special Instructions for Field Visit
                </label>
                <textarea
                  id="tech-notes"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={4}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-lg focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none resize-none leading-relaxed"
                  placeholder="e.g. Call 30 mins before arrival, customer requested water hardness check, bring extra 1-inch connectors..."
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditJob(null)}
                  className="flex-1 px-4 py-2.5 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveNotes}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Instructions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
