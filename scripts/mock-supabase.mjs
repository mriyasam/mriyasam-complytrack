// Local-only test service. The application uses its normal auth and data clients.
import http from "node:http";
import { generateKeyPairSync, sign, verify } from "node:crypto";
import { readFileSync } from "node:fs";
const port = 4555,
  origin = `http://127.0.0.1:${port}`;
const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const jwk = {
  ...publicKey.export({ format: "jwk" }),
  kid: "local-ui-test",
  alg: "RS256",
  use: "sig",
};
const enc = (v) =>
  Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString(
    "base64url",
  );
const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const labels = {
  hr_documentation: "HR Documentation",
  record_checks: "Record Checks",
  declarations: "Declarations",
  policy_reviews: "Policy Reviews",
  driving_requirements: "Driving Requirements",
  evaluations: "Evaluations",
  training: "Training",
};
const seed = readFileSync(
  new URL(
    "../supabase/migrations/20261111000830_prototype_reference_and_synthetic_fixtures.sql",
    import.meta.url,
  ),
  "utf8",
);
const docs = [
  ...seed.matchAll(
    /insert into public.document_definitions[^\n]+select '([^']+)','((?:''|[^'])*)',id from public.document_categories where code='([^']+)'/g,
  ),
].map((m, i) => ({
  id: uid(100 + i),
  code: m[1],
  active: true,
  display_name: m[2].replaceAll("''", "'"),
  input_kind: null,
  counts_toward_compliance: true,
  document_categories: { code: m[3], label: labels[m[3]] },
  category_code: m[3],
  document_rule_versions: [
    {
      version: 1,
      approval_status: "draft",
      initial_due_mode: "unknown",
      initial_warning_mode: "none",
      renewal_mode: "unknown",
      renewal_warning_mode: "none",
    },
  ],
}));
if (docs.length !== 48)
  throw new Error("Expected the sanitized 48-definition fixture");
const scores = [
  83,
  67,
  100,
  42,
  100,
  55,
  100,
  0,
  12,
  24,
  28,
  32,
  36,
  51,
  58,
  63,
  70,
  76,
  78,
  81,
  84,
  87,
  89,
  91,
  93,
  95,
  98,
  ...Array(15).fill(100),
  60,
  75,
];
const employees = scores.map((score, i) => ({
  id: uid(i + 1),
  employee_code: `SYN-${String(i + 1).padStart(4, "0")}`,
  is_synthetic: true,
  first_name: "Sample",
  last_name: `Employee ${String(i + 1).padStart(3, "0")}`,
  compliance_percent: score,
  percentage_method: "sample",
  snapshot_date: "2026-11-10",
  employment_status: i < 42 ? "active" : "terminated",
  start_date: "2026-08-12",
  hire_category_code: i % 2 ? "competency_based" : "education_based",
  hire_category: i % 2 ? "Competency-based" : "Education-based",
  employment_type: "Full-time",
  job_title: "Sample role",
  work_email: null,
  outstanding_count: 0,
  review_count: 48,
  signatures_needed: 0,
  submissions_needed: 0,
  driver_eligibility:
    (i + 1) % 3 === 0 ? "non_driver" : (i + 1) % 3 === 1 ? "driver" : "unknown",
}));
const obligations = employees.flatMap((e, i) =>
  docs.map((d, j) => ({
    id: uid(1000 + i * 48 + j),
    employee_id: e.id,
    document_id: d.id,
    first_name: e.first_name,
    last_name: e.last_name,
    employee_code: e.employee_code,
    document_name: d.display_name,
    category_code: d.category_code,
    category_name: labels[d.category_code],
    required_input: null,
    status_code:
      d.category_code === "driving_requirements" &&
      e.driver_eligibility === "non_driver"
        ? "not_applicable"
        : "needs_review",
    current_due_on: null,
    risk_starts_on: null,
    received_on: null,
    signed_on: null,
    rule_status: "draft",
    is_current: true,
    compliance_percent: e.compliance_percent,
    percentage_method: "sample",
  })),
);
function population(p, role) {
  return employees.filter(
    (e) =>
      (role !== "viewer" || e.id === uid(1)) &&
      (p.p_status === "all" ||
        e.employment_status === (p.p_status ?? "active")) &&
      (!p.p_hire_code || e.hire_category_code === p.p_hire_code) &&
      (!p.p_cohort_code ||
        p.p_cohort_code === "compliance" ||
        (p.p_cohort_code === "licensing" &&
          e.driver_eligibility === "driver") ||
        (p.p_cohort_code === "accreditation" &&
          /[123]$/.test(e.employee_code))) &&
      (!p.p_search ||
        `${e.first_name} ${e.last_name} ${e.employee_code}`
          .toLowerCase()
          .includes(p.p_search.toLowerCase())) &&
      (p.p_band === undefined ||
        p.p_band === "all" ||
        (p.p_band === "100" && e.compliance_percent === 100) ||
        (p.p_band === "below" && e.compliance_percent < 100) ||
        (["0", "1", "2", "3"].includes(p.p_band) &&
          Math.floor(e.compliance_percent / 25) === Number(p.p_band))),
  );
}
function overview(p, role) {
  const list = population(p, role),
    ids = new Set(list.map((e) => e.id)),
    items = obligations.filter((o) => ids.has(o.employee_id));
  const series = (key) =>
    Object.entries(
      list.reduce((a, e) => {
        const k = key(e);
        a[k] = (a[k] ?? 0) + 1;
        return a;
      }, {}),
    ).map(([label, value]) => ({ label, value }));
  return {
    data_mode: "synthetic_prototype",
    as_of_date: "2026-11-12",
    totals: {
      employees: list.length,
      fully_compliant: list.filter((e) => e.compliance_percent === 100).length,
      not_assessed: 0,
      sample_percentages: list.length,
      average_employee_percentage: list.length
        ? list.reduce((s, e) => s + e.compliance_percent, 0) / list.length
        : null,
      outstanding_obligations: 0,
      obligations_needing_review: items.filter(
        (o) => o.status_code === "needs_review",
      ).length,
      signatures_needed: 0,
      employees_at_risk: 0,
      upcoming_renewals: 0,
    },
    compliance_pie: series((e) =>
      e.compliance_percent === 100 ? "fully_compliant" : "incomplete",
    ),
    compliance_bars: series((e) =>
      e.compliance_percent === 100
        ? "100%"
        : e.compliance_percent < 25
          ? "0–24%"
          : e.compliance_percent < 50
            ? "25–49%"
            : e.compliance_percent < 75
              ? "50–74%"
              : "75–99%",
    ),
    employment_status_pie: series((e) => e.employment_status),
    document_category_bars: Object.entries(labels).map(
      ([category_code, category_name]) => ({
        category_code,
        category_name,
        outstanding: 0,
        due_soon: 0,
        complete: 0,
        needs_review: items.filter(
          (o) =>
            o.category_code === category_code &&
            o.status_code === "needs_review",
        ).length,
      }),
    ),
    renewal_week_bars: [],
  };
}
function listRows(p, role) {
  let rows = population(p, role);
  if (p.p_kind !== "employees" && p.p_kind !== undefined) {
    const ids = new Set(rows.map((e) => e.id));
    rows =
      p.p_kind === "renewals"
        ? []
        : obligations.filter(
            (o) =>
              ids.has(o.employee_id) &&
              o.status_code === "needs_review" &&
              (!p.p_category || o.category_code === p.p_category) &&
              (!p.p_item_state ||
                p.p_item_state === "all" ||
                p.p_item_state === o.status_code),
          );
  }
  const key = p.p_sort ?? "last_name";
  rows = [...rows].sort((a, b) => {
    const x = a[key],
      y = b[key];
    if (x === null || x === undefined)
      return y === null || y === undefined
        ? String(a.id).localeCompare(String(b.id))
        : 1;
    if (y === null || y === undefined) return -1;
    return (
      (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) *
        (p.p_desc ? -1 : 1) || String(a.id).localeCompare(String(b.id))
    );
  });
  const size = p.p_page_size ?? 10,
    page = Math.min(
      p.p_page ?? 0,
      Math.max(0, Math.ceil(rows.length / size) - 1),
    );
  return {
    total: rows.length,
    page,
    page_size: size,
    items: rows.slice(page * size, (page + 1) * size),
  };
}
function session(mode) {
  const role =
      mode === "viewer"
        ? "viewer"
        : mode === "ordinaryadmin"
          ? "admin"
          : "super_admin",
    id = uid(mode === "viewer" ? 901 : 900),
    email = `synthetic-${role}@bridgewayconnections.ca`,
    now = Math.floor(Date.now() / 1000);
  const user = {
    id,
    email,
    email_confirmed_at: "2026-11-10T00:00:00Z",
    aud: "authenticated",
    role: "authenticated",
    app_metadata: { provider: "azure", providers: ["azure"] },
    user_metadata: {
      given_name: "Sample",
      family_name: "Administrator",
      full_name: "Sample Administrator",
    },
    identities: [
      {
        id,
        provider: "azure",
        identity_data: {
          email,
          email_verified: true,
          iss: "https://login.microsoftonline.com/6fc14e02-a90a-45d5-9d29-00c87b36f94a/v2.0",
        },
      },
    ],
  };
  const payload = {
    sub: id,
    email,
    aud: "authenticated",
    role: "authenticated",
    iss: origin + "/auth/v1",
    iat: now,
    exp: now + 3600,
    session_id: uid(999),
    aal: "aal1",
    amr: [{ method: "oauth", timestamp: now }],
    app_metadata: user.app_metadata,
    test_role: role,
    test_mode: mode,
  };
  const unsigned =
    enc({ alg: "RS256", kid: jwk.kid, typ: "JWT" }) + "." + enc(payload);
  return {
    access_token:
      unsigned +
      "." +
      sign("RSA-SHA256", Buffer.from(unsigned), privateKey).toString(
        "base64url",
      ),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: "local-only-refresh",
    user,
  };
}
function claims(req) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer /, "");
    const [h, p, s] = token.split(".");
    if (
      !verify(
        "RSA-SHA256",
        Buffer.from(h + "." + p),
        publicKey,
        Buffer.from(s, "base64url"),
      )
    )
      return null;
    return JSON.parse(Buffer.from(p, "base64url"));
  } catch {
    return null;
  }
}
const initialEmployees = structuredClone(employees);
const templates = [],
  templateVersions = [],
  reminderPrefs = [];
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, origin);
  const send = (data, status = 200, extra = {}) => {
    res.writeHead(status, { "content-type": "application/json", ...extra });
    res.end(JSON.stringify(data));
  };
  if (url.pathname === "/health") return send({ ready: true });
  if (url.pathname === "/test/session") {
    employees.splice(0, employees.length, ...structuredClone(initialEmployees));
    templates.length = 0;
    templateVersions.length = 0;
    reminderPrefs.length = 0;
    const s = session(url.searchParams.get("mode") ?? "admin");
    return send({
      session: s,
      cookieName: "sb-127-auth-token",
      cookieValue: "base64-" + enc(JSON.stringify(s)),
    });
  }
  if (url.pathname === "/auth/v1/.well-known/jwks.json")
    return send({ keys: [jwk] });
  const c = claims(req);
  if (!c) return send({ message: "Unauthorized" }, 401);
  if (url.pathname === "/auth/v1/user")
    return send({ ...session(c.test_mode).user, id: c.sub, email: c.email });
  if (url.pathname === "/auth/v1/logout") return send({});
  if (
    c.test_mode === "fail" &&
    !url.pathname.endsWith("/rpc/current_app_access") &&
    !url.pathname.endsWith("/rpc/get_page_access")
  )
    return send({ message: "Synthetic service failure" }, 503);
  let body = "";
  for await (const part of req) body += part;
  const p = body ? JSON.parse(body) : {};
  const role = c.test_role;
  if (url.pathname.endsWith("/rpc/current_app_access"))
    return send([{ email: c.email, role }]);
  if (url.pathname.endsWith("/rpc/get_page_access"))
    return send({
      dashboard: true,
      employees: role !== "viewer",
      documents: role !== "viewer",
      reports: true,
      users: ["super_admin", "admin"].includes(role),
      templates: role !== "viewer",
      cohorts: role !== "viewer",
      reminders: role !== "viewer",
    });
  if (url.pathname.endsWith("/rpc/create_document_definition")) {
    const id = uid(90000 + docs.length);
    docs.push({
      ...structuredClone(docs[0]),
      id,
      code: "custom_" + docs.length,
      display_name: p.p_name,
      input_kind: p.p_input ?? null,
      document_categories: { code: "training", label: "Training" },
    });
    return send(id);
  }
  if (url.pathname.endsWith("/rpc/save_document_rule_draft")) {
    const d = docs.find((d) => d.id === p.p_document);
    if (!d) return send({ message: "Not found" }, 404);
    const version = d.document_rule_versions.length + 1;
    d.document_rule_versions.push({
      ...p.p_values,
      version,
      approval_status: "draft",
    });
    return send(version);
  }
  if (url.pathname.endsWith("/rpc/list_app_user_details")) {
    const rows = [
      {
        email: "m@mriyas.com",
        first_name: "Hidden",
        last_name: "Account",
        role: "super_admin",
        active: true,
        menu_access: null,
      },
      {
        email: "sample@bridgewayconnections.ca",
        first_name: "Sample",
        last_name: "User",
        role: "viewer",
        active: true,
        menu_access: null,
      },
    ];
    if (role === "admin")
      rows.push({
        email: "peer@bridgewayconnections.ca",
        first_name: "Peer",
        last_name: "Admin",
        role: "admin",
        active: true,
        menu_access: null,
      });
    return send(
      rows.filter((r) => role === "super_admin" || r.role !== "super_admin"),
    );
  }
  if (url.pathname.endsWith("/rpc/provision_user_settings"))
    return ["super_admin", "admin"].includes(role) &&
      !(role === "admin" && p.target_role === "super_admin")
      ? send(null)
      : send({ message: "Denied" }, 403);
  if (url.pathname.endsWith("/rpc/list_app_users"))
    return send([
      { email: "m@mriyas.com", role: "super_admin", active: true },
      { email: "sample@bridgewayconnections.ca", role: "viewer", active: true },
    ]);
  if (url.pathname.endsWith("/rpc/update_employee_profile")) {
    const e = employees.find((e) => e.id === p.p_id);
    if (role === "viewer" || !e) return send({ message: "Denied" }, 403);
    Object.assign(e, {
      first_name: p.p_first,
      last_name: p.p_last.toUpperCase(),
      job_title: p.p_job,
      start_date: p.p_start,
    });
    return send(null);
  }
  if (url.pathname.endsWith("/rpc/save_document_template")) {
    if (role === "viewer") return send({ message: "Denied" }, 403);
    const id = p.p_template || uid(90000 + templates.length);
    if (!p.p_template)
      templates.push({
        id,
        label: p.p_label,
        active: true,
        document_definitions: docs.find((d) => d.id === p.p_document),
      });
    templateVersions.push({
      template_id: id,
      version: templateVersions.filter((v) => v.template_id === id).length + 1,
      body_text: p.p_body,
    });
    return send(id);
  }
  if (url.pathname.endsWith("/rpc/get_dashboard_snapshot")) {
    const data = overview(p, role);
    if (c.test_mode === "renewals") {
      data.renewal_week_bars = [
        { week_start: "2026-11-16", obligations: 2, employees: 2 },
      ];
      data.totals.upcoming_renewals = 2;
      data.totals.employees_at_risk = 2;
    }
    return send(data);
  }
  if (url.pathname.endsWith("/rpc/list_compliance_rows")) {
    if (c.test_mode === "renewals" && p.p_kind === "renewals")
      return send({
        total: 2,
        page: 0,
        page_size: 10,
        items: [
          {
            ...obligations[0],
            rule_status: "approved",
            status_code: "due_soon",
            required_input: "submit",
            current_due_on: "2026-11-20",
            risk_starts_on: "2026-11-13",
          },
          {
            ...obligations[49],
            rule_status: "approved",
            status_code: "due_soon",
            required_input: "submit",
            current_due_on: "2026-11-21",
            risk_starts_on: "2026-11-14",
          },
        ],
      });
    return send(listRows(p, role));
  }
  let rows = [];
  const table = url.pathname.split("/").at(-1);
  switch (table) {
    case "employees":
      rows = employees.filter((e) => role !== "viewer" || e.id === uid(1));
      break;
    case "document_templates":
      rows = templates;
      break;
    case "template_versions":
      rows = templateVersions;
      break;
    case "reminder_preferences":
      if (req.method === "POST") {
        reminderPrefs.splice(0, reminderPrefs.length, p);
        return send(null, 201);
      }
      rows = reminderPrefs;
      break;
    case "sent_reminder_history":
      rows = [];
      break;
    case "hire_categories":
      rows = [
        { code: "education_based", label: "Education-based" },
        { code: "competency_based", label: "Competency-based" },
      ];
      break;
    case "cohorts":
      rows = [
        { id: uid(700), code: "compliance", label: "Compliance" },
        { id: uid(701), code: "licensing", label: "Licensing" },
        { id: uid(702), code: "accreditation", label: "Accreditation" },
      ];
      break;
    case "document_categories":
      rows = Object.entries(labels).map(([code, label], i) => ({
        id: uid(500 + i),
        code,
        label,
      }));
      break;
    case "employee_compliance_summary":
      rows = employees.filter((e) => role !== "viewer" || e.id === uid(1));
      break;
    case "employee_obligation_status":
      rows = obligations.filter(
        (e) => role !== "viewer" || e.employee_id === uid(1),
      );
      break;
    case "employee_credentials":
      rows = [];
      break;
    case "cohort_memberships":
      rows = employees.map((e) => ({
        employee_id: e.id,
        cohort_id: uid(700),
        cohorts: { label: "Compliance" },
        left_on: null,
      }));
      break;
    case "document_definitions":
      if (req.method === "PATCH") {
        const id = url.searchParams.get("id")?.slice(3),
          d = docs.find((d) => d.id === id);
        if (d) Object.assign(d, p);
        return send(null);
      }
      rows = [
        ...docs,
        {
          ...docs[0],
          id: uid(80000),
          code: "continuing_education",
          display_name: "Continuing Education",
          counts_toward_compliance: false,
        },
      ];
      break;
    default:
      return send(
        { message: "Unhandled local test endpoint: " + url.pathname },
        404,
      );
  }
  for (const key of ["id", "employee_id", "status_code"]) {
    const v = url.searchParams.get(key);
    if (v?.startsWith("eq."))
      rows = rows.filter((r) => String(r[key]) === v.slice(3));
  }
  const order = url.searchParams.get("order")?.split(",")[0];
  if (order) {
    const [key, direction] = order.split(".");
    rows = [...rows].sort(
      (a, b) =>
        String(a[key] ?? "").localeCompare(String(b[key] ?? "")) *
        (direction === "desc" ? -1 : 1),
    );
  }
  const total = rows.length,
    offset = Number(url.searchParams.get("offset") ?? 0),
    limit = Number(url.searchParams.get("limit") ?? 10000);
  rows = rows.slice(offset, offset + limit);
  res.setHeader(
    "content-range",
    `${offset}-${offset + rows.length - 1}/${total}`,
  );
  if (req.headers.accept?.includes("vnd.pgrst.object+json"))
    return rows.length
      ? send(rows[0])
      : send({ code: "PGRST116", details: "0 rows" }, 406);
  return send(rows);
});
server.listen(port, "127.0.0.1", () =>
  console.log("Local synthetic Supabase test fixture ready"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => server.close(() => process.exit(0)));
