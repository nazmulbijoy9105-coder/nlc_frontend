"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw, Building2 } from "lucide-react";
import { ApiError, companiesApi } from "@/lib/api";
import { useCurrentUserRole } from "@/lib/use-current-user-role";

export default function CompaniesPage() {
  const router = useRouter();
  const { role, loaded: roleLoaded } = useCurrentUserRole();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const canCreate = roleLoaded && ["ADMIN_STAFF", "SUPER_ADMIN"].includes(String(role));

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await companiesApi.list();
      if (!Array.isArray(data)) throw new Error("Company service returned an unexpected response.");
      setCompanies(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : "Could not load companies.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const bandColor = (band: string) => band === "GREEN" ? "var(--nlc-color-success)"
    : band === "YELLOW" ? "var(--nlc-color-warning)"
    : band === "RED" ? "var(--nlc-color-danger)"
    : band === "BLACK" ? "var(--nlc-color-accent-purple-strong)" : "var(--nlc-color-text-muted)";

  return (
    <div className="nlc-companies-page">
      <div className="nlc-companies-heading">
        <div>
          <h1 className="nlc-page-title">Companies</h1>
          <p className="nlc-page-subtitle">{companies.length} {companies.length === 1 ? "company" : "companies"} in your authorised portfolio</p>
        </div>
        {canCreate && (
          <button type="button" className="nlc-button nlc-button-primary" onClick={() => router.push("/dashboard/companies/new")}>
            <Plus size={16} aria-hidden="true" /> New company
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="nlc-card nlc-companies-error">
          <p>{error}</p>
          <button type="button" className="nlc-button nlc-button-secondary" onClick={() => void load()}>
            <RefreshCw size={14} aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <div role="status" className="nlc-card nlc-companies-state">Loading companies…</div>
      ) : (
        <section className="nlc-card nlc-companies-table-card" aria-label="Authorised company portfolio">
          <div className="nlc-companies-table-heading">
            <div><Building2 size={17} aria-hidden="true" /><span>Authorised portfolio</span></div>
            <span>{companies.length} records</span>
          </div>
          <div className="nlc-company-table-wrap">
            <table className="nlc-table">
              <thead><tr><th scope="col">Company</th><th scope="col">Registration no.</th><th scope="col">Score</th><th scope="col">Band</th><th scope="col">Flags</th></tr></thead>
              <tbody>
                {companies.length === 0 ? (
                  <tr><td colSpan={5} className="nlc-company-empty">No accessible companies were returned.</td></tr>
                ) : companies.map(company => {
                  const released = company.evaluation_status === "EVALUATED"
                    && company.band !== "NOT_EVALUATED"
                    && typeof company.compliance_score === "number";
                  const band = released ? (company.band ?? "NOT_EVALUATED") : "NOT_EVALUATED";
                  const score = released ? company.compliance_score : "Not released";
                  return (
                    <tr key={company.id}>
                      <td><button type="button" onClick={() => router.push(`/dashboard/companies/${company.id}`)} className="nlc-company-name-button">{company.name || "Unknown"}</button></td>
                      <td className="nlc-mono-muted">{company.registration_number || "—"}</td>
                      <td className="nlc-company-score" style={{ color: bandColor(band) }}>{score}</td>
                      <td><span className={`badge badge-${String(band).toLowerCase()}`}>{band.replace(/_/g, " ")}</span></td>
                      <td className="nlc-mono-muted">{company.violation_count ?? 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="nlc-companies-disclosure">Scores and risk bands are shown only when the evaluation is released. “Not evaluated” does not indicate compliance or non-compliance.</p>
        </section>
      )}
    </div>
  );
}
