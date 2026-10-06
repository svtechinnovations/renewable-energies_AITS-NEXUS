'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatDate, cn } from '@/lib/utils'
import {
  Wrench, Phone, MapPin, Package, CheckCircle, Star, X,
  Loader2, QrCode, ScanLine, AlertCircle, ShieldCheck, ShieldAlert
} from 'lucide-react'
import dynamic from 'next/dynamic'

const QrScanner = dynamic(() => import('@/components/QrScanner'), { ssr: false })

// ─── QR verification step per job ───────────────────────────────────────────
type QrVerifyState = 'idle' | 'scanning' | 'verifying' | 'verified' | 'tamper'

export default function TechnicianPage() {
  const { profile, supabase } = useAuth()
  const [jobs, setJobs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [reviewJob, setReviewJob] = useState<any>(null)
  const [form, setForm] = useState({ customer_name: '', rating: 5, review_text: '' })
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  // QR verification state — tracks which job is being verified
  const [verifyingJobId, setVerifyingJobId] = useState<string | null>(null)
  const [showScanner, setShowScanner] = useState(false)
  const [qrStates, setQrStates] = useState<Record<string, QrVerifyState>>({})
  const [qrErrors, setQrErrors] = useState<Record<string, string>>({})

  async function load() {
    const { data } = await supabase
      .from('service_jobs')
      .select('*')
      .eq('status', 'Pending')
      .order('created_at', { ascending: false })
    setJobs(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  // ─── QR Verify flow ─────────────────────────────────────────────────────
  function startVerify(job: any) {
    setVerifyingJobId(job.id)
    setQrStates(s => ({ ...s, [job.id]: 'scanning' }))
    setQrErrors(e => ({ ...e, [job.id]: '' }))
    setShowScanner(true)
  }

  const handleVerifyScan = useCallback(async (rawToken: string) => {
    if (!verifyingJobId) return
    setShowScanner(false)
    setQrStates(s => ({ ...s, [verifyingJobId]: 'verifying' }))

    const token = rawToken.trim()

    // Look up the inventory item by token
    const { data: item, error } = await supabase
      .from('inventory_items')
      .select('id, token, status, sale_id')
      .eq('token', token)
      .single()

    if (error || !item) {
      setQrStates(s => ({ ...s, [verifyingJobId]: 'tamper' }))
      setQrErrors(e => ({ ...e, [verifyingJobId]: '⚠️ QR code not found in database. This product may be a counterfeit!' }))
      return
    }

    // Get the sale_id from the service_job → find the inventory item linked to that sale
    const job = jobs.find(j => j.id === verifyingJobId)
    if (!job?.sale_id) {
      // No QR system used when this sale was made — allow pass-through
      setQrStates(s => ({ ...s, [verifyingJobId]: 'verified' }))
      return
    }

    // Check: does the scanned token's sale_id match this job's sale_id?
    if (item.sale_id !== job.sale_id) {
      setQrStates(s => ({ ...s, [verifyingJobId]: 'tamper' }))
      setQrErrors(e => ({
        ...e, [verifyingJobId]:
          '🚨 TAMPER ALERT! This QR code does NOT match the original sold product. The product may have been swapped. Contact the owner immediately!'
      }))
      return
    }

    // All good!
    setQrStates(s => ({ ...s, [verifyingJobId]: 'verified' }))

    // Also mark the unit as INSTALLED
    await supabase
      .from('inventory_items')
      .update({ status: 'INSTALLED', installed_at: new Date().toISOString() })
      .eq('id', item.id)

  }, [verifyingJobId, jobs, supabase])

  // ─── Review flow ─────────────────────────────────────────────────────────
  function openReview(job: any) {
    setReviewJob(job)
    setForm({ customer_name: job.customer_name, rating: 5, review_text: '' })
    setSubmitted(false)
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    await supabase.from('reviews').insert({
      service_job_id: reviewJob.id,
      customer_name: form.customer_name,
      rating: form.rating,
      review_text: form.review_text,
      is_visible: true,
    })

    await supabase.from('service_jobs').update({ status: 'Done' }).eq('id', reviewJob.id)

    await load()
    setSaving(false)
    setSubmitted(true)
    setTimeout(() => setReviewJob(null), 1800)
  }

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-48 bg-slate-100 rounded-lg animate-pulse" />
      <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card h-28 animate-pulse bg-slate-50" />)}</div>
    </div>
  )

  return (
    <div className="space-y-5 fade-in">
      {/* QR Scanner overlay */}
      {showScanner && (
        <QrScanner
          onScan={handleVerifyScan}
          onClose={() => {
            setShowScanner(false)
            if (verifyingJobId) setQrStates(s => ({ ...s, [verifyingJobId]: 'idle' }))
          }}
        />
      )}

      <div>
        <h1 className="text-xl font-semibold text-slate-900">My Pending Jobs</h1>
        <p className="text-sm text-slate-500 mt-0.5">{jobs.length} jobs waiting for service</p>
      </div>

      {jobs.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="w-14 h-14 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle className="w-7 h-7 text-green-500" />
          </div>
          <p className="text-base font-semibold text-slate-900">All caught up!</p>
          <p className="text-sm text-slate-400 mt-1">No pending service jobs right now.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map(job => {
            const qrState = qrStates[job.id] ?? 'idle'
            const qrError = qrErrors[job.id]
            const isVerified = qrState === 'verified'
            const isTamper = qrState === 'tamper'

            return (
              <div
                key={job.id}
                className={cn(
                  'card p-5 border-l-4 transition-all',
                  isTamper ? 'border-l-red-500 bg-red-50/30' :
                    isVerified ? 'border-l-emerald-500' : 'border-l-amber-400'
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Customer header */}
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center shrink-0">
                        <Wrench className="w-4 h-4 text-amber-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 leading-tight truncate">{job.customer_name}</p>
                        <p className="text-xs text-slate-400">{formatDate(job.created_at)}</p>
                      </div>
                    </div>

                    {/* Info badges — touch friendly on mobile */}
                    <div className="flex flex-wrap gap-2 sm:gap-3 mt-3">
                      <a
                        href={`tel:${job.customer_phone}`}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 px-3 py-1.5 rounded-lg transition-colors active:scale-95"
                        title="Tap to call customer"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{job.customer_phone}</span>
                      </a>
                      {job.customer_address && (
                        <a
                          href={`https://maps.google.com/?q=${encodeURIComponent(job.customer_address)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-sky-50 hover:text-sky-800 px-3 py-1.5 rounded-lg transition-colors active:scale-95"
                          title="Tap to open directions in Google Maps"
                        >
                          <MapPin className="w-3.5 h-3.5 text-sky-600" />
                          <span className="truncate max-w-[200px] sm:max-w-none">{job.customer_address}</span>
                        </a>
                      )}
                      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60">
                        <Package className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate max-w-[180px] sm:max-w-none">{job.product_name ?? '—'}</span>
                      </span>
                    </div>

                    {job.notes && (
                      <div className="mt-3 px-3 py-2 bg-amber-50 border border-amber-100 rounded-lg text-xs sm:text-sm text-amber-800">
                        <span className="font-semibold">⚡ Note from Owner:</span> {job.notes}
                      </div>
                    )}

                    {/* ── QR Verification section ── */}
                    <div className="mt-4">
                      {qrState === 'idle' && (
                        <button
                          onClick={() => startVerify(job)}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer active:scale-98"
                        >
                          <QrCode className="w-4 h-4 text-emerald-400" />
                          Verify Product QR Before Installation
                        </button>
                      )}

                      {qrState === 'scanning' && (
                        <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
                          <ScanLine className="w-4 h-4 text-emerald-600 animate-pulse" />
                          Opening camera…
                        </div>
                      )}

                      {qrState === 'verifying' && (
                        <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                          Checking token against database…
                        </div>
                      )}

                      {qrState === 'verified' && (
                        <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span><strong>Product Verified!</strong> QR matches original sold unit. Safe to install.</span>
                        </div>
                      )}

                      {qrState === 'tamper' && (
                        <div className="space-y-2">
                          <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-300 rounded-lg px-3 py-2.5">
                            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                            <span>{qrError}</span>
                          </div>
                          <button
                            onClick={() => startVerify(job)}
                            className="text-xs text-slate-500 underline hover:text-slate-700 cursor-pointer"
                          >
                            Try scanning again
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Done button — full width on mobile for easy thumb tapping */}
                  <div className="w-full sm:w-auto shrink-0 mt-2 sm:mt-0">
                    <button
                      onClick={() => openReview(job)}
                      disabled={!isVerified && qrState !== 'idle'}
                      className={cn(
                        'w-full sm:w-auto flex items-center justify-center gap-2 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-sm active:scale-98',
                        isVerified
                          ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                          : qrState === 'idle'
                          ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                          : 'bg-slate-300 cursor-not-allowed'
                      )}
                    >
                      <CheckCircle className="w-4 h-4" />
                      {isVerified ? 'Mark Done & Review' : 'Done — Collect Review'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewJob && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Collect Customer Review</h2>
              <button onClick={() => setReviewJob(null)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitted ? (
              <div className="p-8 sm:p-10 flex flex-col items-center gap-3 text-center">
                <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-7 h-7 text-emerald-600" />
                </div>
                <p className="text-base font-bold text-slate-900">Review Submitted!</p>
                <p className="text-xs sm:text-sm text-slate-500">Job marked as done. Review is live on the storefront.</p>
              </div>
            ) : (
              <form onSubmit={submitReview} className="p-4 sm:p-6 space-y-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:p-3.5 text-center">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-0.5">Hand phone to customer</p>
                  <p className="text-sm font-bold text-slate-900">Let {reviewJob.customer_name} rate the service</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Customer Name</label>
                  <input
                    value={form.customer_name}
                    onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-2 text-center">Rating *</label>
                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setForm(f => ({ ...f, rating: star }))}
                        className="p-1 cursor-pointer transition-transform hover:scale-110 active:scale-95"
                      >
                        <Star className={cn('w-8 h-8 sm:w-9 sm:h-9', star <= form.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200')} />
                      </button>
                    ))}
                  </div>
                  <p className="text-center text-xs font-semibold text-slate-600 mt-1.5">
                    {['', 'Poor (1/5)', 'Fair (2/5)', 'Good (3/5)', 'Very Good (4/5)', 'Excellent (5/5)'][form.rating]}
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Quick Feedback (Tap to add)</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {[
                      'Clean installation',
                      'On-time arrival',
                      'Polite technician',
                      'Explained working clearly',
                      'High water quality',
                    ].map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setForm(f => ({
                          ...f,
                          review_text: f.review_text ? `${f.review_text}. ${tag}` : tag,
                        }))}
                        className="text-[10.5px] font-medium bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 px-2 py-1 rounded-md transition-colors cursor-pointer"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                  <textarea
                    required
                    value={form.review_text}
                    onChange={e => setForm(f => ({ ...f, review_text: e.target.value }))}
                    rows={3}
                    placeholder="Share feedback on the on-site technician's work..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none resize-none"
                  />
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setReviewJob(null)}
                    className="flex-1 px-4 py-2.5 text-sm font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-2.5 rounded-xl cursor-pointer transition-all active:scale-98 shadow-sm"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    Submit Review
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
