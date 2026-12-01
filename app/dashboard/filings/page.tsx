"use client";
import { useCallback, useEffect, useState } from "react";
import { ApiError, filingsApi } from "@/lib/api";
import type { AGMRecord, AuditRecord, AnnualReturnRecord } from "@/types/api-contracts";

type FilingViewRecord = {
  agm_id?: string; audit_id?: string; return_id?: string; id?: string;
  company_id: string; financial_year: number;
  agm_due_date?: string | null; held_date?: string | null; quorum_met?: boolean | null;
  is_default?: boolean | null; filed_date?: string | null; is_filed?: boolean;
  late_fee_paid?: boolean; rjsc_acknowledgment_number?: string | null;
  is_complete?: boolean; signed_date?: string | null; auditor_firm?: string | null;
  audit_opinion?: string | null;
};

export default function FilingsPage() {
  const [agms, setAgms] = useState<AGMRecord[]>([]);
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [returns, setReturns] = useState<AnnualReturnRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await filingsApi.portfolio();
      if (!data || !Array.isArray(data.agms) || !Array.isArray(data.audits) || !Array.isArray(data.annual_returns)) {
        throw new Error("Filings service returned an unexpected portfolio response.");
      }
      setAgms(data.agms); setAudits(data.audits); setReturns(data.annual_returns);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : "Could not load filings.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const section = (title: string, items: FilingViewRecord[], kind: "agm" | "audit" | "return") => (
    <section className="nlc-card">
      <div className="sec-lbl gold">{title} ({items.length})</div>
      {items.length === 0 ? <div style={{fontSize:12,color:"var(--nlc-color-text-subtle)",textAlign:"center",padding:20}}>No records returned.</div> :
        items.map((item, index) => (
          <article key={item.id || item.agm_id || item.audit_id || item.return_id || index} style={{padding:"10px 0",borderBottom:"1px solid var(--nlc-color-border)"}}>
            <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
              <span style={{fontSize:12,fontWeight:600,color:"var(--nlc-color-navy-950)"}}>{item.company_id || "Company"} · FY {item.financial_year ?? "Not recorded"}</span>
              <span className="badge badge-neutral">
                {kind === "agm"
                  ? item.quorum_met == null ? "Quorum not evaluated" : item.is_default ? "Potential default — review required" : item.filed_date ? "Filing date recorded" : item.held_date ? "Held — filing evidence pending" : "No filing evidence"
                  : kind === "return"
                    ? item.is_filed ? "Marked filed — RJSC acknowledgement not independently verified" : "Not marked filed"
                    : item.is_complete ? "Audit record complete" : "Audit record incomplete"}
              </span>
            </div>
            <div style={{fontSize:10,color:"var(--nlc-color-text-subtle)",marginTop:4}}>
              {kind === "agm" ? `Due: ${item.agm_due_date || "Not evaluated"} | Held: ${item.held_date || "Not recorded"}` :
               kind === "return" ? `Filing date: ${item.filed_date || "Not recorded"} | RJSC acknowledgement: ${item.rjsc_acknowledgment_number || "Not recorded"} | Late fee paid: ${item.late_fee_paid ? "Yes" : "Not recorded"}` :
               `Signed date: ${item.signed_date || "Not recorded"} | Auditor: ${item.auditor_firm || "Not recorded"} | Opinion: ${item.audit_opinion || "Not recorded"}`}
            </div>
          </article>
        ))}
    </section>
  );

  return <div style={{padding:24}}>
    <div className="font-garamond" style={{fontSize:22,color:"var(--nlc-color-text-inverse)",marginBottom:20}}>Filings</div>
    {error && <div role="alert" className="nlc-card" style={{marginBottom:16}}>
      <p style={{fontSize:12,color:"var(--red)"}}>{error}</p><button type="button" className="nlc-btn-ghost" onClick={() => void load()}>Retry</button>
    </div>}
    {loading ? <p role="status" style={{color:"rgba(255,255,255,.45)"}}>Loading filings…</p> :
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:14}}>
        {section("AGM Records", agms, "agm")}
        {section("Audit Records", audits, "audit")}
        {section("Annual Returns", returns, "return")}
      </div>}
  </div>;
}
