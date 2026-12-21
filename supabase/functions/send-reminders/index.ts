// =====================================================================
// AYYEL: the Edge Function "send-reminders".
// Supabase runs it every minute (see 3-schedule.sql). It finds the
// reminders whose time has come and sends them to the phones.
//
// Paste ALL of this into: Edge Functions → Deploy a new function →
// Via Editor, name it exactly:  send-reminders
// Needs two secrets (Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY
// =====================================================================

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const APP_URL = "https://ayyel-roan.vercel.app/";
const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";

const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Content-Type": "application/json",
};

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

    // The app asks for the public key (it is public, safe to share).
    if (req.method === "GET") {
        return new Response(JSON.stringify({ publicKey: VAPID_PUBLIC_KEY }), { headers: cors });
    }

    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
        return new Response(JSON.stringify({ error: "VAPID keys are missing" }), { status: 500, headers: cors });
    }
    webpush.setVapidDetails(APP_URL, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const now = new Date();

    // Take the reminders that are due, and mark them as sent in the same step
    // (so two runs never send the same reminder twice).
    const { data: due, error } = await db
        .from("reminders")
        .update({ sent: true })
        .eq("sent", false)
        .lte("remind_at", now.toISOString())
        .gte("remind_at", new Date(now.getTime() - 6 * 3600 * 1000).toISOString())   // skip very old ones
        .select("user_id, task_id, title");
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: cors });

    let sent = 0;
    for (const reminder of due ?? []) {
        const { data: subs } = await db
            .from("push_subscriptions")
            .select("endpoint, p256dh, auth")
            .eq("user_id", reminder.user_id);

        const payload = JSON.stringify({
            title: "تذكير من أيّل",
            body: reminder.title,
            tag: "myday-" + reminder.task_id,
            url: APP_URL,
        });

        for (const sub of subs ?? []) {
            try {
                await webpush.sendNotification(
                    { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
                    payload,
                    { TTL: 3600, urgency: "high" },
                );
                sent++;
            } catch (err) {
                const status = (err as { statusCode?: number }).statusCode;
                // The phone removed the app or turned notifications off: forget it.
                if (status === 404 || status === 410) {
                    await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
                } else {
                    console.error("push failed", status, err);
                }
            }
        }
    }

    // Tidy up: forget reminders sent more than a week ago.
    await db.from("reminders").delete().eq("sent", true)
        .lt("remind_at", new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString());

    return new Response(JSON.stringify({ due: due?.length ?? 0, sent }), { headers: cors });
});
