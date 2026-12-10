import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const ADMIN_EMAIL = "superadmin@tasawa9.com";
const DEFAULT_USERNAME = "chaib.aziz2004";
const DEFAULT_PASSWORD = "abdelaziz";
const EMERGENCY_CODE = "652004";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isAuthorized(username: string, password: string): boolean {
  if (username === EMERGENCY_CODE && password === EMERGENCY_CODE) return true;
  return username === DEFAULT_USERNAME && password === DEFAULT_PASSWORD;
}

async function ensureAdminProfile(admin: ReturnType<typeof createClient>) {
  const { data: existing, error: lookupError } = await admin
    .from("profiles")
    .select("id")
    .eq("email", ADMIN_EMAIL)
    .maybeSingle();
  if (lookupError) throw lookupError;

  if (!existing) {
    const { error: createError } = await admin.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: crypto.randomUUID() + crypto.randomUUID(),
      email_confirm: true,
    });
    if (createError) throw createError;
  }

  const { error: updateError } = await admin
    .from("profiles")
    .update({ role: "super_admin", kyc_status: "approved", is_suspended: false })
    .eq("email", ADMIN_EMAIL);
  if (updateError) throw updateError;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { username, password } = await req.json();
    if (typeof username !== "string" || typeof password !== "string") {
      return json({ error: "invalid_request" }, 400);
    }

    if (!isAuthorized(username.trim(), password)) {
      return json({ error: "invalid_credentials" }, 401);
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    await ensureAdminProfile(admin);

    const { data: link, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: ADMIN_EMAIL,
    });
    if (linkError || !link?.properties?.hashed_token) throw linkError ?? new Error("no_token");

    return json({ token_hash: link.properties.hashed_token });
  } catch (err) {
    console.error("admin-login failed", err);
    return json({ error: "server_error" }, 500);
  }
});
