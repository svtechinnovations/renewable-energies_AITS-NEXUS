'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Package, ShoppingCart, Building2,
  TrendingDown, Warehouse, Zap, Wrench, Star, ClipboardList, QrCode,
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

export default function Sidebar({ role }: { role: Role }) {
  const pathname = usePathname()
  const navItems = role === 'owner' ? ownerNav : role === 'technician' ? technicianNav : workerNav
  const roleStyle = roleColors[role]

  return (
    <aside className="w-[220px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">
      {/* Logo */}
      <div className="h-14 flex items-center px-5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-green-600 rounded-lg flex items-center justify-center shadow-sm">
            <Zap className="w-4 h-4 text-white" fill="currentColor" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 leading-none">Renewable</p>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-none">Energies</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || (href !== '/dashboard' && href !== '/technician' && pathname.startsWith(href))
            || (href === '/technician' && pathname === '/technician')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all group',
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
      <div className="px-4 py-4 border-t border-slate-100">
        <div className={cn('text-xs font-medium px-2.5 py-1.5 rounded-md inline-flex items-center gap-1.5', roleStyle.bg, roleStyle.text)}>
          <span className={cn('w-1.5 h-1.5 rounded-full', roleStyle.dot)} />
          {roleStyle.label}
        </div>
      </div>
    </aside>
  )
}
