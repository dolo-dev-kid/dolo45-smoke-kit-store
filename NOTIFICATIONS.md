# Notifications — SMS alerts for every purchase/booking repo

Events logged + alerted: orders, payments (order confirmed/fulfilled), Blessed Touch bookings, IT quote requests (`POST /api/it-quote`), site visits (page + referrer only, once per browser session, no fingerprinting).

Admin log: `/admin` → Notifications (also `GET /api/admin/notifications`, admin PIN). Stored in MongoDB `notifications` collection (in-memory fallback).

## Turn on real SMS (Twilio)
Set these env vars on the Render service — never hardcode or display the phone number in code/docs:
- `ALERT_PHONE` — Wesley's number, E.164 format (+1...)
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` — from a Twilio account + Twilio phone number
- Optional instead/additionally: `ALERT_WEBHOOK_URL` — POSTs JSON `{type,title,detail,createdAt}`

Without Twilio env, alerts still log in admin and fire the webhook if set; SMS status shows `not-configured`.
Twilio free trial: can only text verified numbers, messages carry a trial prefix, limited credit; a paid number is about $1/month plus per-text fees.

## Copy to other repos
Copy the `notify()` block from `server.js` (search `notifications: log + webhook + SMS`), call `notify(type, title, detail)` on order/booking/payment/quote, add the `/api/visit` beacon + `/api/admin/notifications`, and set the same env vars on that service.
