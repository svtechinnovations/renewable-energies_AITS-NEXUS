'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/AuthContext'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import {
  LayoutDashboard, ShoppingCart, ClipboardList, Warehouse,
  TrendingDown, Wrench, Star, Menu,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Role } from '@/lib/types'

const MOBILE_NAV: Record<Role, Array<{ href?: string; label: string; icon: any; isMenu?: boolean }>> = {
  owner: [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/sales', label: 'Sales', icon: ShoppingCart },
    { href: '/services', label: 'Services', icon: ClipboardList },
    { href: '/warehouse', label: 'Stock', icon: Warehouse },
    { isMenu: true, label: 'More', icon: Menu },
  ],
  worker: [
    { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
    { href: '/sales', label: 'Record', icon: ShoppingCart },
    { href: '/sales/history', label: 'History', icon: TrendingDown },
    { isMenu: true, label: 'Menu', icon: Menu },
  ],
  technician: [
    { href: '/technician', label: 'My Jobs', icon: Wrench },
    { href: '/technician/done', label: 'Completed', icon: Star },
    { isMenu: true, label: 'Menu', icon: Menu },
  ],
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth()
  const pathname = usePathname()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  if (!profile) return null

  const navItems = MOBILE_NAV[profile.role] || MOBILE_NAV.worker

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar: drawer on mobile, static on desktop */}
      <Sidebar
        role={profile.role}
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          profile={profile}
          onOpenSidebar={() => setMobileNavOpen(true)}
        />

        <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 pb-20 lg:pb-6">
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar (thumb-friendly for smartphones) */}
        <nav
          aria-label="Mobile Navigation"
          className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg safe-area-bottom"
        >
          {navItems.map((item, idx) => {
            if (item.isMenu) {
              return (
                <button
                  key={`menu-${idx}`}
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  className="flex flex-col items-center justify-center py-1 px-2.5 rounded-lg text-slate-500 hover:text-slate-900 transition-colors min-w-[56px] cursor-pointer"
                >
                  <item.icon className="w-5 h-5 text-slate-500" />
                  <span className="text-[10px] font-medium mt-0.5 leading-none">
                    {item.label}
                  </span>
                </button>
              )
            }

            const isActive = pathname === item.href || (item.href !== '/dashboard' && item.href !== '/technician' && item.href && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href!}
                className={cn(
                  'flex flex-col items-center justify-center py-1 px-2.5 rounded-lg transition-colors min-w-[56px]',
                  isActive
                    ? 'text-emerald-600 font-semibold'
                    : 'text-slate-500 hover:text-slate-800'
                )}
              >
                <item.icon className={cn('w-5 h-5', isActive ? 'text-emerald-600 stroke-[2.2]' : 'text-slate-400')} />
                <span className="text-[10px] mt-0.5 leading-none truncate max-w-[64px]">
                  {item.label}
                </span>
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
