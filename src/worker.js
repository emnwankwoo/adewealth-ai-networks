// Adewealth AI Networks — Cloudflare Worker
// Serves the static site from ./public and handles audit form submissions at POST /api/audit.
// Submissions are stored in Supabase (table: audit_requests) when SUPABASE_URL and
// SUPABASE_SECRET_KEY are set as Worker secrets. See README.md.

const BUSINESS_TYPES = new Set([
  "Home services (HVAC, plumbing, cleaning)",
  "Healthcare or dental practice",
  "Professional services (tax, legal, consulting)",
  "E-commerce or retail",
  "Real estate",
  "Agency or creative studio",
  "Something else",
]);
const BOTTLENECKS = new Set([
  "Operations & admin",
  "Lead follow-up & sales",
  "Customer support",
  "Content & reporting",
  "Not sure yet",
]);
const TEAM_SIZES = new Set(["Just me", "2–10", "11–50", "50+"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

async function handleAudit(request, env) {
  // Only accept submissions from this site's own pages.
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return json({ error: "Requests from other sites aren't accepted." }, 403);
  }
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
    return json({ error: "Send the form as JSON." }, 415);
  }

  let d;
  try {
    d = await request.json();
  } catch {
    return json({ error: "The form data couldn't be read." }, 400);
  }

  // Honeypot: real visitors never see or fill this field.
  if (d.company_site) return json({ ok: true });

  const name = String(d.name || "").trim();
  const email = String(d.email || "").trim();
  const errors = [];
  if (!name || name.length > 120) errors.push("name");
  if (!EMAIL_RE.test(email) || email.length > 200) errors.push("email");
  if (!BUSINESS_TYPES.has(d.type)) errors.push("type");
  if (!BOTTLENECKS.has(d.bottleneck)) errors.push("bottleneck");
  if (!TEAM_SIZES.has(d.team)) errors.push("team");
  if (errors.length) return json({ error: "Some fields are missing or invalid.", fields: errors }, 422);

  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    return json({ error: "The audit form isn't connected to storage yet." }, 503);
  }

  const key = env.SUPABASE_SECRET_KEY;
  const headers = { apikey: key, "Content-Type": "application/json", Prefer: "return=minimal" };
  // Legacy service_role keys are JWTs and also go in the Authorization header.
  if (!key.startsWith("sb_secret_")) headers.Authorization = `Bearer ${key}`;

  const res = await fetch(`${env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/audit_requests`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      name,
      email,
      business_type: d.type,
      bottleneck: d.bottleneck,
      team_size: d.team,
      country: request.cf?.country ?? null,
      user_agent: (request.headers.get("User-Agent") || "").slice(0, 300),
    }),
  });

  if (!res.ok) {
    console.error("Supabase insert failed", res.status, await res.text());
    return json({ error: "The request couldn't be saved. Try again in a minute." }, 502);
  }
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/audit") {
      if (request.method !== "POST") return json({ error: "Use POST." }, 405);
      return handleAudit(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
