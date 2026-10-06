'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import { formatDate, cn } from '@/lib/utils'
import { Star, Eye, EyeOff, Trash2 } from 'lucide-react'

export default function ReviewsPage() {
  const { supabase } = useAuth()
  const [reviews, setReviews] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    const { data } = await supabase.from('reviews').select('*').order('created_at', { ascending: false })
    setReviews(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function toggle(id: string, current: boolean) {
    await supabase.from('reviews').update({ is_visible: !current }).eq('id', id)
    setReviews(rs => rs.map(r => r.id === id ? { ...r, is_visible: !current } : r))
  }

  async function deleteReview(id: string) {
    if (!confirm('Delete this review permanently?')) return
    await supabase.from('reviews').delete().eq('id', id)
    setReviews(rs => rs.filter(r => r.id !== id))
  }

  const visible = reviews.filter(r => r.is_visible).length
  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '—'

  if (loading) return (
    <div className="space-y-5 fade-in">
      <div className="h-8 w-40 bg-slate-100 rounded-lg animate-pulse" />
      <div className="card h-64 animate-pulse bg-slate-50" />
    </div>
  )

  return (
    <div className="space-y-5 fade-in">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Customer Reviews</h1>
        <p className="text-sm text-slate-500 mt-0.5">{reviews.length} total · {visible} visible on homepage · ⭐ {avgRating} avg</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
        <div className="card p-3 sm:p-4 text-center">
          <p className="text-xl sm:text-2xl font-semibold text-slate-900 font-mono">{reviews.length}</p>
          <p className="text-xs text-slate-400 mt-1">Total Reviews</p>
        </div>
        <div className="card p-3 sm:p-4 text-center">
          <p className="text-xl sm:text-2xl font-semibold text-green-600 font-mono">{visible}</p>
          <p className="text-xs text-slate-400 mt-1">Visible on Homepage</p>
        </div>
        <div className="card p-3 sm:p-4 text-center">
          <p className="text-xl sm:text-2xl font-semibold text-amber-500 font-mono">{avgRating} ⭐</p>
          <p className="text-xs text-slate-400 mt-1">Avg Rating</p>
        </div>
      </div>

      <div className="space-y-3">
        {reviews.length === 0 ? (
          <div className="card p-12 text-center text-sm text-slate-400">No reviews yet. They appear here after a technician completes a service job.</div>
        ) : reviews.map(review => (
          <div key={review.id} className={cn('card p-4 sm:p-5 transition-all', !review.is_visible && 'opacity-50')}>
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1.5">
                  <p className="text-sm font-semibold text-slate-900 truncate">{review.customer_name}</p>
                  <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0', review.is_visible ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500')}>
                    {review.is_visible ? 'Visible' : 'Hidden'}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums shrink-0">{formatDate(review.created_at)}</span>
                </div>
                <div className="flex items-center gap-0.5 mb-2">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} className={cn('w-3.5 h-3.5', s <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200')} />
                  ))}
                </div>
                <p className="text-sm text-slate-600 italic">&ldquo;{review.review_text}&rdquo;</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => toggle(review.id, review.is_visible)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                  title={review.is_visible ? 'Hide from homepage' : 'Show on homepage'}>
                  {review.is_visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button onClick={() => deleteReview(review.id)}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
