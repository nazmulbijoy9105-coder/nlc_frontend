"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ApiError, companyFactsApi } from "@/lib/api";
import type { CompanyFactApiResponse } from "@/types/api-contracts";
import { useCurrentUserRole } from "@/lib/use-current-user-role";

const REVIEW_ROLES = ["LEGAL_STAFF", "ADMIN_STAFF", "SUPER_ADMIN"];

function errorMessage(error: unknown): string {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : "The company-fact request failed.";
}

function display(value: string | null | undefined): string {
  return value?.trim() || "Not recorded";
}

export default function CompanyFactsReviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { role, loaded: roleLoaded } = useCurrentUserRole();
  const canReview = roleLoaded && REVIEW_ROLES.includes(String(role));
  const [facts, setFacts] = useState<CompanyFactApiResponse[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyFactId, setBusyFactId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadFacts = useCallback(async () => {
    if (!id) return;
    const rows = await companyFactsApi.listByCompany(id);
    setFacts(rows);
  }, [id]);

  useEffect(() => {
    if (!roleLoaded || !id) return;
    let active = true;
    companyFactsApi.listByCompany(id)
      .then((rows) => { if (active) setFacts(rows); })
      .catch((err) => { if (active) setError(errorMessage(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [roleLoaded, id]);

  const reviewFact = async (
    fact: CompanyFactApiResponse,
    decision: "VERIFIED" | "REJECTED",
  ) => {
    const note = (notes[fact.fact_id] || "").trim();
    if (note.length < 8) {
      setError("Enter a review note of at least 8 characters before recording a decision.");
      return;
    }
    setBusyFactId(fact.fact_id);
    setError("");
    setSuccess("");
    try {
      await companyFactsApi.verify(fact.fact_id, { decision, note });
      await loadFacts();
      setSuccess(fact.fact_key + ": " + decision.toLowerCase() + " decision recorded.");
      setNotes((current) => ({ ...current, [fact.fact_id]: "" }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyFactId(null);
    }
  };

  if (!roleLoaded) {
    return <div role="status" style={{ padding: 40 }}>Checking access…</div>;
  }
  if (loading) {
    return <div role="status" style={{ padding: 40 }}>Loading company facts…</div>;
  }

  return (
    <main style={{ maxWidth: 1040, margin: "0 auto", padding: 28 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap", marginBottom: 18 }}>
        <div>
          <h1 className="font-garamond" style={{ fontSize: 26, marginBottom: 5 }}>Company Facts & Source Review</h1>
          <p style={{ color: "var(--text3)", fontSize: 12 }}>Company ID: {id}</p>
        </div>
        <button className="nlc-btn-secondary" onClick={() => router.push("/dashboard/companies/" + id)}>Back to company</button>
      </div>

      {error && <div role="alert" style={{ padding: 12, marginBottom: 14, border: "1px solid #A94442", borderRadius: 8, color: "#FCA5A5", fontSize: 12 }}>{error}</div>}
      {success && <div role="status" style={{ padding: 12, marginBottom: 14, border: "1px solid #3B8064", borderRadius: 8, color: "#9FE0BE", fontSize: 12 }}>{success}</div>}

      <section className="nlc-card" style={{ marginBottom: 16 }}>
        <strong style={{ fontSize: 13 }}>What this screen does—and does not do</strong>
        <p style={{ fontSize: 12, color: "var(--text3)", lineHeight: 1.65, marginTop: 7 }}>
          It displays the current fact records and their source provenance. Authorised staff may record a source-verification decision. A VERIFIED fact means the recorded source was checked under the review process; it does not by itself approve a statutory rule, establish legal applicability, or authorise a compliance score.
        </p>
      </section>

      {facts.length === 0 ? (
        <section className="nlc-card" role="status">
          <strong>No company facts have been recorded.</strong>
          <p style={{ fontSize: 12, color: "var(--text3)", marginTop: 7 }}>
            This is an empty evidence record, not proof that the company has no legal obligations or that any required record is absent.
          </p>
        </section>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {facts.map((fact) => {
            const canVerifyReference = Boolean(
              fact.source_type && fact.source_reference && fact.source_date && fact.source_issuer,
            );
            const isCurrent = fact.verification_status !== "SUPERSEDED";
            const busy = busyFactId === fact.fact_id;
            return (
              <article key={fact.fact_id} className="nlc-card" style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>{fact.fact_key}</strong>
                    <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 4 }}>
                      {fact.trust_level} · {fact.verification_status} · observed {fact.observed_on}
                    </div>
                  </div>
                  <span className="badge badge-neutral">{fact.verification_status}</span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10, fontSize: 12 }}>
                  <div><div style={{ color: "var(--text3)" }}>Fact value</div><div style={{ overflowWrap: "anywhere" }}>{typeof fact.fact_value === "string" ? fact.fact_value : JSON.stringify(fact.fact_value)}</div></div>
                  <div><div style={{ color: "var(--text3)" }}>Source type / issuer</div><div>{display(fact.source_type)} / {display(fact.source_issuer)}</div></div>
                  <div><div style={{ color: "var(--text3)" }}>Source reference / date</div><div style={{ overflowWrap: "anywhere" }}>{display(fact.source_reference)} / {display(fact.source_date)}</div></div>
                  <div><div style={{ color: "var(--text3)" }}>Document ID</div><div style={{ overflowWrap: "anywhere" }}>{display(fact.document_id)}</div></div>
                  <div><div style={{ color: "var(--text3)" }}>Asserted by / verified by</div><div style={{ overflowWrap: "anywhere" }}>{fact.asserted_by} / {display(fact.verified_by)}</div></div>
                </div>

                {fact.verification_note && (
                  <p style={{ fontSize: 12, color: "var(--text3)" }}>Review note: {fact.verification_note}</p>
                )}

                {canReview && isCurrent && fact.verification_status !== "VERIFIED" && (
                  <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, display: "grid", gap: 9 }}>
                    <label style={{ display: "grid", gap: 5, fontSize: 12 }}>
                      Reviewer note (minimum 8 characters)
                      <textarea
                        className="nlc-input"
                        rows={2}
                        value={notes[fact.fact_id] || ""}
                        onChange={(event) => setNotes((current) => ({ ...current, [fact.fact_id]: event.target.value }))}
                        placeholder="Identify the source checked and the basis for this decision."
                      />
                    </label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        className="nlc-btn-primary"
                        disabled={busy || !canVerifyReference || (notes[fact.fact_id] || "").trim().length < 8}
                        onClick={() => reviewFact(fact, "VERIFIED")}
                        title={!canVerifyReference ? "Source type, reference, date and issuer are required before verification." : undefined}
                      >
                        {busy ? "Recording…" : "Verify source"}
                      </button>
                      <button
                        className="nlc-btn-danger"
                        disabled={busy || (notes[fact.fact_id] || "").trim().length < 8}
                        onClick={() => reviewFact(fact, "REJECTED")}
                      >
                        Reject fact
                      </button>
                    </div>
                    {!canVerifyReference && (
                      <p style={{ fontSize: 11, color: "var(--text3)" }}>
                        Verification is disabled because one or more source-reference fields are missing. Do not treat this record as verified.
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
