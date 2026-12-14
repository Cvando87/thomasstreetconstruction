# Quote email setup

The Start Your Project form posts to `POST /api/quote` on the Cloudflare Worker. The Worker sends two messages through [Resend](https://resend.com): one to Chris, and a confirmation back to the homeowner.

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
6. Deploy the Worker by hand to the business Cloudflare account. Auto-deploy is not connected, so merging a pull request does not publish the Worker. From this repo, run `npx wrangler deploy` while logged into that account. Keep the existing `RESEND_API_KEY` secret in place. Then submit the form once, with a photo, and confirm both inboxes.

Local check, without sending mail:

```bash
node --test test/quote.test.mjs
```
