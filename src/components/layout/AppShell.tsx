import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Library,
  ScanLine,
  Package,
  Settings,
  LogOut,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { to: '/collection', label: 'Collection', icon: Library },
  { to: '/scan',       label: 'Scan',       icon: ScanLine,  primary: true },
  { to: '/breaks',     label: 'Breaks',     icon: Package },
  { to: '/settings',   label: 'Settings',   icon: Settings },
]

export function AppShell() {
  const { signOut, profile } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen bg-wrhs-bg">
      {/* ── Desktop Sidebar ─────────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-60 min-h-screen bg-wrhs-surface border-r border-wrhs-border fixed left-0 top-0 z-50">
        {/* Brand */}
        <div className="px-6 py-6 border-b border-wrhs-border">
          <div className="font-display text-2xl tracking-widest text-wrhs-text">
            THE <span className="text-wrhs-accent">WRHS</span>
          </div>
          {profile?.subscription_tier && profile.subscription_tier !== 'free' && (
            <span className="font-mono text-[9px] tracking-widest uppercase text-wrhs-gold mt-1 block">
              {profile.subscription_tier}
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, primary }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded text-sm transition-all duration-default',
                  isActive
                    ? 'bg-wrhs-accent/10 text-wrhs-accent border-l-2 border-wrhs-accent'
                    : 'text-wrhs-text2 hover:text-wrhs-text hover:bg-wrhs-surface2',
                  primary && 'mt-2'
                )
              }
            >
              <Icon size={16} strokeWidth={1.5} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Sign out */}
        <div className="px-3 py-4 border-t border-wrhs-border">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm text-wrhs-muted hover:text-wrhs-text hover:bg-wrhs-surface2 transition-all duration-default"
          >
            <LogOut size={16} strokeWidth={1.5} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content ────────────────────────────────────── */}
      <main className="flex-1 lg:ml-60 pb-20 lg:pb-0">
        <Outlet />
      </main>

      {/* ── Mobile Bottom Nav ────────────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-wrhs-surface border-t border-wrhs-border flex items-center justify-around px-2 py-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon, primary }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 px-3 py-1.5 rounded transition-all duration-default min-w-[44px] min-h-[44px] justify-center',
                primary
                  ? 'bg-wrhs-accent text-wrhs-bg'
                  : isActive
                  ? 'text-wrhs-accent'
                  : 'text-wrhs-muted'
              )
            }
          >
            <Icon size={20} strokeWidth={1.5} />
            <span className="font-mono text-[9px] tracking-wider uppercase">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
