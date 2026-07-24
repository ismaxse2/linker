# Linker API

Backend service for creating digital business cards.

## Tech Stack

- NestJS
- TypeScript
- PostgreSQL
- Prisma ORM
- Redis
- JWT
- S3-compatible storage
- Swagger
- Jest and Supertest

## Features

- email registration and authentication;
- access JWT and refresh sessions;
- OTP confirmation for sensitive operations;
- password recovery;
- two-factor authentication;
- secure email change;
- card creation and editing;
- card block management;
- avatar uploads;
- public card access by `publicId`.

## Main External Dependencies

- PostgreSQL;
- Redis;
- S3-compatible storage;
- SMTP server.

## API Documentation

Swagger UI:

```text
http://localhost:3000/docs
```

OpenAPI JSON:

```text
http://localhost:3000/docs-json
```

Swagger includes descriptions of routes, DTOs, responses, authentication, and file uploads.

## Tests

Unit tests:

```bash
npm test
```

Integration tests:

```bash
npm run test:integration
```

Test coverage:

```bash
npm run test:cov
```

PostgreSQL and Redis must be running before integration tests are executed.

## Code Quality Checks

```bash
npm run format
npm run lint
npm test
npm run test:integration
npm run build
```

## Security

The backend uses:

- password hashing;
- short-lived access tokens;
- refresh tokens stored in `HttpOnly` cookies;
- CSRF protection for refresh and logout;
- refresh session revocation;
- OTP expiration and resend rate limits;
- rate limiting;
- ownership checks for cards and blocks;
- transactional block position updates.
