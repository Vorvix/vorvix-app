// VORVIX – konateľ nastaví montérovi prihlasovacie meno a heslo.
// Volá sa z aplikácie (sb.functions.invoke('set-login')). Overuje, že volajúci je aktívny konateľ.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const LOGIN_DOMAIN = "login.vorvix.app"; // fiktívna doména – na tieto adresy sa nič neposiela

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // kto volá?
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  if (!u?.user) return json({ error: "Nie si prihlásený." }, 401);
  const { data: me } = await admin.from("workers").select("id, role, active").eq("user_id", u.user.id).maybeSingle();
  if (!me || !me.active || me.role !== "admin") return json({ error: "Iba konateľ môže nastavovať prihlásenie." }, 403);

  let body: { worker_id?: string; login?: string; password?: string };
  try { body = await req.json(); } catch { return json({ error: "Zlá požiadavka." }, 400); }
  const workerId = String(body.worker_id || "");
  let login = String(body.login || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!workerId) return json({ error: "Chýba montér." }, 400);
  if (!/^[a-z0-9._-]{3,40}$/.test(login) && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(login))
    return json({ error: "Prihlasovacie meno: 3–40 znakov, len malé písmená bez diakritiky, čísla, bodka, pomlčka (alebo e-mail)." }, 400);
  if (password && password.length < 6) return json({ error: "Heslo musí mať aspoň 6 znakov." }, 400);

  const { data: w } = await admin.from("workers").select("id, user_id, login").eq("id", workerId).maybeSingle();
  if (!w) return json({ error: "Montér neexistuje." }, 404);

  const { data: clash } = await admin.from("workers").select("id").eq("login", login).neq("id", workerId).maybeSingle();
  if (clash) return json({ error: "Toto prihlasovacie meno už má iný montér." }, 409);

  const email = login.includes("@") ? login : `${login}@${LOGIN_DOMAIN}`;
  let userId = w.user_id as string | null;

  if (userId) {
    const upd: Record<string, unknown> = { email, email_confirm: true };
    if (password) upd.password = password;
    const { error } = await admin.auth.admin.updateUserById(userId, upd);
    if (error) return json({ error: "Účet sa nepodarilo upraviť: " + error.message }, 400);
  } else {
    if (!password) return json({ error: "Pri novom prihlásení treba zadať heslo." }, 400);
    const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !created?.user) return json({ error: "Účet sa nepodarilo vytvoriť: " + (error?.message || "") }, 400);
    userId = created.user.id;
  }

  const { error: e2 } = await admin.from("workers").update({ user_id: userId, login }).eq("id", workerId);
  if (e2) return json({ error: "Uloženie zlyhalo: " + e2.message }, 400);
  return json({ ok: true, login });
});
