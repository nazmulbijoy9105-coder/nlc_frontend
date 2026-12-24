import { getRefreshToken } from "@/lib/auth";
import { ApiError } from "@/lib/api-errors";
export { ApiError };
import { API_BASE } from "@/lib/api-config";
import { requestApiResponse, downloadAuthenticatedFile, uploadAuthenticatedFile } from "@/lib/api-transport";
import type { CompanyApiResponse, CompanyCreateRequest, CompanyUpdateRequest, AGMCreateRequest, AuditCreateRequest, AnnualReturnCreateRequest, AGMRecord, AuditRecord, AnnualReturnRecord, FilingPortfolioResponse, DocumentApiResponse, DocumentTemplateResponse, DocumentGenerateRequest, DocumentGenerateResponse, CompanyFactApiResponse, CompanyFactAssertionRequest, CompanyFactDocumentRequest, CompanyFactVerificationRequest, ApiMessageResponse } from "@/types/api-contracts";

type RequestOptions = { auth?: boolean };

async function decodeResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) return await response.json() as T;
  const text = await response.text();
  if (!text) return undefined as T;
  try { return JSON.parse(text) as T; } catch { return text as T; }
}

class ApiClient {
  private baseUrl: string;
  constructor(baseUrl: string) { this.baseUrl = baseUrl; }

  private async request<T>(method: string, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    const headers = new Headers();
    let requestBody: BodyInit | undefined;
    if (["POST", "PATCH", "PUT"].includes(method.toUpperCase())) {
      headers.set("Content-Type", "application/json");
    }
    if (body !== undefined) requestBody = JSON.stringify(body);
    const response = await requestApiResponse(
      this.baseUrl,
      path,
      { method, headers, body: requestBody },
      { auth: options.auth !== false, retryRead: method.toUpperCase() === "GET" },
    );
    return decodeResponse<T>(response);
  }

  get<T>(path: string): Promise<T> { return this.request<T>("GET", path); }
  post<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.request<T>("POST", path, body, options);
  }
  patch<T>(path: string, body?: unknown): Promise<T> { return this.request<T>("PATCH", path, body); }
  put<T>(path: string, body?: unknown): Promise<T> { return this.request<T>("PUT", path, body); }
  delete<T>(path: string): Promise<T> { return this.request<T>("DELETE", path); }
}

export const api = new ApiClient(API_BASE);

export const authApi = {
  login: (email: string, password: string) =>
    api.post<any>("/api/v1/auth/login", { email, password }, { auth: false }),
  signup: (email: string, password: string, full_name: string) =>
    api.post<any>("/api/v1/auth/signup", { email, password, full_name }, { auth: false }),
  verify2FA: (temp_token: string, totp_code: string) =>
    api.post<any>("/api/v1/auth/verify-2fa", { temp_token, totp_code }, { auth: false }),
  confirm2FA: (totp_code: string) =>
    api.post<any>("/api/v1/auth/2fa/confirm", { totp_code }),
  me: () => api.get<any>("/api/v1/auth/me"),
  logout: () => api.post("/api/v1/auth/logout", { refresh_token: getRefreshToken() }),
};

export const dashboardApi = {
  stats: () => api.get<any>("/api/v1/companies/dashboard/kpis"),
  getStats: () => api.get<any>("/api/v1/companies/dashboard/kpis"),
  recentActivity: () => api.get<any>("/api/v1/admin/dashboard"),
  upcomingDeadlines: () => api.get<any>("/api/v1/companies/dashboard/deadlines"),
};

export const companiesApi = {
  list: (page = 1, pageSize = 25) => api.get<CompanyApiResponse[]>(`/api/v1/companies?page=${page}&page_size=${pageSize}`),
  get: (id: string) => api.get<CompanyApiResponse>("/api/v1/companies/" + encodeURIComponent(id)),
  create: (data: CompanyCreateRequest) => api.post<CompanyApiResponse>("/api/v1/companies", data),
  modules: (id: string) => api.get<any>("/api/v1/companies/" + id + "/compliance"),
  violations: (id: string) => api.get<any>("/api/v1/companies/" + id + "/flags"),
  evaluate: (id: string) => api.post<any>("/api/v1/companies/" + id + "/evaluate"),
  scoreHistory: (id: string) => api.get<any>("/api/v1/companies/" + encodeURIComponent(id) + "/score-history"),
  evaluationRuns: (id: string) => api.get<{
    company_id: string;
    items: Array<{
      evaluation_run_id: string;
      calculated_at: string;
      evaluation_status: string;
      score_available: boolean;
      score: number | null;
      risk_band: string;
      score_withheld_reason: string | null;
      engine_version: string;
      rule_catalogue_count: number | null;
      catalogue_count_matches_canonical: boolean;
      rule_outcomes_count: number | null;
      canonical_rule_count: number;
      outcome_rule_ids_count: number;
      missing_canonical_rule_ids: string[];
      unmapped_outcome_rule_ids: string[];
      duplicate_outcome_rule_ids: string[];
      outcome_rule_id_parity: boolean;
      applicability_state_counts: Record<string, number>;
      outcome_state_counts: Record<string, number>;
      verification_status_counts: Record<string, number>;
      rule_outcomes_hash: string | null;
      fact_provenance_count: number | null;
      fact_provenance_record_type_counts: Record<string, number>;
      unattributed_profile_record_count: number;
      evidence_reference_count: number;
      evidence_reference_present: boolean;
      score_hash: string;
    }>;
  }>("/api/v1/companies/" + encodeURIComponent(id) + "/evaluation-runs"),
  ruleCoverage: (id: string) => api.get<{
    company_id: string;
    evaluation_run_id: string | null;
    evaluation_status: string | null;
    evaluation_calculated_at: string | null;
    report: {
      summary: {
        registered: number;
        implemented: number;
        active: number | null;
        applicable: number | null;
        evaluated: number | null;
        deferred: number;
      };
      validation_status: "PASS" | "FAILED";
      validation_violations: string[];
      applicability_summary: {
        APPLICABLE: number;
        NOT_APPLICABLE: number;
        UNKNOWN: number;
      } | null;
      applicability_semantics: string;
    };
  }>("/api/v1/companies/" + encodeURIComponent(id) + "/rule-coverage"),
  activity: (id: string) => api.get<Array<{ event_id: string; event_type: string; title: string; occurred_at: string; status: "pending" | "dispatched" | "attention_required" }>>("/api/v1/companies/" + encodeURIComponent(id) + "/activity"),
  update: (id: string, data: CompanyUpdateRequest) => api.patch<CompanyApiResponse>("/api/v1/companies/" + encodeURIComponent(id), data),
  delete: (id: string) => api.delete<any>("/api/v1/companies/" + id),
  downloadPDF: (id: string) => downloadAuthenticatedFile("/api/v1/companies/" + encodeURIComponent(id) + "/compliance-pdf", "NLC_Compliance_Report_" + id + ".pdf"),
};

export const filingsApi = {
  createAGM: (data: AGMCreateRequest) => api.post<AGMRecord>("/api/v1/filings/agm", data),
  createAudit: (data: AuditCreateRequest) => api.post<AuditRecord>("/api/v1/filings/audit", data),
  createReturn: (data: AnnualReturnCreateRequest) => api.post<AnnualReturnRecord>("/api/v1/filings/annual-return", data),
  agms: (companyId: string) => api.get<AGMRecord[]>("/api/v1/filings/agm/" + encodeURIComponent(companyId)),
  audits: (companyId: string) => api.get<AuditRecord[]>("/api/v1/filings/audit/" + encodeURIComponent(companyId)),
  annualReturns: (companyId: string) => api.get<AnnualReturnRecord[]>("/api/v1/filings/annual-return/" + encodeURIComponent(companyId)),
  portfolio: () => api.get<FilingPortfolioResponse>("/api/v1/filings"),
  listAGM: (companyId?: string) => companyId
    ? api.get<any>("/api/v1/filings/agm/" + encodeURIComponent(companyId))
    : api.get<FilingPortfolioResponse>("/api/v1/filings").then((data) => data.agms),
  listAudit: (companyId?: string) => companyId
    ? api.get<any>("/api/v1/filings/audit/" + encodeURIComponent(companyId))
    : api.get<FilingPortfolioResponse>("/api/v1/filings").then((data) => data.audits),
  listAnnualReturn: (companyId?: string) => companyId
    ? api.get<any>("/api/v1/filings/annual-return/" + encodeURIComponent(companyId))
    : api.get<FilingPortfolioResponse>("/api/v1/filings").then((data) => data.annual_returns),
  listRegisters: (companyId: string) => api.get<any>("/api/v1/filings/statutory-register/" + encodeURIComponent(companyId)),
  list: () => api.get<{ agms: any[]; audits: any[]; annual_returns: any[] }>("/api/v1/filings"),
};

export const articlesApi = {
  list: (companyId: string) =>
    api.get<any>("/api/v1/companies/" + companyId + "/articles-verification"),
  submit: (companyId: string, documentId: string) =>
    api.post<any>("/api/v1/companies/" + companyId + "/articles-verification", { document_id: documentId }),
  review: (companyId: string, verificationId: string, data: any) =>
    api.post<any>("/api/v1/companies/" + companyId + "/articles-verification/" + verificationId + "/review", data),
  revoke: (companyId: string, verificationId: string, reason: string) =>
    api.post<any>("/api/v1/companies/" + companyId + "/articles-verification/" + verificationId + "/revoke", { reason }),
  events: (companyId: string, verificationId: string) =>
    api.get<any>("/api/v1/companies/" + companyId + "/articles-verification/" + verificationId + "/events"),
  upload: (companyId: string, file: File) => uploadAuthenticatedFile("/api/v1/companies/" + encodeURIComponent(companyId) + "/articles-document", file),
};

export const documentsApi = {
  list: () => api.get<DocumentApiResponse[]>("/api/v1/documents"),
  templates: () => api.get<DocumentTemplateResponse[]>("/api/v1/documents/templates"),
  listByCompany: (companyId: string) => api.get<DocumentApiResponse[]>("/api/v1/documents/" + encodeURIComponent(companyId)),
  generate: (data: DocumentGenerateRequest) => api.post<DocumentGenerateResponse>("/api/v1/documents/generate", data),
  approve: (id: string, data: { approval_note?: string | null } = {}) => api.post<DocumentApiResponse>("/api/v1/documents/detail/" + encodeURIComponent(id) + "/approve", data),
  release: (id: string, data: { release_note?: string | null; notify_client?: boolean } = {}) => api.post<ApiMessageResponse>("/api/v1/documents/detail/" + encodeURIComponent(id) + "/release", data),
  detail: (id: string) => api.get<DocumentApiResponse>("/api/v1/documents/detail/" + encodeURIComponent(id)),
  downloadPdf: async (id: string) => {
    const result = await api.get<{ download_url: string; expires_in_seconds: number }>("/api/v1/documents/detail/" + encodeURIComponent(id) + "/pdf");
    if (!result?.download_url) throw new ApiError("The document download URL was not returned.", 502);
    const link = document.createElement("a");
    link.href = result.download_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
};

export const companyFactsApi = {
  listByCompany: (companyId: string) =>
    api.get<CompanyFactApiResponse[]>("/api/v1/documents/facts/company/" + encodeURIComponent(companyId)),
  assert: (companyId: string, data: CompanyFactAssertionRequest) =>
    api.post<CompanyFactApiResponse>("/api/v1/documents/facts/company/" + encodeURIComponent(companyId), data),
  linkDocument: (documentId: string, data: CompanyFactDocumentRequest) =>
    api.post<CompanyFactApiResponse>("/api/v1/documents/facts/document/" + encodeURIComponent(documentId), data),
  verify: (factId: string, data: CompanyFactVerificationRequest) =>
    api.post<CompanyFactApiResponse>("/api/v1/documents/facts/" + encodeURIComponent(factId) + "/verify", data),
};

export const calendarApi = {
  list: (companyId: string, daysAhead = 90) =>
    api.get<{ company_id: string; events: Array<{
      id: string; company_id: string; event_type: string; title: string;
      description: string | null; due_date: string; period_label: string;
      status: string; is_statutory: boolean; statutory_basis: string | null;
      legal_rule_id: string | null; legal_source_version: string | null;
      legal_manifest_sha256: string | null;
    }> }>(`/api/v1/calendar/companies/${encodeURIComponent(companyId)}?days_ahead=${daysAhead}`),
  generate: (companyId: string, yearsAhead = 3) =>
    api.post<{ message: string; count: number; events: unknown[] }>(
      `/api/v1/calendar/companies/${encodeURIComponent(companyId)}/generate?years_ahead=${yearsAhead}`
    ),
};

export const rescueApi = {
  list: (companyId?: string) => api.get<any>("/api/v1/rescue/plans" + (companyId ? "?company_id=" + encodeURIComponent(companyId) : "")),
  pipeline: () => api.get<any>("/api/v1/rescue/plans"),
  getActive: (companyId: string) => api.get<any>("/api/v1/rescue/plans/" + companyId + "/active"),
};

export const commercialApi = {
  pipeline: () => api.get<any>("/api/v1/commercial/pipeline"),
  funnel: () => api.get<any>("/api/v1/commercial/funnel"),
  engagements: (companyId: string) => api.get<any>("/api/v1/commercial/engagements/" + companyId),
  createEngagement: (data: any) => api.post<any>("/api/v1/commercial/engagements", data),
  advanceStatus: (id: string, data: any) => api.patch<any>("/api/v1/commercial/engagements/" + id + "/status", data),
  tasks: (companyId: string) => api.get<any>("/api/v1/commercial/tasks/" + companyId),
  createTask: (data: any) => api.post<any>("/api/v1/commercial/tasks", data),
  completeTask: (id: string, companyId: string, data: any) =>
    api.patch<any>("/api/v1/commercial/tasks/" + id + "/complete?company_id=" + encodeURIComponent(companyId), data),
  createQuotation: (data: any) => api.post<any>("/api/v1/commercial/quotations", data),
  acceptQuotation: (id: string) => api.patch<any>("/api/v1/commercial/quotations/" + id + "/accept"),
  rejectQuotation: (id: string, data: any) => api.patch<any>("/api/v1/commercial/quotations/" + id + "/reject", data),
};

export const financeApi = {
  createInvoice: (data: {
    company_id: string;
    engagement_id?: string | null;
    lines: Array<{ description: string; quantity: string; unit_price_bdt: string }>;
    tax_bdt: string;
    due_at?: string | null;
    notes?: string | null;
  }) => api.post<any>("/api/v1/finance/invoices", data),
  issueInvoice: (invoiceId: string) =>
    api.post<any>("/api/v1/finance/invoices/" + invoiceId + "/issue"),
  invoices: (companyId: string) =>
    api.get<any>("/api/v1/finance/companies/" + companyId + "/invoices"),
  invoice: (invoiceId: string) =>
    api.get<any>("/api/v1/finance/invoices/" + invoiceId),
  submitOfflinePayment: (companyId: string, data: {
    invoice_id: string;
    method: "BANK_TRANSFER" | "CASH" | "CHEQUE" | "BKASH_MANUAL" | "NAGAD_MANUAL";
    amount_bdt: string;
    payer_reference?: string | null;
    paid_at?: string | null;
    evidence_document_id?: string | null;
  }) => api.post<any>("/api/v1/finance/companies/" + companyId + "/payments/offline", data),
  paymentSubmissions: (companyId: string) =>
    api.get<any>("/api/v1/finance/companies/" + companyId + "/payment-submissions"),
  approvePaymentSubmission: (submissionId: string, data: {
    review_note?: string | null;
    cheque_cleared_at?: string | null;
  } = {}) => api.post<any>("/api/v1/finance/payment-submissions/" + submissionId + "/approve", data),
  rejectPaymentSubmission: (submissionId: string, reason: string) =>
    api.post<any>("/api/v1/finance/payment-submissions/" + submissionId + "/reject", { reason }),
  payments: (companyId: string) =>
    api.get<any>("/api/v1/finance/companies/" + companyId + "/payments"),
};

export const adminApi = {
  listUsers:      (page = 1) => api.get<any>(`/api/v1/admin/users?page=${page}&per_page=50`),
  createUser:     (data: { email: string; full_name: string; role: string; password: string }) =>
                    api.post<any>('/api/v1/admin/users', data),
  deactivateUser: (id: string) => api.patch<any>(`/api/v1/admin/users/${id}/deactivate`, {}),
  reactivateUser: (id: string) => api.patch<any>(`/api/v1/admin/users/${id}/reactivate`, {}),
}


export const legalProvenanceApi = {
  listStarterSources: () => api.get<any[]>("/api/v1/legal-provenance/starter-sources"),
  registerStarterSources: (source_keys: string[], reason: string) =>
    api.post<any>("/api/v1/legal-provenance/starter-sources/register", { source_keys, reason }),
  listSources: () => api.get<any[]>("/api/v1/legal-provenance/sources"),
  registerSource: (body: any) => api.post<any>("/api/v1/legal-provenance/sources", body),
  listMappings: (ruleId?: string) =>
    api.get<any[]>(`/api/v1/legal-provenance/mappings${ruleId ? `?rule_id=${encodeURIComponent(ruleId)}` : ""}`),
  createMapping: (body: any) => api.post<any>("/api/v1/legal-provenance/mappings", body),
  bulkCreateMappings: (mappings: Array<{ rule_id: string; source_id: string; mapping_kind: "RULE_BASIS" | "DEADLINE_BASIS" | "PENALTY_BASIS"; provision_citation: string; rationale: string }>) =>
    api.post<any>("/api/v1/legal-provenance/mappings/bulk", { mappings }),
  listDeadlineDefinitions: () => api.get<any[]>("/api/v1/legal-provenance/deadlines/definitions"),
  createDeadlineDefinition: (body: any) => api.post<any>("/api/v1/legal-provenance/deadlines/definitions", body),
  recordDecision: (body: any) => api.post<any>("/api/v1/legal-provenance/decisions", body),
  listEvents: (ruleId?: string) =>
    api.get<any[]>(`/api/v1/legal-provenance/events${ruleId ? `?rule_id=${encodeURIComponent(ruleId)}` : ""}`),
};

export const rulesApi = {
  list: () => api.get<any>('/api/v1/rules'),
  summary: () => api.get<any>('/api/v1/rules/summary'),
  provenance: (ruleId: string) =>
    api.get<any>(`/api/v1/legal-provenance/rules/${encodeURIComponent(ruleId)}`),
}


export const billingApi = {
  plans: (includeInactive = false) =>
    api.get<any[]>(`/api/v1/subscriptions/plans${includeInactive ? "?include_inactive=true" : ""}`),
  current: (companyId: string) =>
    api.get<any>(`/api/v1/subscriptions/companies/${companyId}/current`),
  history: (companyId: string) =>
    api.get<any[]>(`/api/v1/subscriptions/companies/${companyId}/history`),
  requestSubscription: (companyId: string, planCode: string, billingInterval: "MONTHLY" | "QUARTERLY" | "ANNUAL" | "ONE_TIME") =>
    api.post<any>(`/api/v1/subscriptions/companies/${companyId}`, {
      plan_code: planCode, billing_interval: billingInterval,
    }),
  cancelAtPeriodEnd: (companyId: string, subscriptionId: string, reason: string) =>
    api.post<any>(`/api/v1/subscriptions/companies/${companyId}/${subscriptionId}/cancel`, {
      reason: reason.trim(),
    }),
  invoices: (companyId: string) =>
    api.get<any[]>(`/api/v1/finance/companies/${companyId}/invoices`),
  paymentSubmissions: (companyId: string) =>
    api.get<any[]>(`/api/v1/finance/companies/${companyId}/payment-submissions`),
  payments: (companyId: string) =>
    api.get<any[]>(`/api/v1/finance/companies/${companyId}/payments`),
  submitOfflinePayment: (companyId: string, body: {
    invoice_id: string; method: "BANK_TRANSFER" | "CASH" | "CHEQUE" | "BKASH_MANUAL" | "NAGAD_MANUAL";
    amount_bdt: string; payer_reference?: string; paid_at?: string | null; evidence_document_id?: string | null;
  }) => api.post<any>(`/api/v1/finance/companies/${companyId}/payments/offline`, body),
  financeQueue: (status = "PENDING") =>
    api.get<any[]>(`/api/v1/subscriptions/admin?status=${encodeURIComponent(status)}`),
  issueSubscriptionInvoice: (subscriptionId: string) =>
    api.post<any>(`/api/v1/subscriptions/${subscriptionId}/invoice`, {}),
  upsertPlan: (planCode: string, body: any) =>
    api.put<any>(`/api/v1/subscriptions/plans/${encodeURIComponent(planCode)}`, body),
  approvePayment: (submissionId: string, reviewNote?: string, chequeClearedAt?: string) =>
    api.post<any>(`/api/v1/finance/payment-submissions/${submissionId}/approve`, { review_note: reviewNote || null, cheque_cleared_at: chequeClearedAt || null }),
  rejectPayment: (submissionId: string, reason: string) =>
    api.post<any>(`/api/v1/finance/payment-submissions/${submissionId}/reject`, { reason }),
};


export const portfolioComplianceApi = {
  inactiveCompanies: () =>
    api.get<Array<{
      company_id: string;
      company_name: string;
      registration_number: string;
      company_status: string;
      is_dormant: boolean | null;
      is_active: boolean;
    }>>("/api/v1/portfolio/compliance/inactive"),
  reactivate: (company_ids: string[], reason: string) =>
    api.post<any>("/api/v1/portfolio/compliance/reactivate", { company_ids, reason }),
  evaluateOne: (companyId: string) =>
    api.post<{
      company_id: string;
      company_name: string;
      status: string;
      pdf_eligible: boolean;
      evaluation_run_id?: string;
      score?: number | null;
      risk_band?: string | null;
      score_hash?: string | null;
      engine_version?: string | null;
      scoring_spec_version?: string | null;
      problems?: string[];
      error?: string;
    }>(`/api/v1/portfolio/compliance/evaluate/${encodeURIComponent(companyId)}`, {}),
  evaluateAll: () =>
    api.post<{
      total: number;
      validated: number;
      not_released: number;
      failed: number;
      pdf_eligible: number;
      results: Array<{
        company_id: string;
        company_name: string;
        status: string;
        pdf_eligible: boolean;
        evaluation_run_id?: string;
        score?: number | null;
        risk_band?: string | null;
        score_hash?: string | null;
        engine_version?: string | null;
        scoring_spec_version?: string | null;
        problems?: string[];
        error?: string;
      }>;
      disclaimer: string;
    }>("/api/v1/portfolio/compliance/evaluate-all", {}),
};
