# Roadmap

The project is intentionally small right now. These are the next changes that would make it production-ready.

## Near Term

- Add a database-backed store with migrations for production deployments.
- Add API authentication for agents and internal tools.
- Add webhook replay protection and idempotency keys per provider.
- Add structured logging and request IDs.
- Add sample webhook payload fixtures for every provider.

## Platform Work

- Add Meta profile lookup behind a safe cache.
- Add WhatsApp template-message support.
- Add X OAuth and outbound DM support when the app has the right access.
- Add provider-specific rate-limit handling and retries.

## Product Work

- Add conversation assignment and status changes.
- Add tags, notes, and search.
- Add a minimal web UI for agents.
- Add export tools for compliance and portability.
