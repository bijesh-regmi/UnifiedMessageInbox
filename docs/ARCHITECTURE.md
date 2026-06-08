# Architecture

Unified Message Inbox is organized around a small ingestion pipeline:

1. A provider sends a webhook to `src/platforms/*`.
2. The platform adapter verifies the request when a secret is configured.
3. The adapter maps provider-specific payloads into the common message shape.
4. `src/store.js` records the message and updates the conversation summary.
5. Optional AI analysis attaches content and fraud-risk signals.
6. The inbox API reads from the store.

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
- `ai`

The `raw` field is kept so early integrations can inspect provider payloads without losing information. Production storage should be careful about retention and privacy rules.

The `ai` field is nullable. When present, it stores content flags, fraud-risk signals, provider metadata, and a short summary for operator triage.

## Store Boundary

The store is a replaceable boundary. By default it can run in memory; when `INBOX_DATA_FILE` is configured, `src/persistence.js` writes JSON snapshots to disk after each accepted message.

A database-backed store should keep the same public methods:

- `addMessage(input)`
- `getMessage(id)`
- `listMessages(filters)`
- `listConversations(filters)`
- `getSnapshot()`

That keeps provider adapters independent from the persistence choice.

## File Snapshots

File persistence is designed for local development, manual testing, and small demos. It writes the whole normalized inbox snapshot to a temporary file, then renames it into place. That keeps partial writes from corrupting the data file in normal shutdown cases.

Use a database for production traffic, concurrent workers, search, retention policies, or large message volumes.

## Outbound Replies

Outbound reply support is registered through `app.locals.senders`. Each platform can opt into replies by adding a sender function keyed by platform name.

This project does not try to hide provider policy. Messaging windows, template requirements, permission review, and rate limits are still enforced by the platform APIs.

## AI Analysis Boundary

`src/ai/providers.js` contains the provider-specific HTTP request shapes. `src/ai/analyzer.js` owns the risk schema and normalization. The store only persists the analysis result; it does not know which LLM produced it.
