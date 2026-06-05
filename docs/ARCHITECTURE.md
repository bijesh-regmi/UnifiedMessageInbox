# Architecture

Unified Message Inbox is organized around a small ingestion pipeline:

1. A provider sends a webhook to `src/platforms/*`.
2. The platform adapter verifies the request when a secret is configured.
3. The adapter maps provider-specific payloads into the common message shape.
4. `src/store.js` records the message and updates the conversation summary.
5. The inbox API reads from the store.

## Message Shape

Normalized messages include:

- `platform`
- `conversationId`
- `nativeId`
- `senderId`
- `recipientId`
- `direction`
- `type`
- `text`
- `attachments`
- `receivedAt`
- `raw`

The `raw` field is kept so early integrations can inspect provider payloads without losing information. Production storage should be careful about retention and privacy rules.

## Store Boundary

The in-memory store is a replaceable boundary. A database-backed store should keep the same public methods:

- `addMessage(input)`
- `getMessage(id)`
- `listMessages(filters)`
- `listConversations(filters)`

That keeps provider adapters independent from the persistence choice.

## Outbound Replies

Outbound reply support is registered through `app.locals.senders`. Each platform can opt into replies by adding a sender function keyed by platform name.

This project does not try to hide provider policy. Messaging windows, template requirements, permission review, and rate limits are still enforced by the platform APIs.
