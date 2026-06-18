# GraphQL API

Endpoint:

```text
/api/graphql
```

Apollo Server is mounted through a Next.js route handler in `src/app/api/graphql/route.ts`.

## Context

Every request builds context from Auth.js:

- `user`: resolved from the current session.
- `prisma`: Prisma client using the PostgreSQL adapter.
- RBAC helpers: enforced by resolver functions in `src/lib/rbac.ts`.

Unauthenticated requests fail with `UNAUTHENTICATED`. Cross-team access fails with `FORBIDDEN`.

## Queries

- `me`
- `teams`
- `team(id)`
- `projects(teamId)`
- `project(id)`
- `tasks(projectId, filter, pagination)`
- `task(id)`
- `activityFeed(teamId, pagination)`
- `taskAnalytics(projectId, range)`

`tasks` supports status, assignee, priority, search, due-date filters, cursor pagination, and total counts.

## Mutations

- `createTeam`
- `inviteMember`
- `updateMemberRole`
- `createProject`
- `updateProject`
- `archiveProject`
- `createTask`
- `updateTask`
- `updateTaskStatus`
- `assignTask`
- `addComment`
- `updateComment`
- `deleteComment`

Mutations write normalized `ActivityEvent` rows where relevant. Status changes also write `TaskStatusHistory` rows for analytics.

## Subscriptions

The schema includes:

- `taskChanged(projectId)`
- `commentAdded(taskId)`
- `activityCreated(teamId)`

The MVP documents subscriptions but ships with dashboard polling because WebSocket transport support depends on the selected Next.js deployment runtime. Apollo Client polls the dashboard query every 15 seconds.

## Typed Operations

Frontend documents live in `src/graphql/operations.ts`.

Run:

```bash
npm run codegen
```

Generated operation artifacts are written to `src/generated/graphql`.
