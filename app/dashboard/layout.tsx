"use client"
import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  LayoutDashboard, Building2, Files, Flag, BarChart3, Wallet,
  FolderOpen, Settings, ClipboardList, Scale, BookOpen, UserRound, LogOut,
  Menu, type LucideIcon,
} from 'lucide-react'
import { isAuthenticated, clearAuth, setUser as storeUser } from '@/lib/auth'
import { authApi } from '@/lib/api'

type NavItem = { label: string; icon: LucideIcon; href: string }
type NavGroup = { section: string; items: NavItem[] }

const adminNav: NavGroup[] = [
  { section: 'Main', items: [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { label: 'Companies', icon: Building2, href: '/dashboard/companies' },
    { label: 'Filings', icon: Files, href: '/dashboard/filings' },
    { label: 'Rescue Cases', icon: Flag, href: '/dashboard/rescue' },
  ]},
  { section: 'Intelligence', items: [
    { label: 'Revenue Intel', icon: BarChart3, href: '/dashboard/commercial' },
    { label: 'Billing & Collections', icon: Wallet, href: '/dashboard/finance' },
    { label: 'Documents', icon: FolderOpen, href: '/dashboard/documents' },
  ]},
  { section: 'System', items: [
    { label: 'Admin', icon: Settings, href: '/dashboard/admin' },
    { label: 'Portfolio Evaluation', icon: ClipboardList, href: '/dashboard/admin/portfolio-compliance' },
    { label: 'Rules Engine', icon: Scale, href: '/dashboard/rules' },
    { label: 'Legal Basis', icon: BookOpen, href: '/dashboard/legal-basis' },
    { label: 'Source Governance', icon: Files, href: '/dashboard/admin/legal-provenance' },
    { label: 'My Profile', icon: UserRound, href: '/dashboard/profile' },
  ]},
]

const clientNav: NavGroup[] = [
  { section: 'My Company', items: [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { label: 'My Company', icon: Building2, href: '/dashboard/companies' },
    { label: 'Filings', icon: Files, href: '/dashboard/filings' },
    { label: 'Billing', icon: Wallet, href: '/dashboard/finance' },
    { label: 'Legal Basis', icon: BookOpen, href: '/dashboard/legal-basis' },
  ]},
  { section: 'Documents', items: [
    { label: 'Documents', icon: FolderOpen, href: '/dashboard/documents' },
    { label: 'My Profile', icon: UserRound, href: '/dashboard/profile' },
  ]},
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<any>(null)
  const [sessionUnavailable, setSessionUnavailable] = useState(false)
  const [retryNonce, setRetryNonce] = useState(0)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    const verifySession = async () => {
      try {
        const authenticated = await isAuthenticated()
        if (cancelled) return
        if (!authenticated) {
          clearAuth()
          router.replace('/')
          return
        }
        const response = await authApi.me()
        const currentUser = response?.user ?? response
        if (cancelled) return
        if (!currentUser || typeof currentUser.role !== 'string' || !currentUser.role.trim()) {
          clearAuth()
          router.replace('/')
          return
        }
        storeUser(currentUser)
        setSessionUnavailable(false)
        setUser(currentUser)
      } catch (error) {
        if (cancelled) return
        const status = error instanceof Error && 'status' in error ? Number(error.status) : 0
        if (status === 429 || status >= 500) {
          setSessionUnavailable(true)
          return
        }
        clearAuth()
        router.replace('/')
      }
    }
    void verifySession()
    return () => { cancelled = true }
  }, [router, retryNonce])

  if (!user) return (
    <div className="nlc-session-state" role={sessionUnavailable ? 'alert' : 'status'}>
      {sessionUnavailable ? (
        <>
          <p>We cannot verify your session because the authentication service is temporarily unavailable. Your saved sign-in credentials have been retained.</p>
          <button type="button" className="nlc-button nlc-button-secondary" onClick={() => setRetryNonce(value => value + 1)}>Retry session verification</button>
        </>
      ) : 'Loading…'}
    </div>
  )

  const isClient = user.role?.includes('CLIENT')
  const nav = isClient ? clientNav : adminNav.map(group => ({
    ...group,
    items: group.items.filter(item =>
      (item.href !== '/dashboard/rules' || user.role === 'SUPER_ADMIN') &&
      (item.href !== '/dashboard/admin/portfolio-compliance' || user.role === 'SUPER_ADMIN') &&
      (item.href !== '/dashboard/admin/legal-provenance' || user.role === 'SUPER_ADMIN') &&
      (item.href !== '/dashboard/admin' || ['ADMIN_STAFF', 'SUPER_ADMIN'].includes(user.role)) &&
      (item.href !== '/dashboard/commercial' || ['ADMIN_STAFF', 'SUPER_ADMIN'].includes(user.role)) &&
      (item.href !== '/dashboard/finance' || ['ADMIN_STAFF', 'SUPER_ADMIN'].includes(user.role))
    ),
  })).filter(group => group.items.length > 0)

  const handleLogout = async () => {
    try { await authApi.logout() }
    catch { /* Local credentials must still be cleared if server-side logout is unavailable. */ }
    finally {
      clearAuth()
      router.replace('/')
    }
  }
  const initials = user?.full_name?.split(' ').map((name: string) => name[0]).join('').slice(0, 2).toUpperCase() || 'U'
  const currentTitle = nav.flatMap(group => group.items).find(item =>
    pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
  )?.label || 'Dashboard'

  return (
    <div className="nlc-app-shell">
      {mobileNavOpen && (
        <button type="button" aria-label="Close navigation" className="nlc-dashboard-backdrop" onClick={() => setMobileNavOpen(false)} />
      )}
      <aside className="nlc-dashboard-sidebar" data-open={mobileNavOpen}>
        <div className="nlc-sidebar-brand">
          <div className="nlc-brand-name">Neum Lex<span>COUNSEL</span></div>
          <div className="nlc-brand-caption">{isClient ? 'Client Portal' : 'RJSC Intelligence'}</div>
        </div>
        <nav id="nlc-primary-navigation" className="nlc-sidebar-nav" aria-label="Primary navigation">
          {nav.map(group => (
            <div key={group.section} className="nlc-nav-group">
              <div className="nlc-nav-section">{group.section}</div>
              {group.items.map(item => {
                const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
                const Icon = item.icon
                return (
                  <button
                    key={item.href}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    className={`nlc-nav-item${active ? ' is-active' : ''}`}
                    onClick={() => { router.push(item.href); setMobileNavOpen(false) }}
                  >
                    <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </nav>
        <div className="nlc-sidebar-account">
          <div className="nlc-account-meta"><span className="nlc-account-dot" />{user.role?.replace('_', ' ')}</div>
          <div className="nlc-account-email">{user.email}</div>
          <button type="button" className="nlc-signout" onClick={handleLogout}>
            <LogOut size={15} aria-hidden="true" /> Sign out
          </button>
        </div>
      </aside>
      <div className="nlc-dashboard-content">
        <header className="nlc-topbar">
          <button type="button" className="nlc-dashboard-menu" aria-label="Open navigation" aria-expanded={mobileNavOpen} aria-controls="nlc-primary-navigation" onClick={() => setMobileNavOpen(true)}>
            <Menu size={19} aria-hidden="true" />
          </button>
          <div className="nlc-topbar-title">{currentTitle}</div>
          <div className="nlc-user-avatar" aria-label={`Signed in as ${user.full_name || user.email}`}>{initials}</div>
        </header>
        <main className="nlc-workspace">{children}</main>
        <footer className="nlc-footer">
          <span>NEUM LEX COUNSEL · RJSC Compliance Intelligence · v1.0</span>
          <span>Intelligence only — not legal advice · CONFIDENTIAL</span>
        </footer>
      </div>
    </div>
  )
}
