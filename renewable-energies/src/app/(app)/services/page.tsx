'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatDate, cn } from '@/lib/utils'
import {
  ClipboardList, Phone, MapPin, Package, Clock, CheckCircle2,
  Search, Pencil, X, Loader2, User, AlertCircle, Wrench, Calendar,
  MessageSquare
} from 'lucide-react'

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

      {/* 2. KPI SUMMARY METRICS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-4">
          <span className="text-xs text-slate-500 block">Total Work Orders</span>
          <span className="text-2xl font-bold text-slate-900 mt-1 block font-mono">
            {jobs.length} Jobs
          </span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            Generated from recorded sales
          </span>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-amber-800 font-bold uppercase tracking-wider">
              Pending Technician Action
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
          </div>
          <span className="text-2xl font-bold text-amber-600 mt-1 block font-mono">
            {pendingCount} Awaiting Service
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Immediate dispatch required
          </span>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-800 font-bold uppercase tracking-wider">
              Completed &amp; Reviewed
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-2xl font-bold text-emerald-600 mt-1 block font-mono">
            {doneCount} Completed
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Customer sign-off received
          </span>
        </div>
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
          {(['All', 'Pending', 'Done'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={cn(
                'px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer',
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {st === 'All' ? 'All Jobs' : st}
            </button>
          ))}
        </div>
      </div>

      {/* 4. HIGH-HIERARCHY SERVICE CARDS LIST (CUSTOMER & JOB DETAILS FIRST) */}
      <div className="space-y-3.5">
        {filtered.length === 0 ? (
          <div className="card p-16 text-center">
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
                  'card p-5 transition-all shadow-xs',
                  isPending
                    ? 'border-l-4 border-l-amber-500 hover:border-slate-300'
                    : 'border-l-4 border-l-emerald-500 hover:border-slate-300'
                )}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* PRIMARY VISUAL ANCHOR: CUSTOMER & SITE ADDRESS */}
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm',
                        isPending
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      )}
                    >
                      {job.customer_name?.charAt(0)?.toUpperCase() || 'C'}
                    </div>

                    <div className="min-w-0 flex-1">
                      {/* Name & Status Row */}
                      <div className="flex items-center gap-2.5 mb-1.5">
                        <h3 className="text-base font-bold text-slate-950 truncate">
                          {job.customer_name}
                        </h3>

                        <span
                          className={cn(
                            'text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 uppercase tracking-wider',
                            isPending
                              ? 'bg-amber-100 text-amber-900 border border-amber-200'
                              : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                          )}
                        >
                          {isPending ? (
                            <>
                              <Clock className="w-3 h-3 text-amber-700 animate-pulse" />
                              Pending Service
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                              Completed
                            </>
                          )}
                        </span>

                        <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                          Created {formatDate(job.created_at)}
                        </span>
                      </div>

                      {/* Contact & Location Badges */}
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <a
                          href={`tel:${job.customer_phone}`}
                          className="inline-flex items-center gap-1.5 font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md border border-emerald-200 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{job.customer_phone}</span>
                        </a>

                        {job.customer_address ? (
                          <div className="inline-flex items-center gap-1.5 text-slate-700 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
                            <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                            <span className="font-medium truncate max-w-sm">{job.customer_address}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            No site address recorded
                          </span>
                        )}
                      </div>

                      {/* Owner's Note for Technician */}
                      {job.notes && (
                        <div className="mt-3 p-2.5 bg-amber-50/80 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
                          <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <strong className="font-bold">Instructions for Technician:</strong>{' '}
                            <span>{job.notes}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* SECONDARY VISUAL ANCHOR: EQUIPMENT & ACTION BUTTON */}
                  <div className="flex items-center gap-3 lg:border-l lg:border-slate-100 lg:pl-6 shrink-0">
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 min-w-[200px]">
                      <span className="text-[10px] text-slate-400 uppercase font-mono block">
                        Equipment to Service
                      </span>
                      <strong className="text-xs text-slate-900 block truncate font-bold mt-0.5">
                        {job.product_name ?? 'General Service Inspection'}
                      </strong>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        Work Order #{job.id.slice(0, 8)}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setEditJob(job)
                        setNotes(job.notes ?? '')
                      }}
                      className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Add or update instructions for technician"
                    >
                      <Pencil className="w-3.5 h-3.5 text-slate-500" />
                      <span>{job.notes ? 'Edit Note' : 'Add Note'}</span>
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
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Technician Instructions</h2>
              <button onClick={() => setEditJob(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-mono block">Customer &amp; Equipment</span>
                <strong className="text-sm text-slate-900 block font-bold mt-0.5">
                  {editJob.customer_name}
                </strong>
                <span className="text-xs text-slate-600 block">
                  {editJob.product_name}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Notes / Special Instructions for Field Visit:
                </label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none resize-none"
                  placeholder="e.g. Call 30 mins before arrival, customer requested water hardness check, bring extra 1-inch connectors..."
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditJob(null)}
                  className="flex-1 px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveNotes}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-lg transition-colors cursor-pointer"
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
