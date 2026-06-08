# Unified Message Inbox

A small Node.js service for receiving customer messages and message-like webhook events from social platforms, normalizing them, and exposing them through one inbox API.

The current integrations cover Facebook Messenger, Instagram Messaging, WhatsApp Cloud API, X Direct Message events, and TikTok webhook events. The project keeps the platform boundaries explicit: it replies where the public APIs support replies, and stores events where the platform does not offer a general inbox/reply surface.

## What You Get

- Webhook endpoints for Facebook, Instagram, WhatsApp, X, and TikTok.
- Meta webhook verification plus request signature checks.
- X CRC challenge support and webhook signature verification.
- TikTok webhook signature verification.
- A normalized conversation and message store with optional file persistence.
- Optional AI analysis for content flags and fraud-risk detection.
- Reply support for Facebook, Instagram, and WhatsApp.
- Simple API endpoints that can be replaced or backed by a database later.

This is meant to be a clean base for a real product, not a hosted help desk. The default store can run in-memory for demos or persist snapshots to a local JSON file for development.

## Platform Support

| Platform | Receives | Replies | Notes |
| --- | --- | --- | --- |
| Facebook Messenger | Page messaging webhooks | Yes | Requires Meta app setup, a Page access token, and the right messaging permissions. |
| Instagram | Instagram messaging webhooks | Yes | Requires a professional Instagram account connected through Meta. |
| WhatsApp | Cloud API message webhooks | Yes | Requires a WhatsApp Business Account and phone number ID. |
| X | Account Activity DM events | Not yet | Inbound support depends on X Account Activity access. Reply support needs OAuth/token storage first. |
| TikTok | Developer webhook events | No | TikTok does not expose a general business DM reply API through the public developer surface. |

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

The app starts on `http://localhost:3000`.

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/conversations
curl http://localhost:3000/api/messages
```

## Configuration

Copy `.env.example` to `.env` and fill in only the providers you are testing.

Important values:

- `INBOX_DATA_FILE`: optional JSON snapshot path for local persistence, for example `.data/inbox.json`.
- `AI_ENABLED`: enables LLM-backed message analysis.
- `AI_PROVIDER`: `openai`, `gemini`, `mistral`, `deepseek`, `kimi`, or `compatible`.
- `AI_AUTO_ANALYZE`: analyzes newly received inbound messages in the background.
- `WEBHOOK_VERIFY_TOKEN`: shared verification token for Meta webhook setup.
- `META_APP_SECRET`: enables Meta `x-hub-signature-256` verification.
- `X_CONSUMER_SECRET`: enables X CRC responses and webhook signature checks.
- `TIKTOK_CLIENT_SECRET`: enables TikTok webhook signature checks.

Provider access tokens are used only for outbound replies. Keep them out of commits and rotate them after demos.

If `INBOX_DATA_FILE` is unset, messages are kept only in memory. If it is set, the app writes an atomic JSON snapshot whenever a new message is accepted. This is useful for local development and small demos; production deployments should still use a real database.

AI analysis can flag abuse, spam, sensitive content, and fraud signals such as credential requests or unusual payment pressure. It is meant to help operators triage messages, not to make final enforcement decisions by itself. See [docs/AI.md](docs/AI.md).

## Webhook URLs

Expose the service over HTTPS, then register these callback URLs in the provider dashboards:

```text
https://your-domain.example/webhooks/facebook
https://your-domain.example/webhooks/instagram
https://your-domain.example/webhooks/whatsapp
https://your-domain.example/webhooks/x
https://your-domain.example/webhooks/tiktok
```

For local testing, use a tunnel such as ngrok, Cloudflare Tunnel, or a similar HTTPS forwarding service.

## API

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
  -d '{"text":"Thanks for reaching out. We are checking this now."}'
```

More endpoint details are in [docs/API.md](docs/API.md).

## Project Layout

```text
server.js                 # process entrypoint
src/app.js                # Express app, routes, error handling
src/config.js             # environment-backed configuration
src/ai/                   # LLM provider adapters and risk analysis
src/store.js              # inbox store boundary
src/persistence.js        # optional file-backed snapshots
src/platforms/            # provider webhook normalization and replies
src/signatures.js         # webhook verification helpers
test/app.test.js          # Node test runner coverage
```

## Development

```bash
npm test
npm audit --audit-level=moderate
npm start
```

Before using this in production, replace file snapshots with durable storage, add authentication for the API, queue-backed webhook processing, token rotation, rate limiting, and observability.

## Documentation

- [API reference](docs/API.md)
- [AI analysis](docs/AI.md)
- [Provider setup notes](docs/PROVIDERS.md)
- [Architecture notes](docs/ARCHITECTURE.md)
- [Roadmap](ROADMAP.md)

## License

MIT
