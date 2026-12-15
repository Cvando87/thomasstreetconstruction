# Quote email setup

The Start Your Project form posts to `POST /api/quote` on the Cloudflare Worker. Visitors can upload up to eight project photos. The browser resizes large phone pictures before upload (about 5 MB each, 20 MB total). The Worker accepts the same limits. They can also paste a share link for bigger albums. The Worker sends two messages through [Resend](https://resend.com): one to Chris with any photo attachments, and a confirmation back to the homeowner.

Until `RESEND_API_KEY` is set, the form stays up and tells the visitor to call `(616) 375-1252` or email `chris.vandomelen@ts-contracting.com`.

## Environment variables

| Name | Required | Default |
|---|---|---|
| `RESEND_API_KEY` | Yes, for delivery | none |
| `QUOTE_TO_EMAIL` | No | `chris.vandomelen@ts-contracting.com` |
| `QUOTE_FROM_EMAIL` | No | `Thomas Street Construction <quotes@ts-contracting.com>` |

`QUOTE_FROM_EMAIL` must be an address on a domain verified in Resend. `quotes@ts-contracting.com` works after that domain is verified. Until then, use the sender address Resend gives the account.

## Resend and Cloudflare, about two minutes

1. Create a Resend account and verify the sending domain (`ts-contracting.com`) or copy the onboarding sender Resend provides.
2. In Resend, create an API key.
3. In the Cloudflare dashboard, open the `thomasstreetconstruction` Worker, then Settings, then Variables and Secrets.
4. Add `RESEND_API_KEY` as an encrypted secret. Do not put the key in `wrangler.jsonc` or in git.
5. Optionally add plain variables `QUOTE_TO_EMAIL` and `QUOTE_FROM_EMAIL` if the defaults above should change.
6. Deploy with `npx wrangler deploy`. That publishes `site/` and the Worker as they are. There is no generate step. Keep the existing `RESEND_API_KEY` secret. Submit the form once and confirm both inboxes.

Local check, without sending mail:

```bash
node --test test/quote.test.mjs
```
