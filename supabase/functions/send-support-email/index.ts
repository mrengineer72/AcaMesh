import { withSupabase } from "npm:@supabase/server@1";

type SupportMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
};

type WebhookPayload = {
  type: string;
  table: string;
  schema: string;
  record: SupportMessage | null;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

export default {
  fetch: withSupabase({ auth: "secret" }, async (request) => {
    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    try {
      const payload = (await request.json()) as WebhookPayload;

      if (
        payload.type !== "INSERT" ||
        payload.schema !== "public" ||
        payload.table !== "support_messages" ||
        !payload.record
      ) {
        return jsonResponse({ ignored: true });
      }

      const { id, name, email, subject, message } = payload.record;
      if (!id || !name || !email || !subject || !message) {
        return jsonResponse({ error: "Incomplete support message" }, 400);
      }

      const cleanEmail = email.trim();
      const cleanSubject = subject.replace(/[\r\n]/g, " ").trim();
      if (!/^\S+@\S+\.\S+$/.test(cleanEmail) || !cleanSubject) {
        return jsonResponse({ error: "Invalid contact details" }, 400);
      }

      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");
      const toEmail = Deno.env.get("SUPPORT_TO_EMAIL") || "gokhandogan478@gmail.com";

      if (!resendApiKey || !fromEmail) {
        console.error("Email service secrets are not configured.");
        return jsonResponse({ error: "Email service is not configured" }, 500);
      }

      const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `support-message-${id}`
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: cleanEmail,
          subject: `[AcaMesh Contact] ${cleanSubject}`,
          html: `
            <h2>New AcaMesh contact message</h2>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
            <p><strong>Subject:</strong> ${escapeHtml(cleanSubject)}</p>
            <hr>
            <p>${escapeHtml(message).replaceAll("\n", "<br>")}</p>
          `
        })
      });

      if (!resendResponse.ok) {
        console.error("Resend API error:", await resendResponse.text());
        return jsonResponse({ error: "Email service could not send the message" }, 502);
      }

      return jsonResponse({ ok: true });
    } catch (error) {
      console.error("send-support-email error:", error);
      return jsonResponse({ error: "Invalid webhook payload" }, 400);
    }
  })
};
