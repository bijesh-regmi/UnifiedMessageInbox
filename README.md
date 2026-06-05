# Unified Message Inbox

Unified Message Inbox is an OSS starter for collecting customer messages and message-like webhook events from Facebook Messenger, Instagram Messaging, WhatsApp Cloud API, X, and TikTok into one simple inbox API.

It is intentionally platform-compliant: it receives webhooks, verifies provider handshakes/signatures where available, stores normalized conversations, and sends replies only where the public platform APIs support it.

## Status

This project is a practical starter, not a hosted help desk. It ships with an in-memory store so the integration surface is easy to understand. Production deployments should add durable storage, OAuth/token management, agent authentication, audit logs, rate limiting, and queue-backed webhook processing.

| Platform | Inbound | Reply support | Notes |
| --- | --- | --- | --- |
| Facebook Messenger | Webhook events | Graph Send API | Requires a Page access token and `pages_messaging` approval. |
| Instagram | Messaging webhooks | Graph Send API | Requires a professional Instagram account connected through Meta. |
| WhatsApp | Cloud API webhooks | Cloud API messages endpoint | Requires a WhatsApp Business Account, phone number ID, and approved templates for business-initiated messages. |
| X | Account Activity webhooks | Not implemented | Account Activity access is gated by X plan/review. |
| TikTok | Developer webhooks | Not supported | TikTok public APIs do not provide a general business DM reply API; webhook events are stored as inbox events. |

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

The service listens on `http://localhost:3000`.

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/conversations
curl http://localhost:3000/api/messages
```

## Webhook URLs

Configure HTTPS callback URLs in each developer console:

```text
https://your-domain.example/webhooks/facebook
https://your-domain.example/webhooks/instagram
https://your-domain.example/webhooks/whatsapp
https://your-domain.example/webhooks/x
https://your-domain.example/webhooks/tiktok
```

Meta channels use the same `WEBHOOK_VERIFY_TOKEN` for the `hub.challenge` verification handshake. X uses the CRC token challenge response and verifies `x-twitter-webhooks-signature` when `X_CONSUMER_SECRET` is configured. TikTok POSTs are verified with `TIKTOK_CLIENT_SECRET` when configured.

## Inbox API

List conversations:

```bash
curl "http://localhost:3000/api/conversations?platform=whatsapp"
```

List messages:

```bash
curl "http://localhost:3000/api/messages?conversationId=whatsapp:15551234567"
```

Reply to a supported inbound message:

```bash
curl -X POST "http://localhost:3000/api/messages/facebook:mid-1/reply" \
  -H "Content-Type: application/json" \
  -d '{"text":"Thanks for reaching out. We are on it."}'
```

## Platform Setup Notes

### Facebook Messenger

Create a Meta app, connect a Facebook Page, configure the Page webhook, subscribe to message fields, and set `FACEBOOK_PAGE_ACCESS_TOKEN`. Replies are sent with the Messenger Send API and must follow Meta messaging windows and permission rules.

### Instagram

Use a professional Instagram account connected through Meta, subscribe the app to Instagram messaging webhooks, and set `INSTAGRAM_PAGE_ACCESS_TOKEN`. Replies use the same Graph messaging pattern with an Instagram-scoped sender ID.

### WhatsApp

Use WhatsApp Cloud API, subscribe to the `messages` webhook field, and set `WHATSAPP_PHONE_NUMBER_ID` plus `WHATSAPP_ACCESS_TOKEN`. Free-form replies are normally limited to the customer service window; template messages are not implemented in this starter.

### X

Register `/webhooks/x` through the X Webhooks API and subscribe accounts through Account Activity. This starter handles CRC and inbound Direct Message event normalization. Sending DMs is intentionally left out until OAuth/user-token storage is added.

### TikTok

Register `/webhooks/tiktok` in the TikTok Developer Portal. TikTok webhooks are useful for authorization, content posting, and data portability events. This project stores those events in the inbox, but does not claim TikTok DM reply support.

## Development

```bash
npm test
npm start
```

`npm start` runs the production-style Node process. `npm run dev` uses `node --watch`.

## Security

Do not commit tokens or app secrets. Set `META_APP_SECRET`, `X_CONSUMER_SECRET`, and `TIKTOK_CLIENT_SECRET` in deployed environments so webhook verification is enforced.

## References

- [Meta Messenger Platform](https://developers.facebook.com/docs/messenger-platform/)
- [Meta WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api/)
- [X Account Activity API](https://docs.x.com/x-api/account-activity/introduction)
- [X Webhooks Quickstart](https://docs.x.com/x-api/webhooks/quickstart)
- [TikTok Webhooks Overview](https://developers.tiktok.com/doc/webhooks-overview)
- [TikTok Webhook Verification](https://developers.tiktok.com/doc/webhooks-verification)
