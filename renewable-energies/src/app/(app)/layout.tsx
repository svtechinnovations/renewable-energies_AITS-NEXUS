'use client'

import { useAuth } from '@/lib/AuthContext'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth()
  if (!profile) return null

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar role={profile.role} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header profile={profile} />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
