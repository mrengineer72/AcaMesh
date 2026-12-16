# Contact form email setup

The contact form stores each message in `public.support_messages`. A Supabase
Database Webhook then calls `send-support-email`, which sends the notification
through Resend. The Resend API key is used only by the Edge Function.

## 1. Deploy the Edge Function

From the project folder, run:

```powershell
supabase link --project-ref zeefmblyudsyxgyejwpv
supabase functions deploy send-support-email --use-api
```

## 2. Add Supabase secrets

In Supabase Dashboard → Edge Functions → Secrets, add:

```text
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=AcaMesh <support@your-verified-domain.com>
SUPPORT_TO_EMAIL=gokhandogan478@gmail.com
```

`RESEND_FROM_EMAIL` must use a sender address from a verified Resend domain.

## 3. Create the Database Webhook

In Supabase Dashboard → Database → Webhooks, create a webhook with:

- Table: `public.support_messages`
- Event: `Insert`
- Type: `Supabase Edge Functions`
- Function: `send-support-email`
- Method: `POST`
- Header: add the Supabase secret key as `apikey`
- Header: `Content-Type: application/json`

The webhook payload is generated from the inserted row. The Edge Function
accepts only authenticated service-to-service calls and ignores other table
events.
