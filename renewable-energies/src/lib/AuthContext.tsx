'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import { Zap } from 'lucide-react'

interface AuthContext {
  profile: Profile | null
  supabase: ReturnType<typeof createClient>
  logout: () => void
}

const AuthCtx = createContext<AuthContext | null>(null)

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-200 animate-pulse">
          <Zap className="w-5 h-5 text-white" fill="currentColor" />
        </div>
        <p className="text-sm text-slate-400">Loading...</p>
      </div>
    </div>
  )
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  const [profile, setProfile] = useState<Profile | null>(null)
  const [ready, setReady] = useState(false)

  async function fetchProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (error) {
      console.error('Error fetching profile:', error.message)
    }
    return data
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const p = await fetchProfile(session.user.id)
        setProfile(p)
      }
      setReady(true)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const p = await fetchProfile(session.user.id)
        setProfile(p)
      } else {
        setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!ready) return
    // TEMP: design-preview route exempt from the auth redirect.
    if (['/chart-check','/arc-check','/charts-all','/width-probe'].some(p => pathname.startsWith(p))) return
    if (!profile && !pathname.startsWith('/login') && pathname !== '/') {
      router.replace('/login')
    }
    if (profile && pathname === '/login') {
      router.replace(profile.role === 'technician' ? '/technician' : '/dashboard')
    }
  }, [ready, profile, pathname, router])

  async function logout() {
    await supabase.auth.signOut()
    setProfile(null)
    router.replace('/login')
  }

  if (!ready) return pathname === '/' ? null : <LoadingScreen />
  // TEMP: design-preview route renders without a session.
  if (['/chart-check','/arc-check','/charts-all','/width-probe'].some(p => pathname.startsWith(p))) {
    return <AuthCtx.Provider value={{ profile, supabase, logout }}>{children}</AuthCtx.Provider>
  }
  if (!profile && !pathname.startsWith('/login') && pathname !== '/') return <LoadingScreen />

  return (
    <AuthCtx.Provider value={{ profile, supabase, logout }}>
      {children}
    </AuthCtx.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
