"use client"
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authApi } from '@/lib/api'
import { setTokens, setUser } from '@/lib/auth'

export default function SignupPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSignup = async () => {
    if (!email || !password || !fullName) { setError('Please fill all fields.'); return }
    setLoading(true); setError('')
    try {
      const res = await authApi.signup(email, password, fullName)
      if (res.access_token && res.refresh_token) {
        setTokens(res.access_token, res.refresh_token)
        if (res.user) setUser(res.user)
        router.push('/dashboard')
      }
    } catch (e: any) {
      setError(e instanceof Error ? e.message : 'Signup failed.')
    } finally { setLoading(false) }
  }

  return (
    <main className="nlc-signup-shell">
      <form className="nlc-card nlc-signup-card" onSubmit={event => { event.preventDefault(); void handleSignup() }}>
        <header className="nlc-auth-card-heading nlc-signup-heading">
          <h1 className="nlc-auth-card-title">Create account</h1>
          <p>Register a new account.</p>
        </header>
        <div className="nlc-auth-field">
          <label className="f-label" htmlFor="nlc-signup-name">Full name</label>
          <input id="nlc-signup-name" className="nlc-input" autoComplete="name" placeholder="Your full name" value={fullName} onChange={event => setFullName(event.target.value)} />
        </div>
        <div className="nlc-auth-field">
          <label className="f-label" htmlFor="nlc-signup-email">Email address</label>
          <input id="nlc-signup-email" className="nlc-input" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={event => setEmail(event.target.value)} />
        </div>
        <div className="nlc-auth-field nlc-auth-field-last">
          <label className="f-label" htmlFor="nlc-signup-password">Password</label>
          <input id="nlc-signup-password" className="nlc-input" type="password" autoComplete="new-password" placeholder="Min 8, 1 upper, 1 digit, 1 special" value={password} onChange={event => setPassword(event.target.value)} />
        </div>
        <p role="note" className="nlc-signup-notice">Public registrations receive the Client View Only role. Privileged staff roles and company access are granted separately by authorised administrators.</p>
        {error && <div role="alert" className="nlc-auth-error">{error}</div>}
        <button type="submit" className="nlc-btn-gold nlc-auth-submit" disabled={loading} aria-busy={loading}>{loading ? 'Creating…' : 'Create account'}</button>
        <div className="nlc-signup-back"><button type="button" onClick={() => router.push('/')}>Back to sign in</button></div>
      </form>
    </main>
  )
}
