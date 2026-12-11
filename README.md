# Flowboard

A self-hosted MERN project management platform inspired by agile issue trackers. Flowboard provides workspaces, projects, Kanban boards, backlogs, sprints, issue tracking and team collaboration in a responsive React application.

Use the Docker Compose setup for the fastest local experience. Use the manual setup when you need to run the React and API processes independently.

## Features

- Email/password registration, JWT sessions, scrypt password hashing and authentication rate limiting.
- Workspace-scoped owner/admin/member permissions; registered users can be added by email.
- Multiple projects with unique project keys and atomically allocated issue numbers.
- Task, bug and story types; priority, description, story points, assignee, due date and sprint.
- Four-column Kanban with native drag and drop; status can also be changed in the issue editor on touch devices.
- Search, priority/sprint filters, backlog list and project completion statistics.
- Sprint planning, start/complete transitions and completion summaries.
- Issue comments and recent activity history.
- Authenticated Socket.IO project refresh notifications, with 30-second polling fallback.
- Docker Compose, Nginx proxy, MongoDB persistent storage, unit and opt-in API integration tests, GitHub Actions CI.

## Quick start (recommended)

Requirements: Docker Desktop with Compose V2, internet access for images and npm packages, free local ports 5173 and 4000.

PowerShell commands below run from the repository root:

```powershell
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

If Node is unavailable, generate a random secret with another password generator. Edit `.env` and replace `JWT_SECRET` with the generated value (at least 32 characters). Then:

```powershell
docker compose up --build -d
docker compose ps
```

Open http://localhost:5173. Register an account, create a workspace, create a project with a key such as `DEMO`, then create issues. API health: http://localhost:4000/api/health.

Register a second account in a different browser profile, then use the owner account's **Team > Add member** to add its email. Both accounts can open the same project to test live updates. There is no email delivery service or invitation acceptance workflow; existing accounts are added directly by authorized users.

To load sample issues (optional, after the API starts):

```powershell
node scripts/seed.mjs
```

The script creates a unique demo account and workspace on each run, prints the generated local login credentials, and inserts six sample issues plus a sprint. Use only with your local instance.

Stop with `docker compose down`. MongoDB data remains in the named volume. `docker compose down -v` deletes all database data; use only if you intentionally want to reset it.

## Run without Docker for the application

Requirements: Node.js 22+, npm, a running MongoDB 7 instance (e.g. `docker run --rm -p 127.0.0.1:27017:27017 mongo:7`).

Terminal 1 (PowerShell):

```powershell
Copy-Item .env.example server/.env
# Edit server/.env and replace JWT_SECRET first.
cd server
npm install
npm run dev
```

Terminal 2:

```powershell
cd client
npm install
npm run dev
```

Vite proxies API and Socket.IO requests to port 4000. If you change the API port, update `client/vite.config.js` accordingly. Default UI URL: http://localhost:5173.

## Tests

```sh
cd server
npm test
```

The domain unit tests need only Node. For the API integration test install dependencies and set `TEST_MONGO_URI` to a disposable MongoDB instance. The test creates and drops a uniquely named test database.

```powershell
$env:TEST_MONGO_URI='mongodb://localhost:27017'
npm test
```

For the frontend, `cd client; npm install; npm run build` (from repository root). CI builds the frontend and runs the MongoDB integration test automatically on push and pull requests.

## Technology and architecture

React 18 + Vite + Lucide icons, Node.js 22 + Express 4, MongoDB 7 + Mongoose 8, Socket.IO 4, Docker and Nginx. See [architecture](docs/ARCHITECTURE.md) and [API reference](docs/API.md).

```text
flowboard/
  client/                React frontend and Nginx configuration
  server/src/            Express API, schemas, domain logic and sockets
  server/test/           Unit and optional MongoDB integration tests
  scripts/               Optional local sample data generator
  docs/                  Architecture and REST API documentation
  .github/workflows/     Continuous integration
  compose.yaml           Local deployment
  .env.example           Environment settings (no real credentials)
```

## Security and scope

This is an original portfolio-oriented starter, not an enterprise Jira replacement. The default Compose deployment binds the web and API ports to localhost; MongoDB is not published. The database has no authentication in the local Compose configuration. Before public deployment, configure authenticated MongoDB, TLS, secure secret storage, backups, reverse-proxy rate limiting, dependency auditing and appropriate monitoring. JWT access tokens are stored in browser session storage, expire after eight hours, and are not individually revocable; production deployments should consider HttpOnly session cookies or a revocable token design. The password hashing operation is synchronous; use a worker or async implementation for high traffic. The current board supports moving between columns, not custom ordering within a column. Sprint completion does not automatically move unfinished issues. There is no billing, password reset, email verification, membership removal, file upload, full-text search index, Redis adapter, or cross-instance Socket.IO broadcast. Activity history is best-effort, not an immutable audit trail. API responses load the full project issue collection; pagination should be added for large deployments. The project intentionally uses a single API process and MongoDB for simplicity.

Validation at packaging: six domain unit tests passed; server JavaScript and frontend JSX syntax checks passed. MongoDB API integration, browser interaction, Docker deployment and frontend dependency build were not run in the packaging environment because dependencies/registry and MongoDB runtime were unavailable. CI is provided but its results are not yet verified. Dependency ranges are included without generated lockfiles; generate and commit lockfiles after your first successful install.

## License

MIT. Third-party dependencies retain their respective licenses.
