// Supabase Edge Function: register-shpikelgram
// Required function secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// The service-role key must NEVER be put in the HTML app or shared publicly.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  try {
    const { phone, password, name, username, system_username } = await req.json();
    const normalizedPhone = String(phone ?? "").replace(/\s+/g, "");
    const personal = String(username ?? "").replace(/^@/, "").toLowerCase();
    const system = String(system_username ?? "").replace(/^@/, "").toLowerCase();
    const displayName = String(name ?? "").trim();

    if (!/^\+888\d{3}$/.test(normalizedPhone))
      return reply({ error: "Некорректный номер Shpikelgram (+888 XXX)." }, 400);
    if (typeof password !== "string" || password.length < 6)
      return reply({ error: "Пароль должен содержать минимум 6 символов." }, 400);
    if (!displayName || displayName.length > 32)
      return reply({ error: "Укажи имя длиной до 32 символов." }, 400);
    if (!/^[a-z0-9_]{3,24}$/.test(personal) || !/^[a-z0-9_]{3,24}$/.test(system))
      return reply({ error: "Некорректный username." }, 400);
    if (personal === system)
      return reply({ error: "Два username должны отличаться." }, 400);

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return reply({ error: "На сервере не настроены секреты Supabase." }, 500);

    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const email = normalizedPhone.replace("+", "") + "@shpikelgram.local";
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName, virtual_phone: normalizedPhone },
    });

    if (createError) {
      const msg = /already|registered|exists/i.test(createError.message)
        ? "Этот номер уже зарегистрирован. Войди в аккаунт."
        : createError.message;
      return reply({ error: msg }, 409);
    }

    const { error: profileError } = await admin.from("profiles").insert({
      id: created.user.id,
      name: displayName,
      username: personal,
      system_username: system,
    });

    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      const msg = /unique|taken|already/i.test(profileError.message)
        ? "Один из этих username уже занят."
        : profileError.message;
      return reply({ error: msg }, 409);
    }

    return reply({ ok: true, user_id: created.user.id, email });
  } catch (error) {
    return reply({ error: error instanceof Error ? error.message : "Ошибка регистрации." }, 400);
  }
});
