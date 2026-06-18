# Render Deployment

TaskLens is intended to deploy as a Dockerized web service plus Render-managed PostgreSQL.

## Services

1. Create a Render PostgreSQL database.
2. Create a Render Web Service from this repository.
3. Select Docker as the runtime.
4. Use the repository `Dockerfile`.

## Environment Variables

Set these on the Render web service:

```text
DATABASE_URL=<Render PostgreSQL internal connection string>
NEXTAUTH_URL=https://<your-render-service>.onrender.com
NEXTAUTH_SECRET=<strong random secret>
GITHUB_ID=<GitHub OAuth client id>
GITHUB_SECRET=<GitHub OAuth client secret>
DEMO_LOGIN_ENABLED=false
DEMO_USER_EMAIL=alex.rivera@tasklens.dev
```

Email auth is intentionally not configured in the MVP; the runtime registers GitHub OAuth and the optional seeded demo provider only.

## Database Setup

For a first deploy, open a Render shell and run:

```bash
npm exec prisma migrate deploy
```

Do not run the local demo seed command against production unless you intentionally want the seeded portfolio workspace. For schema changes, create migrations locally with:

```bash
npm run db:migrate
```

Then commit `prisma/migrations`.

## GitHub OAuth Callback

In the GitHub OAuth app settings, set:

```text
https://<your-render-service>.onrender.com/api/auth/callback/github
```

## Realtime Note

The schema includes GraphQL subscription fields. The deployed MVP uses polling because the plain Next.js route handler is HTTP-only. To enable true subscriptions later, add a WebSocket server compatible with the selected Render deployment topology and wire `graphql-ws` to the same schema and context rules.
