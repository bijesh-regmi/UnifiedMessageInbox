# Security Policy

Please report vulnerabilities privately by opening a GitHub security advisory when available, or by contacting the repository owner.

## Supported Versions

The `main` branch is the only supported development line.

## Handling Secrets

- Never commit `.env` files or provider tokens.
- Use HTTPS webhook URLs in production.
- Configure provider secrets so webhook signatures are verified.
- Rotate access tokens after local demos or accidental exposure.
