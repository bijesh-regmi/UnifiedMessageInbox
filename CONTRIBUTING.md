# Contributing

Thanks for helping improve Unified Message Inbox.

## Local Development

1. Fork and clone the repository.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and fill only the providers you are testing.
4. Run `npm test` before opening a pull request.

## Pull Requests

Keep PRs focused and include:

- The platform or API surface changed.
- Any required environment variables.
- Test coverage or manual webhook payloads used for validation.

Avoid committing access tokens, webhook secrets, real customer payloads, or screenshots that expose private IDs.
