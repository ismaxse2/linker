# Linker

A service for creating digital business cards.

Users can create a personal card, add contact information and other content blocks, and then share it using a public link or QR code.

## Application Architecture

The following services are used in the local environment:

- a NestJS backend — `http://localhost:3000`;
- a Next.js frontend — `http://localhost:3001`;
- PostgreSQL — `localhost:5432`;
- Redis — `localhost:6379`;
- MinIO API — `localhost:9000`;
- MinIO Console — `localhost:9001`;
- MailHog SMTP — `localhost:1025`;
- MailHog Web UI — `http://localhost:8025`.

PostgreSQL is used to store the main application data.

Redis is used for temporary data and operations with a limited lifetime:

- refresh sessions;
- OTP codes;
- challenge requests;
- OTP resend limits.

Avatars and other files are stored in the S3-compatible MinIO storage.

For local development, email messages are sent through MailHog.

## Project Structure

```text
app/
├── api/
│   └── api-core/       # NestJS backend
└── web/
    └── web-client/     # Next.js frontend
```

Backend documentation:

```text
app/api/api-core/README.md
```

Frontend documentation:

```text
app/web/web-client/README.md
```

## Installation and Launch

Prepare the backend:

```bash
cd app/api/api-core
npm install
cp .env.example .env
```

Prepare the frontend:

```bash
cd app/web/web-client
npm install
cp .env.example .env
npm run dev
```

Start the required services from the project root:

```bash
docker compose up -d
```

Generate Prisma Client, apply migrations, and start the backend:

```bash
cd app/api/api-core
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```
