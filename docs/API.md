# REST API reference

Base: `/api`. Protected endpoints require `Authorization: Bearer <token>`. JSON request bodies. Errors use `{ "error": "message" }` with HTTP 400, 401, 403, 404, 409, 429 or 500. The default rate limiter may return text for 429. All IDs are MongoDB ObjectId strings.

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Health (public) |
| POST | `/auth/register` | Register (public) |
| POST | `/auth/login` | Sign in (public) |
| GET | `/auth/me` | Current user |
| GET | `/workspaces` | List accessible workspaces |
| POST | `/workspaces` | Create workspace |
| POST | `/workspaces/:wid/members` | Add registered user |
| GET | `/workspaces/:wid/projects` | List projects |
| POST | `/workspaces/:wid/projects` | Create project |
| GET | `/projects/:pid` | Project, members, issues, sprints, metrics, activity |
| POST | `/projects/:pid/issues` | Create issue |
| PATCH | `/projects/:pid/issues/:iid` | Update issue fields |
| DELETE | `/projects/:pid/issues/:iid` | Delete issue/comments |
| GET | `/projects/:pid/issues/:iid/comments` | List issue comments |
| POST | `/projects/:pid/issues/:iid/comments` | Create comment |
| POST | `/projects/:pid/sprints` | Plan sprint |
| PATCH | `/projects/:pid/sprints/:sid` | Start or complete sprint |

## Payload examples

Register: `{ "name": "Dev Lead", "email": "dev@example.test", "password": "long-example-password" }`. Returns `{ user, token }`. Login takes email and password.

Workspace: `{ "name": "Engineering" }`.

Add member: `{ "email": "other@example.test", "role": "member" }` (role `member` or `admin`).

Project: `{ "name": "Platform", "key": "PLAT", "description": "Core platform" }`.

Issue: `{ "title": "Build login", "description": "Implement sign in", "type": "story", "priority": "high", "status": "todo", "points": 5, "dueDate": "2027-01-15", "assignee": null, "sprint": null }`. Title required for creation. Status values: `todo`, `in_progress`, `review`, `done`. Types: `task`, `bug`, `story`. Priorities: `low`, `medium`, `high`, `urgent`. Points: integer 0–100. PATCH accepts a subset of issue fields. Set nullable fields to null to clear them.

Sprint: `{ "name": "Sprint 1", "goal": "Ship authentication", "startDate": "2027-01-01", "endDate": "2027-01-14" }`. Update `{ "status": "active" }` or `{ "status": "completed" }` in order.

Comment: `{ "body": "Ready for review" }`.

## Socket.IO

Connect to the same origin with `auth: {token}`. Emit `project:join` with a project ID and acknowledgement callback. The server responds with `{ok:true}` for authorized membership. Listen for `project:changed` containing `{projectId}`; refetch the project over REST. Reconnect and join after network loss.
