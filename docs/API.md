# API Reference

The API is deliberately small. Webhook handlers ingest provider payloads, normalize them, and store messages. The inbox endpoints expose that normalized state.

Set `INBOX_DATA_FILE` to persist the normalized inbox to a JSON snapshot between restarts. Leave it unset for a memory-only demo.

## Health

```http
GET /health
```

Returns basic service health and the configured platform list.

## Conversations

```http
GET /api/conversations
```

Optional query parameters:

- `platform`: `facebook`, `instagram`, `whatsapp`, `x`, or `tiktok`
- `status`: currently `open`

Example:

```bash
curl "http://localhost:3000/api/conversations?platform=facebook"
```

## Messages

```http
GET /api/messages
```

Optional query parameters:

- `conversationId`: normalized conversation ID, such as `whatsapp:15551234567`
- `platform`: provider filter

Example:

```bash
curl "http://localhost:3000/api/messages?conversationId=facebook:123456"
```

## Replies

```http
POST /api/messages/:messageId/reply
Content-Type: application/json

{
  "text": "Thanks, we are checking this now."
}
```

Replies are currently wired for Facebook Messenger, Instagram Messaging, and WhatsApp Cloud API. X and TikTok return `reply_not_supported` until provider-specific outbound support is added.

## Webhooks

```http
GET  /webhooks/facebook
POST /webhooks/facebook
GET  /webhooks/instagram
POST /webhooks/instagram
GET  /webhooks/whatsapp
POST /webhooks/whatsapp
GET  /webhooks/x
POST /webhooks/x
POST /webhooks/tiktok
```

Meta providers use the `hub.challenge` setup flow. X uses CRC challenge handling. TikTok currently only needs POST handling.
