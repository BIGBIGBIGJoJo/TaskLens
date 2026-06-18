# TaskLens

TaskLens is a GraphQL team productivity SaaS MVP. It is a single Next.js App Router application with an Apollo GraphQL API, Prisma/PostgreSQL data layer, Auth.js sessions, and an analytics-first operational dashboard.

## Stack

- Next.js 16, React 19, TypeScript
- Apollo Server route handler and Apollo Client
- Prisma 7 with PostgreSQL
- Auth.js / NextAuth with GitHub OAuth and a local seeded demo provider
- Tailwind CSS 4 with local shadcn-style UI primitives
- Recharts for analytics visualization
- Vitest, GraphQL Code Generator, Playwright
- Docker and Docker Compose

## Run With Docker

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000), then use **Demo sign in**.

If port `3000` is already in use:

```bash
APP_PORT=3002 docker compose up --build
```

Compose starts PostgreSQL, builds the app, applies the Prisma schema with `db:push`, seeds the workspace, and starts the production Next server. This reseed behavior is for the local demo flow only.

## Local Development

```bash
npm install
cp .env.example .env
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

The default `.env.example` uses a local PostgreSQL URL. Start your own Postgres or use Docker Compose for the database.

## Architecture

```mermaid
flowchart LR
  Browser["Next.js dashboard UI"] --> ApolloClient["Apollo Client + typed operations"]
  ApolloClient --> GraphQL["/api/graphql Apollo Server route"]
  Browser --> AuthRoute["/api/auth Auth.js route"]
  GraphQL --> Context["GraphQL context: session, user, Prisma, RBAC"]
  AuthRoute --> Prisma["Prisma Client"]
  Context --> Prisma
  Prisma --> Postgres["PostgreSQL"]
  GraphQL --> Analytics["Analytics resolvers from task/status tables"]
```

Core boundaries:

- `src/lib/auth.ts`: Auth.js providers and session callbacks.
- `src/graphql`: SDL, context, validators, resolvers, and operation documents.
- `src/lib/rbac.ts`: membership and role enforcement.
- `src/lib/analytics.ts`: database-backed task analytics calculations.
- `prisma/schema.prisma`: Auth.js persistence plus team/project/task domain model.
- `src/components/dashboard`: Operational Canvas dashboard experience.

## GraphQL

The SDL lives in [src/graphql/schema.graphql]. Frontend operations live in [src/graphql/operations.ts] and are generated with:

```bash
npm run codegen
```

Implemented API areas:

- Queries: `me`, `teams`, `team`, `projects`, `project`, `tasks`, `task`, `activityFeed`, `taskAnalytics`
- Mutations: team creation, member invites and role updates, project CRUD/archive, task CRUD/status/assignment, comments
- Subscriptions: SDL-defined `taskChanged`, `commentAdded`, and `activityCreated`

Subscriptions are documented as an MVP extension. The current Next route handler deployment uses Apollo polling on dashboard queries as the realtime fallback.

## Auth Model

Auth.js is the identity source for GraphQL context. Every resolver calls session-backed auth helpers before returning team-scoped data.

- GitHub OAuth is enabled when `GITHUB_ID` and `GITHUB_SECRET` are set.
- Email auth is intentionally skipped in this pass; no email provider is registered.
- The local demo provider is enabled by `DEMO_LOGIN_ENABLED=true` and signs in the seeded user from `DEMO_USER_EMAIL`.

RBAC hierarchy:

`OWNER > ADMIN > MEMBER > VIEWER`

Viewers can read team data. Members can mutate project task/comment workflows. Admins and owners manage invitations and role changes. Owner-only protections prevent non-owners from changing owner roles.

## Data Model

The Prisma schema includes:

- Auth.js persistence: `User`, `Account`, `Session`, `VerificationToken`
- Workspace model: `Team`, `Membership`, `Invitation`
- Work model: `Project`, `Task`, `Label`, `TaskLabel`, `Comment`
- Audit and analytics: `ActivityEvent`, `TaskStatusHistory`

Analytics are derived from tasks and status history rows, not hardcoded chart values.

## Quality

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

E2E:

```bash
npm run test:e2e
RUN_DB_E2E=true npm run test:e2e
```

The DB-backed E2E workflow expects Postgres plus a migrated schema and `npm run db:seed`.

## Deployment

See [docs/deployment-render.md].

## Portfolio Notes

TaskLens is designed to show full-stack product judgment:

- GraphQL is central, typed, validated, paginated, and RBAC-aware.
- The dashboard emphasizes operational use, not marketing presentation.
- Activity events and status history support auditability and analytics.
- Docker Compose provides an immediate seeded demo.
- Render deployment uses the same Dockerized app and managed PostgreSQL.
