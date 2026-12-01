import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("dashboard navigation uses Lucide icons and accessible mobile controls", () => {
  const layout = read("app/dashboard/layout.tsx");
  assert.match(layout, /from ['"]lucide-react['"]/);
  assert.match(layout, /icon: LayoutDashboard/);
  assert.match(layout, /icon: Building2/);
  assert.doesNotMatch(layout, /icon: ['"][◈⊞📋⚑◎৳◻⚙▣⚖§▤◆]/);
  assert.match(layout, /aria-expanded=\{mobileNavOpen\}/);
  assert.match(layout, /aria-controls="nlc-primary-navigation"/);
  assert.match(layout, /id="nlc-primary-navigation"/);
  assert.match(layout, /aria-current=\{active \? 'page' : undefined\}/);
});

test("canonical palette and responsive workspace tokens are loaded", () => {
  const root = read("app/layout.tsx");
  const tokens = read("app/design-system.css");
  assert.match(root, /design-system\.css/);
  for (const token of ["--nlc-color-navy-950", "--nlc-color-gold-500", "--nlc-color-canvas", "--nlc-color-text", "--nlc-color-danger-bg"]) {
    assert.ok(tokens.includes(token), "missing design token " + token);
  }
  assert.match(tokens, /@media \(max-width:767px\)/);
  assert.match(tokens, /@media \(prefers-reduced-motion:reduce\)/);
});

test("login and signup remain stacked and signup remains below the login card on narrow screens", () => {
  const styles = read("app/globals.css");
  const login = read("app/page.tsx");
  assert.match(styles, /\.nlc-auth-layout\s*\{[^}]*display:\s*grid/);
  assert.match(styles, /@media \(max-width: 760px\)\s*\{[\s\S]*?\.nlc-auth-layout\s*\{\s*grid-template-columns:minmax\(0,1fr\)/);
  assert.match(login, /<section className="nlc-auth-form-panel"[^>]*>[\s\S]*?<form className="nlc-card nlc-auth-card"[^>]*>[\s\S]*?<\/form>\s*<p className="nlc-auth-signup">/);
  assert.match(styles, /\.nlc-auth-signup\s*\{[^}]*text-align:center/);
  assert.match(styles, /\.nlc-auth-signup\s*button/);
});

test("companies page preserves score release gating and readable status labels", () => {
  const page = read("app/dashboard/companies/page.tsx");
  const styles = read("app/design-system.css");
  assert.match(page, /company\.evaluation_status === "EVALUATED"/);
  assert.match(page, /company\.band !== "NOT_EVALUATED"/);
  assert.match(page, /typeof company\.compliance_score === "number"/);
  assert.match(page, /const band = released \?/);
  assert.match(page, /scope="col"/);
  assert.match(page, /badge-\$\{String\(band\)\.toLowerCase\(\)\}/);
  assert.match(styles, /\.badge-neutral[^{]*\{[^}]*color:var\(--nlc-color-neutral\)/);
});

test("shared controls expose consistent reusable component APIs", () => {
  const ui = read("components/ui.tsx");
  assert.match(ui, /export function Button/);
  assert.match(ui, /export function Card/);
  assert.match(ui, /export function DataTable/);
  assert.match(ui, /export function FormInput/);
  assert.match(ui, /export function StatusBadge/);
  assert.match(ui, /export function BandBadge/);
});

test("application route colours use the canonical semantic palette", () => {
  const routes = [
    "app/page.tsx", "app/signup/page.tsx", "app/verify/page.tsx",
    "app/dashboard/page.tsx", "app/dashboard/companies/page.tsx",
    "app/dashboard/companies/new/page.tsx", "app/dashboard/companies/[id]/page.tsx",
    "app/dashboard/companies/[id]/edit/page.tsx", "app/dashboard/companies/[id]/articles/page.tsx",
    "app/dashboard/companies/[id]/calendar/page.tsx", "app/dashboard/companies/[id]/forms/page.tsx",
    "app/dashboard/filings/page.tsx", "app/dashboard/rescue/page.tsx",
    "app/dashboard/documents/page.tsx", "app/dashboard/finance/page.tsx",
    "app/dashboard/commercial/page.tsx", "app/dashboard/billing/page.tsx",
    "app/dashboard/legal-basis/page.tsx", "app/dashboard/rules/page.tsx",
    "app/dashboard/profile/page.tsx", "app/dashboard/notifications/page.tsx",
    "app/dashboard/rjsc/page.tsx", "app/dashboard/admin/page.tsx",
    "app/dashboard/admin/legal-provenance/page.tsx",
    "app/dashboard/admin/portfolio-compliance/page.tsx"
  ];
  for (const route of routes) {
    assert.doesNotMatch(read(route), /#[0-9a-fA-F]{3,8}\\b/, "raw colour literal remains in " + route);
  }
});

test("global and shared workspace styles consume semantic tokens", () => {
  const globalStyles = read("app/globals.css");
  const systemStyles = read("app/design-system.css");
  const shared = read("components/ui.tsx");
  assert.doesNotMatch(globalStyles, /#[0-9a-fA-F]{3,8}\\b/);
  assert.doesNotMatch(systemStyles.slice(systemStyles.indexOf(".nlc-app-shell")), /#[0-9a-fA-F]{3,8}\\b/);
  assert.match(shared, /var\\(--nlc-color-success\\)/);
  assert.match(shared, /var\\(--nlc-color-text-subtle\\)/);
});
