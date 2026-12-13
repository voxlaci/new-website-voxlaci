# STELLA 2027 handoff

The general page is /eventos/stella/, intake is /eventos/stella/application-2027/, and the private dashboard is /eventos/stella/admin/2027/. The 2026 intake and application records are separate. No live payment or market table reservations are enabled by this change.

Before production, apply migrations/0014_stella_2027.sql to the existing DB binding. Confirm RESEND_API_KEY and TURNSTILE_SECRET_KEY and the public site key's domain configuration. Verify the Cloudflare Access application covers /eventos/stella/admin/2027/ and reuse its existing authorised users and signed JWT verification. Do not remove the server-side guard. Test one synthetic submission on a non-production binding and verify storage, both emails, dashboard authentication and CSV export. The dashboard records whether each send was accepted by the email provider, not whether it arrived in the inbox.

Editable planning settings are in functions/_shared/stella-2027.js. Participation and residency prices carry over at the rates listed on the 2027 page. Confirm maximum accommodation capacity, room types and availability, meals and special diets, transport, optional services and payment stages before quoting.
