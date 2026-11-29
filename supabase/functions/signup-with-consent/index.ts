import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const TERMS_VERSION = "1.0";
const PRIVACY_VERSION = "1.0";
const TERMS_HASH = "933ddd5686499368c24d2cbf6a34bf5ae44f672e6c8c244d0b967fefbc5436fe";
const PRIVACY_HASH = "d45c926e88a528f3096a40308297e5f9a2751ea5d22b310f979858ff0de117d2";
const SIGNUP_ENABLED = true;
const EMAIL_REDIRECT_URL = "https://legitloot.site/account.html";
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const RETENTION_MS = 24 * 60 * 60 * 1000;

const allowedOrigins = ["https://legitloot.site", "https://legitloot.pages.dev", "https://legitloot-preview.pages.dev"];
function allowedOrigin(origin: string): boolean {
  return allowedOrigins.includes(origin) ||
    (origin.startsWith("https://") && origin.endsWith(".legitloot.pages.dev")) ||
    (origin.startsWith("https://") && origin.endsWith(".legitloot-preview.pages.dev"));
}
function headers(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
}
const json = (body: unknown, status = 200, origin = "https://legitloot.site") =>
  new Response(JSON.stringify(body), { status, headers: headers(origin) });

function validDob(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
function northCarolinaDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
function ageOnDate(dob: string, today: string): number {
  const [year, month, day] = dob.split("-").map(Number);
  const [todayYear, todayMonth, todayDay] = today.split("-").map(Number);
  let age = todayYear - year;
  if (todayMonth < month || (todayMonth === month && todayDay < day)) age--;
  return age;
}
function getClientIp(req: Request): string {
  return (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown").slice(0, 128);
}
async function hashIp(ip: string): Promise<string> {
  const bytes = new TextEncoder().encode(ip);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "https://legitloot.site";
  if (!allowedOrigin(origin)) return new Response("Origin not allowed", { status: 403 });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
  if (!SIGNUP_ENABLED) return json({ error: "Account registration is temporarily unavailable." }, 503, origin);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Account registration is temporarily unavailable." }, 503, origin);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400, origin); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
  const dob = body.dateOfBirth;
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400, origin);
  if (password.length < 10 || password.length > 128) return json({ error: "Password must be at least 10 characters." }, 400, origin);
  if (!displayName || displayName.length > 40) return json({ error: "Display name is required (maximum 40 characters)." }, 400, origin);
  if (!validDob(dob)) return json({ error: "Enter a valid date of birth." }, 400, origin);
  const today = northCarolinaDate();
  if (dob > today || ageOnDate(dob, today) < 18) return json({ error: "You must be at least 18 years old to create a LegitLoot account." }, 403, origin);
  if (body.acceptTerms !== true || body.acceptPrivacy !== true) return json({ error: "You must accept the Terms and acknowledge the Privacy Notice." }, 400, origin);
  if (body.termsVersion !== TERMS_VERSION || body.privacyVersion !== PRIVACY_VERSION) return json({ error: "The policy versions have changed. Refresh and review the current documents." }, 409, origin);

  const publicClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "private" } });
  const ip = getClientIp(req);
  const ipHash = await hashIp(ip);
  const now = Date.now();
  try {
    await admin.from("signup_rate_limit_events").delete().lt("created_at", new Date(now - RETENTION_MS).toISOString());
    const { error: rateInsertError } = await admin.from("signup_rate_limit_events").insert({ ip_hash: ipHash });
    if (rateInsertError) throw rateInsertError;
    const { count, error: countError } = await admin.from("signup_rate_limit_events").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", new Date(now - RATE_WINDOW_MS).toISOString());
    if (countError) throw countError;
    if ((count ?? 0) > RATE_LIMIT) return json({ error: "Too many registration attempts. Try again later." }, 429, origin);
  } catch {
    return json({ error: "Account registration is temporarily unavailable." }, 503, origin);
  }

  const { data, error } = await publicClient.auth.signUp({
    email, password,
    options: { data: { display_name: displayName }, emailRedirectTo: EMAIL_REDIRECT_URL },
  });
  if (error || !data.user || (data.user.identities && data.user.identities.length === 0)) {
    return json({ error: "Registration could not be completed. Check the email address or try signing in." }, 400, origin);
  }

  const userId = data.user.id;
  const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 1000);
  const { error: ageError } = await admin.from("account_age_verifications").insert({
    user_id: userId, date_of_birth: dob, age_eligible: true, age_policy_version: "18-plus-v1",
  });
  if (ageError) {
    await admin.auth.admin.deleteUser(userId).catch(() => undefined);
    return json({ error: "Registration could not be securely completed. Please try again." }, 503, origin);
  }
  const { error: consentError } = await admin.from("account_policy_acceptances").insert([
    { user_id: userId, policy_type: "terms", policy_version: TERMS_VERSION, document_hash: TERMS_HASH, acceptance_ip: ip, user_agent: userAgent, source: "signup" },
    { user_id: userId, policy_type: "privacy", policy_version: PRIVACY_VERSION, document_hash: PRIVACY_HASH, acceptance_ip: ip, user_agent: userAgent, source: "signup" },
  ]);
  if (consentError) {
    await admin.from("account_age_verifications").delete().eq("user_id", userId);
    await admin.auth.admin.deleteUser(userId).catch(() => undefined);
    return json({ error: "Registration could not be securely completed. Please try again." }, 503, origin);
  }
  return json({ requiresEmailConfirmation: !data.session, message: data.session ? "Account created." : "Check your email to confirm your account." }, 201, origin);
});
