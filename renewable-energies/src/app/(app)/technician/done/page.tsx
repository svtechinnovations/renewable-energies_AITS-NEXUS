'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatDate, cn } from '@/lib/utils'
import { Star, CheckCircle2, Phone, Package } from 'lucide-react'

export default function TechnicianDonePage() {
  const { supabase } = useAuth()
  const [jobs, setJobs] = useState<any[]>([])
  const [reviews, setReviews] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: j }, { data: r }] = await Promise.all([
        supabase.from('service_jobs').select('*').eq('status', 'Done').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      ])
      setJobs(j ?? [])
      setReviews(r ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const reviewMap = Object.fromEntries(reviews.map(r => [r.service_job_id, r]))
  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '—'

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-48 bg-slate-100 rounded-lg animate-pulse" />
      <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-slate-50" />)}</div>
    </div>
  )

  return (
    <div className="space-y-5 fade-in">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Completed Jobs</h1>
        <p className="text-sm text-slate-500 mt-0.5">{jobs.length} jobs done · Avg rating: ⭐ {avgRating}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-semibold text-green-600">{jobs.length}</p>
          <p className="text-xs text-slate-400 mt-1">Jobs Completed</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-semibold text-amber-500">{avgRating} <span className="text-lg">⭐</span></p>
          <p className="text-xs text-slate-400 mt-1">Average Rating</p>
        </div>
      </div>

      <div className="space-y-3">
        {jobs.length === 0 ? (
          <div className="card p-12 text-center text-sm text-slate-400">No completed jobs yet.</div>
        ) : jobs.map(job => {
          const review = reviewMap[job.id]
          return (
            <div key={job.id} className="card p-5">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">{job.customer_name}</p>
                    <span className="text-xs text-slate-400">{formatDate(job.created_at)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                    <a
                      href={`tel:${job.customer_phone}`}
                      className="flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-600 tabular-nums font-medium"
                    >
                      <Phone className="w-3 h-3 text-slate-400" />
                      {job.customer_phone}
                    </a>
                    <span className="flex items-center gap-1 text-xs text-slate-500">
                      <Package className="w-3 h-3 text-slate-400" />
                      {job.product_name}
                    </span>
                  </div>
                  {review && (
                    <div className="mt-3 bg-amber-50 rounded-lg p-3">
                      <div className="flex items-center gap-1 mb-1">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} className={cn('w-3.5 h-3.5', s <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200')} />
                        ))}
                      </div>
                      <p className="text-xs text-slate-700 italic">&ldquo;{review.review_text}&rdquo;</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
