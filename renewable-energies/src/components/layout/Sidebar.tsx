'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Package, ShoppingCart, Building2,
  TrendingDown, Warehouse, Zap, Wrench, Star, ClipboardList, QrCode, X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Role } from '@/lib/types'

const ownerNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/warehouse', label: 'Warehouse', icon: Warehouse },
  { href: '/products', label: 'Products', icon: Package },
  { href: '/inventory', label: 'Inventory QR', icon: QrCode },
  { href: '/sales', label: 'Sales', icon: ShoppingCart },
  { href: '/services', label: 'Services', icon: ClipboardList },
  { href: '/reviews', label: 'Reviews', icon: Star },
  { href: '/companies', label: 'Companies', icon: Building2 },
  { href: '/dead-stock', label: 'Dead Stock', icon: TrendingDown },
]

const workerNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/sales', label: 'Record Sale', icon: ShoppingCart },
  { href: '/sales/history', label: 'My Sales', icon: TrendingDown },
]

const technicianNav = [
  { href: '/technician', label: 'My Jobs', icon: Wrench },
  { href: '/technician/done', label: 'Completed', icon: Star },
]

const roleColors: Record<Role, { bg: string; text: string; dot: string; label: string }> = {
  owner: { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-500', label: 'Owner' },
  worker: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', label: 'Worker' },
  technician: { bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-500', label: 'Technician' },
}

export interface SidebarProps {
  role: Role
  isOpen?: boolean
  onClose?: () => void
}

export default function Sidebar({ role, isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname()
  const navItems = role === 'owner' ? ownerNav : role === 'technician' ? technicianNav : workerNav
  const roleStyle = roleColors[role]

  return (
    <>
      {/* Mobile backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar: drawer on mobile (< lg), static on desktop (lg+) */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[240px] bg-white border-r border-slate-200 flex flex-col h-full shadow-2xl transition-transform duration-300 ease-in-out',
          'lg:static lg:translate-x-0 lg:shadow-none lg:w-[220px] lg:z-auto shrink-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo + Mobile Close Button */}
        <div className="h-14 flex items-center justify-between px-5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-amber-400 via-emerald-500 to-teal-500 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/20 ring-1 ring-emerald-400/30">
              <Zap className="w-4 h-4 text-white drop-shadow-xs" fill="currentColor" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 leading-none">Renewable</p>
              <p className="text-[10px] font-semibold text-emerald-600 mt-0.5 leading-none">Energies</p>
            </div>
          </div>
          {/* Close button visible only on mobile */}
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || (href !== '/dashboard' && href !== '/technician' && pathname.startsWith(href))
              || (href === '/technician' && pathname === '/technician')
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 lg:py-2 rounded-lg text-sm transition-all group',
                  isActive
                    ? 'bg-green-50 text-green-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )}
              >
                <Icon className={cn('w-4 h-4 shrink-0 transition-colors', isActive ? 'text-green-600' : 'text-slate-400 group-hover:text-slate-600')} />
                {label}
              </Link>
            )
          })}
        </nav>

        {/* Role badge */}
        <div className="px-4 py-4 border-t border-slate-100 shrink-0">
          <div className={cn('text-xs font-medium px-2.5 py-1.5 rounded-md inline-flex items-center gap-1.5', roleStyle.bg, roleStyle.text)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', roleStyle.dot)} />
            {roleStyle.label}
          </div>
        </div>
      </aside>
    </>
  )
}
