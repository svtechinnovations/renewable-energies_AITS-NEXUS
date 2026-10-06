'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatDate, formatCurrency, cn } from '@/lib/utils'
import {
  ClipboardList, Phone, MapPin, Clock, CheckCircle2,
  Search, Pencil, X, Loader2, MessageSquare, Wrench, CalendarDays,
  Star, Check, Sparkles,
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
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  // Review states for completed orders
  const [reviewsMap, setReviewsMap] = useState<Record<string, any>>({})
  const [reviewJob, setReviewJob] = useState<any>(null)
  const [reviewRating, setReviewRating] = useState<number>(5)
  const [reviewText, setReviewText] = useState('')
  const [reviewPublish, setReviewPublish] = useState(true)
  const [reviewSaving, setReviewSaving] = useState(false)
  const [reviewSuccess, setReviewSuccess] = useState(false)

  async function load() {
    const [jobsRes, reviewsRes] = await Promise.all([
      supabase
        .from('service_jobs')
        .select('*, sale:sales(total_amount, payment_mode, quantity_sold)')
        .order('created_at', { ascending: false }),
      supabase
        .from('reviews')
        .select('*')
    ])

    if (jobsRes.data) {
      setJobs(jobsRes.data)
    } else {
      const { data: fallback } = await supabase
        .from('service_jobs')
        .select('*')
        .order('created_at', { ascending: false })
      setJobs(fallback ?? [])
    }

    if (reviewsRes.data) {
      const map: Record<string, any> = {}
      for (const r of reviewsRes.data) {
        if (r.service_job_id) {
          map[r.service_job_id] = r
        }
      }
      setReviewsMap(map)
    }

    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function toggleStatus(job: any) {
    setUpdatingId(job.id)
    const nextStatus = job.status === 'Pending' ? 'Done' : 'Pending'
    await supabase.from('service_jobs').update({ status: nextStatus }).eq('id', job.id)
    await load()
    setUpdatingId(null)
  }

  async function submitCustomerReview(e: React.FormEvent) {
    e.preventDefault()
    if (!reviewJob) return
    setReviewSaving(true)

    const fallbackQuote = reviewRating >= 4
      ? 'System installed on-site cleanly and operation explained in detail. Highly satisfied.'
      : 'Service completed by field technician.'

    const { error } = await supabase.from('reviews').insert({
      service_job_id: reviewJob.id,
      customer_name: reviewJob.customer_name,
      rating: reviewRating,
      review_text: reviewText.trim() || fallbackQuote,
      is_visible: reviewPublish,
    })

    if (!error) {
      setReviewSuccess(true)
      await load()
      setTimeout(() => {
        setReviewJob(null)
        setReviewSuccess(false)
        setReviewText('')
        setReviewRating(5)
      }, 1200)
    }
    setReviewSaving(false)
  }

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

      {/* 4. SERVICE JOB CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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
            const isUpdating = updatingId === job.id
            const saleAmount = job.sale?.total_amount
            const initials = job.customer_name
              ? job.customer_name
                  .split(' ')
                  .filter(Boolean)
                  .map((w: string) => w[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()
              : 'C'

            return (
              <div
                key={job.id}
                className="group relative flex flex-col bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden"
              >
                {/* ── Top Section: Customer Profile & Date ── */}
                <div className="p-4 pb-3">
                  <div className="flex items-start justify-between gap-3">
                    {/* Left: Avatar + Customer Contact Info */}
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Avatar */}
                      <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 tracking-wider shadow-2xs">
                        {initials}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-[14.5px] font-bold text-slate-900 tracking-tight leading-snug truncate">
                          {job.customer_name}
                        </h3>

                        {/* Phone with icon — no redundant label */}
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-600">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <a
                            href={`tel:${job.customer_phone}`}
                            className="hover:text-slate-900 transition-colors font-medium tabular-nums"
                          >
                            {job.customer_phone || '—'}
                          </a>
                        </div>

                        {/* Address with location pin — no "site address" label */}
                        <div className="flex items-start gap-1.5 mt-1 text-xs text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-2 leading-relaxed">
                            {job.customer_address || <span className="text-slate-400 italic">No address provided</span>}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Date (top-right with calendar icon) + Status */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 font-medium tabular-nums">
                        <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                        {formatDate(job.created_at)}
                      </span>

                      {/* Status toggle pill */}
                      <button
                        type="button"
                        onClick={() => toggleStatus(job)}
                        disabled={isUpdating}
                        title="Click to toggle status"
                        className={cn(
                          'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium tracking-tight border transition-colors cursor-pointer',
                          isPending
                            ? 'bg-amber-50/80 text-amber-800 border-amber-200 hover:bg-amber-100/80'
                            : 'bg-emerald-50/80 text-emerald-800 border-emerald-200 hover:bg-emerald-100/80'
                        )}
                      >
                        {isUpdating ? (
                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                        ) : (
                          <span
                            className={cn(
                              'w-1.5 h-1.5 rounded-full',
                              isPending ? 'bg-amber-500' : 'bg-emerald-500'
                            )}
                          />
                        )}
                        <span>{isPending ? 'Pending' : 'Completed'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* ── Divider ── */}
                <div className="h-px bg-slate-100 mx-4" />

                {/* ── Bottom Section: Work Details & Amount ── */}
                <div className="p-4 pt-3 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Equipment row + Amount chip */}
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {job.product_name ?? 'General Service Inspection'}
                        </span>
                      </div>

                      {/* Blue amount badge from mockup */}
                      {saleAmount ? (
                        <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/70 tabular-nums">
                          {formatCurrency(saleAmount)}
                        </span>
                      ) : null}
                    </div>

                    {/* Work Notes / Instructions */}
                    {job.notes ? (
                      <div className="bg-slate-50/90 border border-slate-100 rounded-xl p-2.5 text-[11.5px] text-slate-600 leading-relaxed mb-3">
                        <div className="flex items-start gap-2">
                          <MessageSquare className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                          <p className="flex-1 whitespace-pre-wrap">{job.notes}</p>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditJob(job)
                          setNotes('')
                        }}
                        className="w-full mb-3 text-left py-2 px-3 rounded-xl border border-dashed border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 transition-colors text-[11.5px] text-slate-400 flex items-center justify-between cursor-pointer"
                      >
                        <span>No work instructions added</span>
                        <span className="text-slate-500 hover:text-slate-700 font-medium">
                          + Add notes
                        </span>
                      </button>
                    )}
                  </div>

                  {/* ── Customer Review Section for Completed Orders ── */}
                  {!isPending && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                      {reviewsMap[job.id] ? (
                        <div className="rounded-xl bg-amber-50/50 border border-amber-200/60 p-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star
                                  key={s}
                                  className={cn(
                                    'w-3 h-3',
                                    s <= reviewsMap[job.id].rating
                                      ? 'text-amber-400 fill-amber-400'
                                      : 'text-slate-200'
                                  )}
                                />
                              ))}
                              <span className="text-[11px] font-bold text-amber-900 ml-1">
                                {reviewsMap[job.id].rating}.0
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                              <Check className="w-2.5 h-2.5" />
                              Verified Review
                            </span>
                          </div>
                          <p className="text-[11.5px] text-slate-700 mt-1.5 italic leading-relaxed">
                            &ldquo;{reviewsMap[job.id].review_text}&rdquo;
                          </p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewJob(job)
                            setReviewRating(5)
                            setReviewText('')
                          }}
                          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100/80 text-amber-800 border border-amber-200/80 transition-all cursor-pointer shadow-2xs group"
                        >
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 group-hover:scale-110 transition-transform" />
                          <span>Collect Customer Review</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* ── Card Action Bar ── */}
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 mt-auto">
                    <a
                      href={`tel:${job.customer_phone}`}
                      className="inline-flex items-center justify-center gap-1.5 flex-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors active:scale-98"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>Call</span>
                    </a>

                    <a
                      href={`https://wa.me/${(job.customer_phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Hello ${job.customer_name}, regarding your service order for ${
                          job.product_name || 'equipment'
                        } from Renewable Energies...`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 flex-1 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50/50 hover:bg-emerald-100/60 border border-emerald-200/70 transition-colors active:scale-98"
                    >
                      <span>WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        setEditJob(job)
                        setNotes(job.notes ?? '')
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200/80 transition-colors cursor-pointer active:scale-98"
                    >
                      <Pencil className="w-3.5 h-3.5 text-slate-400" />
                      <span>Edit</span>
                    </button>
                  </div>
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

      {/* 6. COLLECT CUSTOMER REVIEW MODAL */}
      {reviewJob && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Take Customer Review</h2>
                  <p className="text-[11px] text-slate-500">
                    Record on-site feedback from customer on behalf of field technician
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReviewJob(null)}
                aria-label="Close"
                className="text-slate-400 hover:text-slate-600 shrink-0 cursor-pointer p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={submitCustomerReview} className="p-5 sm:p-6 space-y-4">
              {/* Customer Banner */}
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Customer &amp; Equipment
                  </span>
                  <strong className="text-sm font-bold text-slate-900 block mt-0.5">
                    {reviewJob.customer_name}
                  </strong>
                  <span className="text-xs text-slate-600 block">
                    {reviewJob.product_name ?? 'Solar / Water Equipment'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  <Check className="w-3 h-3 text-emerald-600" />
                  Service Done
                </span>
              </div>

              {/* Star Rating */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-2">
                  Customer Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                    >
                      <Star
                        className={cn(
                          'w-7 h-7 transition-transform hover:scale-110',
                          star <= reviewRating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-200'
                        )}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-slate-700">
                    {reviewRating === 5 && '⭐⭐⭐⭐⭐ 5.0 — Outstanding'}
                    {reviewRating === 4 && '⭐⭐⭐⭐ 4.0 — Very Good'}
                    {reviewRating === 3 && '⭐⭐⭐ 3.0 — Satisfactory'}
                    {reviewRating === 2 && '⭐⭐ 2.0 — Needs Improvement'}
                    {reviewRating === 1 && '⭐ 1.0 — Unsatisfactory'}
                  </span>
                </div>
              </div>

              {/* Quick Feedback Chips */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Tap-to-add Customer Feedback points:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Prompt on-time arrival & clean installation',
                    'Tested water hardness / TDS on-site',
                    'Solar generation synced with net-meter smoothly',
                    'Explained operation & warranty clearly',
                    'Courteous technician & zero mess left',
                  ].map(chip => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setReviewText(prev => (prev ? `${prev}. ${chip}` : chip))
                      }}
                      className="text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Review Text */}
              <div>
                <label htmlFor="review-text" className="text-xs font-bold text-slate-700 block mb-1.5">
                  Customer Comments / Verbal Feedback
                </label>
                <textarea
                  id="review-text"
                  value={reviewText}
                  onChange={e => setReviewText(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none resize-none leading-relaxed"
                  placeholder="e.g. Technician arrived on time, installed the softener cleanly, and demonstrated how to regenerate salt. Very pleased with the service."
                />
              </div>

              {/* Publish to homepage toggle */}
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={reviewPublish}
                  onChange={e => setReviewPublish(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                />
                <span className="text-xs text-slate-600 font-medium">
                  Publish to website homepage reviews
                </span>
              </label>

              {/* Actions */}
              <div className="flex gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReviewJob(null)}
                  className="flex-1 px-4 py-2.5 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSaving || reviewSuccess}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 text-white text-xs font-bold py-2.5 rounded-xl transition-all cursor-pointer shadow-sm',
                    reviewSuccess
                      ? 'bg-emerald-600'
                      : 'bg-slate-900 hover:bg-slate-800'
                  )}
                >
                  {reviewSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {reviewSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Review Saved &amp; Published!
                    </>
                  ) : (
                    'Submit Customer Review'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
