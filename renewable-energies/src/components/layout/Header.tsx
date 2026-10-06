'use client'

import { useAuth } from '@/lib/AuthContext'
import { LogOut, Menu } from 'lucide-react'
import type { Profile } from '@/lib/types'

export interface HeaderProps {
  profile: Profile
  onOpenSidebar?: () => void
}

export default function Header({ profile, onOpenSidebar }: HeaderProps) {
  const { logout } = useAuth()

  const initials = profile.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-3 sm:px-6 shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors -ml-1 cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="text-slate-800 font-semibold text-xs sm:text-sm truncate">
          Main Warehouse
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-sm font-medium text-slate-900 leading-none truncate max-w-[140px] md:max-w-[200px]">{profile.name}</p>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-none truncate max-w-[140px] md:max-w-[200px]">{profile.email}</p>
          </div>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 hover:text-red-600 hover:bg-red-50 px-2 sm:px-2.5 py-1.5 rounded-lg transition-colors ml-1 cursor-pointer"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  )
}
