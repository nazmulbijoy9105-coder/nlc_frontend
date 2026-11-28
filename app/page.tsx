"use client"
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authApi } from '@/lib/api'
import { setTokens, setUser, setTempToken } from '@/lib/auth'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async () => {
    if (!email || !password) { setError('Please enter email and password.'); return }
    setLoading(true); setError('')
    try {
      const res = await authApi.login(email, password)
      if (res.requires_2fa && res.temp_token) {
        setTempToken(res.temp_token)
        router.push('/verify')
      } else if (res.access_token && res.refresh_token) {
        setTokens(res.access_token, res.refresh_token)
        if (res.user) setUser(res.user)
        router.push('/dashboard')
      } else {
        setError('Unexpected response from server.')
      }
    } catch (e: any) {
      setError(e instanceof Error ? e.message : 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="nlc-auth-shell">
      <div className="nlc-auth-accent" aria-hidden="true" />
      <div className="nlc-auth-layout">
        <section className="nlc-auth-brand">
          <div className="nlc-auth-brand-glow" aria-hidden="true" />
          <div className="nlc-auth-brand-identity">
            <div className="nlc-auth-wordmark">Neum Lex<br />Counsel</div>
            <div className="nlc-auth-brand-rule" />
            <div className="nlc-auth-brand-caption">RJSC Compliance Intelligence</div>
          </div>
          <div className="nlc-auth-brand-message">
            <div className="nlc-auth-tagline">&quot;Corporate Governance.<br />Structured. Defensible.&quot;</div>
            {['Legal Rule Engine', 'Compliance Scoring', 'Default Rescue System', 'Revenue Intelligence'].map(feature => (
              <div key={feature} className="nlc-auth-feature"><span aria-hidden="true">◆</span>{feature}</div>
            ))}
          </div>
          <div className="nlc-auth-confidential">CONFIDENTIAL · ENTERPRISE ACCESS · TLS 1.3</div>
        </section>
        <section className="nlc-auth-form-panel" aria-label="Sign in">
          <form className="nlc-card nlc-auth-card" onSubmit={event => { event.preventDefault(); void handleLogin() }}>
            <div className="nlc-auth-card-heading">
              <h1 className="nlc-auth-card-title">Sign in</h1>
              <p>Enter your credentials to continue.</p>
            </div>
            <div className="nlc-auth-field">
              <label className="f-label" htmlFor="nlc-login-email">Email address</label>
              <input id="nlc-login-email" className="nlc-input" type="email" autoComplete="username" placeholder="you@company.com" value={email} onChange={event => setEmail(event.target.value)} />
            </div>
            <div className="nlc-auth-field nlc-auth-field-last">
              <label className="f-label" htmlFor="nlc-login-password">Password</label>
              <input id="nlc-login-password" className="nlc-input" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} />
            </div>
            {error && <div role="alert" className="nlc-auth-error">{error}</div>}
            <button type="submit" className="nlc-btn-gold nlc-auth-submit" disabled={loading} aria-busy={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
            <div className="nlc-auth-role-divider"><span>ACCESS ROLES</span></div>
            <div className="nlc-auth-roles" aria-label="Available access roles">
              <span className="badge-pill badge-green">Super Admin</span>
              <span className="badge-pill badge-yellow">Legal Staff</span>
              <span className="badge-pill badge-neutral">Client View</span>
            </div>
          </form>
          <p className="nlc-auth-signup">Don&apos;t have an account?{' '}
            <button type="button" onClick={() => router.push('/signup')}>Sign up</button>
          </p>
        </section>
      </div>
    </main>
  )
}
