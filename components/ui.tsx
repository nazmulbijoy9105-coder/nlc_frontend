import type { ButtonHTMLAttributes, ReactNode, TableHTMLAttributes, InputHTMLAttributes, HTMLAttributes } from 'react'

export type Band = 'GREEN' | 'YELLOW' | 'RED' | 'BLACK'
type Tone = 'primary' | 'secondary' | 'danger' | 'ghost'

export function Button({ children, tone = 'secondary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return <button {...props} className={`nlc-button nlc-button-${tone} ${className}`.trim()}>{children}</button>
}

export function Card({ children, className = '', ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return <section {...props} className={`nlc-card ${className}`.trim()}>{children}</section>
}

export function DataTable({ children, className = '', ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return <table {...props} className={`nlc-table ${className}`.trim()}>{children}</table>
}

export function FormInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`nlc-input ${className}`.trim()} />
}

export function StatusBadge({ status, children }: { status: string; children?: ReactNode }) {
  const normalized = status.toUpperCase().replace(/[\s-]+/g, '_')
  const tone = ['GREEN', 'FILED', 'APPROVED', 'ACTIVE', 'COMPLETED'].includes(normalized) ? 'green'
    : ['YELLOW', 'PENDING', 'PENDING_REVIEW', 'IN_PROGRESS', 'DRAFT'].includes(normalized) ? 'yellow'
    : ['RED', 'OVERDUE', 'FAILED', 'REJECTED'].includes(normalized) ? 'red'
    : normalized === 'BLACK' ? 'black' : 'neutral'
  return <span className={`badge badge-${tone}`}>{children ?? status.replace(/_/g, ' ')}</span>
}

export function BandBadge({ band }: { band: string }) {
  const map: Record<string, string> = {
    GREEN: 'badge-green', YELLOW: 'badge-yellow', RED: 'badge-red', BLACK: 'badge-black',
    Filed: 'badge-green', FILED: 'badge-green', Pending: 'badge-yellow', PENDING: 'badge-yellow',
    Overdue: 'badge-red', OVERDUE: 'badge-red', 'In Progress': 'badge-yellow', IN_PROGRESS: 'badge-yellow',
    DRAFT: 'badge-neutral', Draft: 'badge-neutral', APPROVED: 'badge-green', Approved: 'badge-green',
    'Pending Review': 'badge-yellow', PENDING_REVIEW: 'badge-yellow',
    NOT_EVALUATED: 'badge-neutral',
  }
  return <span className={`badge-pill ${map[band] || 'badge-neutral'}`}>{band === 'GREEN' ? 'NO VIOLATIONS DETECTED' : band.replace(/_/g, ' ')}</span>
}

export function ScoreBar({ score, band }: { score: number | null; band: string }) {
  const fill = band === 'GREEN' ? 'var(--nlc-color-success)' : band === 'YELLOW' ? 'var(--nlc-color-warning)' : band === 'NOT_EVALUATED' ? 'var(--nlc-color-text-subtle)' : 'var(--nlc-color-danger)'
  const text = band === 'GREEN' ? 'var(--nlc-color-success)' : band === 'YELLOW' ? 'var(--nlc-color-warning)' : band === 'NOT_EVALUATED' ? 'var(--nlc-color-text-muted)' : 'var(--nlc-color-danger)'
  return (
    <div className="nlc-score-bar">
      <div className="nlc-score-track"><div className="nlc-score-fill" style={{ width: `${score ?? 0}%`, background: fill }} /></div>
      <div className="nlc-score-value" style={{ color: text }}>{score ?? '—'}</div>
    </div>
  )
}

export function ActionBtn({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return <Button type="button" tone="ghost" onClick={onClick}>{children}</Button>
}

export function SectionHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="nlc-section-header">
      <div className="font-garamond">{title}</div>
      <div className="nlc-section-rule" />
      {children}
    </div>
  )
}
