# Architecture

```mermaid
flowchart LR
    Browser[React browser client] --> Proxy[Nginx / Vite proxy]
    Proxy -->|REST| API[Express API]
    Proxy <-->|WebSocket| Socket[Socket.IO]
    API --> Auth[JWT and workspace access checks]
    Auth --> Domain[Projects / Issues / Sprints / Comments]
    Domain --> DB[(MongoDB)]
    Domain --> Socket
    Socket --> Browser
```

## Domain model

```mermaid
erDiagram
    USER ||--o{ WORKSPACE_MEMBER : belongs_to
    WORKSPACE ||--o{ WORKSPACE_MEMBER : contains
    WORKSPACE ||--o{ PROJECT : owns
    PROJECT ||--o{ ISSUE : tracks
    PROJECT ||--o{ SPRINT : schedules
    SPRINT o|--o{ ISSUE : groups
    ISSUE ||--o{ COMMENT : receives
    PROJECT ||--o{ ACTIVITY : records
    USER ||--o{ COMMENT : authors
```

`WORKSPACE_MEMBER` is an embedded array in MongoDB. Project key is unique per workspace. Issue numbers use an atomic increment and a unique compound index. Gaps after failed issue writes are expected. Sprints can be planned, active or completed; multiple active sprints are allowed. Completed sprints reject newly assigned issues.

## Authorization

| Operation | Owner | Admin | Member |
|---|---|---|---|
| Read workspace/project | Yes | Yes | Yes |
| Create project / sprint | Yes | Yes | No |
| Start/complete sprint | Yes | Yes | No |
| Create/update issues and comments | Yes | Yes | Yes |
| Delete issues | Yes | Yes | No |
| Add registered member | Yes | Yes | No |
| Add admin | Yes | No | No |

Every project route resolves the project and verifies workspace membership; issue and sprint lookups additionally constrain project ID. Assignment checks ensure users belong to the workspace. Socket connections verify JWT, and room joins check project membership. Broadcasts carry only the project ID; authorized clients refetch REST data. The current deployment is single-instance, with no cross-instance message broker.

## Event sequence

```mermaid
sequenceDiagram
    participant A as User A
    participant API as Express API
    participant DB as MongoDB
    participant WS as Socket.IO
    participant B as User B
    A->>API: PATCH issue status (JWT)
    API->>DB: Check project and workspace membership
    API->>DB: Update issue and append activity
    API->>WS: project:changed
    WS-->>B: Refresh notification
    B->>API: GET project (JWT)
    API-->>B: Updated issues and metrics
    API-->>A: Updated issue
```

Activity and issue updates are not one transaction. Activity recording is best-effort. The client periodically refetches to recover from missed socket messages. Concurrent edits use last-write-wins behavior for fields sent in the request.
