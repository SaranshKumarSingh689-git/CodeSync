# CodeSync --- Project Master Plan & Chat Handoff

> **Purpose:** This file is the single source of truth for building
> CodeSync across multiple ChatGPT conversations.\
> When a conversation becomes long or its context is no longer reliable,
> upload this file in a new chat and paste the latest relevant
> code/output from the previous chat. The assistant should continue from
> the recorded checkpoint rather than restarting.

------------------------------------------------------------------------

## 1. Project Summary

**Project name:** CodeSync\
**Project type:** Real-time collaborative code editor / browser-based
IDE\
**Primary goal:** Build a strong internship- and placement-ready
full-stack project demonstrating real-time systems, backend engineering,
concurrency, persistence, security, testing, and deployment.

### Product vision

Multiple users can join a shared coding project and edit the same files
simultaneously. They can see collaborators' cursors and presence,
communicate through chat, save document versions, and execute code in
isolated environments.

### Scope decision --- FINAL

**Use a Modular Monolith. Do not migrate to microservices.**

Keep one backend application and organize it into well-separated
modules. A modular monolith is sufficient for this project and avoids
unnecessary deployment and distributed-systems overhead.

Do not add Kafka, RabbitMQ, a separate API Gateway, or independently
deployed microservices unless the project requirements are deliberately
changed later.

------------------------------------------------------------------------

## 2. Final Technology Stack

  --------------------------------------------------------------------------
  Layer                   Technology                 Responsibility
  ----------------------- -------------------------- -----------------------
  Frontend                Next.js + TypeScript       Web application

  Styling                 Tailwind CSS               UI styling

  Code editor             Monaco Editor              VS Code-like editing
                          (`@monaco-editor/react`)   

  Backend                 Node.js + Express +        REST API and
                          TypeScript                 application logic

  Real-time transport     Socket.IO                  Rooms, events, presence
                                                     transport

  Concurrent editing      Yjs + y-monaco             CRDT-based
                                                     collaborative editing

  Database                PostgreSQL                 Users, projects, files,
                                                     messages, versions

  ORM                     Prisma                     Database schema and
                                                     queries

  Cache / ephemeral state Redis                      Presence and shared
                                                     ephemeral state

  Socket scaling          Socket.IO Redis Adapter    Cross-instance
                                                     broadcasts if multiple
                                                     instances are run

  Authentication          JWT + bcrypt               Authentication and
                                                     password hashing

  Code execution          Docker                     Isolated execution
                                                     environments

  Backend tests           Jest + Supertest           Unit and API
                                                     integration tests

  E2E tests               Playwright                 Browser workflow tests

  Local infrastructure    Docker Compose             PostgreSQL and Redis,
                                                     later execution support

  Reverse proxy           Nginx (optional deployment Routing and load
                          stage)                     balancing

  Version control / CI    Git + GitHub Actions       Source control and
                                                     automated checks
  --------------------------------------------------------------------------

### Important technical decisions

1.  **Yjs handles concurrent document state.** Socket.IO by itself does
    not resolve concurrent editing conflicts.
2.  **Socket.IO transports Yjs updates.** We will implement or use a
    compatible Socket.IO Yjs provider. Do not assume `y-websocket` is
    interchangeable with Socket.IO.
3.  **Yjs Awareness handles ephemeral collaborator state**, such as
    cursor positions and user presence. Do not persist cursor movement
    as document content.
4.  **PostgreSQL is the durable source of truth** for application data
    and persisted document state.
5.  **Redis Pub/Sub is not durable storage.** Use it for ephemeral
    coordination and Socket.IO cross-instance communication, not as the
    only document persistence mechanism.
6.  **Docker code execution is a security-sensitive feature.** Never
    execute submitted code directly in the main backend process or on
    the host. Use isolated containers with strict resource, filesystem,
    network, privilege, and timeout restrictions.
7.  Start with one backend instance. Add the Socket.IO Redis Adapter and
    test multiple instances only after single-instance collaboration
    works.

------------------------------------------------------------------------

## 3. High-Level Architecture

``` text
                         NEXT.JS CLIENT
                               |
                  REST API + Socket.IO connection
                               |
                               v
                    NODE.JS / EXPRESS SERVER
                    (MODULAR MONOLITH)
                               |
        +----------------------+----------------------+
        |          |           |          |           |
        v          v           v          v           v
      Auth      Projects  Collaboration  Documents    Chat
      Users     Members     Socket.IO     Yjs state  Messages
        |          |           |          |           |
        +----------+-----------+----------+-----------+
                               |
                 +-------------+-------------+
                 |                           |
                 v                           v
             PostgreSQL                    Redis
          durable application       presence / adapter /
          and document data          ephemeral state

                 Code execution (later phase)
                               |
                               v
                       Execution module
                               |
                               v
                    Isolated Docker containers
```

### Backend module boundaries

Each module should own its routes/controllers, service logic,
validation, and data-access logic where appropriate. Other modules
should use exported service interfaces rather than reaching into another
module's internals.

Suggested structure (adjust to the actual repository as implementation
evolves):

``` text
backend/
├── src/
│   ├── config/
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── projects/
│   │   ├── collaboration/
│   │   ├── documents/
│   │   ├── chat/
│   │   ├── execution/
│   │   └── notifications/
│   ├── sockets/
│   │   ├── index.ts
│   │   ├── roomHandler.ts
│   │   ├── documentHandler.ts
│   │   ├── chatHandler.ts
│   │   └── presenceHandler.ts
│   ├── middleware/
│   ├── utils/
│   ├── app.ts
│   └── server.ts
├── prisma/
│   └── schema.prisma
└── package.json

frontend/
├── app/
├── components/
│   ├── Editor/
│   ├── FileExplorer/
│   ├── Presence/
│   └── Chat/
├── hooks/
├── services/
└── types/

infrastructure/
├── docker-compose.yml
└── nginx/                 # Add when deployment requires it

docs/
├── architecture.md
├── database-design.md
└── api-documentation.md
```

This is a target structure, not a requirement to create every folder
immediately. Create folders when their phase begins.

------------------------------------------------------------------------

## 4. Product Features

### Core features --- must build

-   User registration and login
-   JWT-protected APIs and authenticated Socket.IO connections
-   Create, rename, and delete projects
-   Invite collaborators / manage project membership
-   Owner, Editor, and Viewer permissions
-   Create, rename, delete, and open files
-   Monaco Editor with syntax highlighting
-   Collaboration rooms
-   Real-time concurrent editing with Yjs
-   Live collaborator cursors and presence
-   Automatic document persistence
-   Reconnection and document recovery

### Advanced features --- build after core collaboration

-   Room chat and message history
-   Typing indicators
-   Document version history and restore
-   Redis-backed presence / Socket.IO multi-instance support
-   Multi-language code execution in isolated Docker containers
-   Execution timeout and CPU/memory restrictions
-   Automated tests, load tests, and deployment

Prioritize a reliable collaborative editor over adding many secondary
features.

------------------------------------------------------------------------

## 5. Phase-Wise Implementation Roadmap

The estimates below are approximate and should not be treated as
deadlines. Complete and verify each phase before moving on.

### Phase 1 --- Project setup and infrastructure

**Estimated time:** 2--3 days

Tasks: - Create Git repository and project folders. - Set up Next.js
with TypeScript and Tailwind CSS. - Set up Express with TypeScript. -
Add environment-variable handling. - Configure Docker Compose for
PostgreSQL and Redis. - Connect backend to PostgreSQL and Redis. - Add
health-check endpoints. - Verify frontend-to-backend communication.

Acceptance checklist: - \[ \] Frontend starts successfully. - \[ \]
Backend starts successfully. - \[ \] PostgreSQL is reachable from
backend. - \[ \] Redis is reachable from backend. - \[ \] Environment
secrets are not committed. - \[ \] Health checks return expected
results. - \[ \] Setup instructions are documented.

### Phase 2 --- Database and authentication

**Estimated time:** 3--4 days

Tasks: - Design Prisma schema. - Implement user registration and
login. - Hash passwords with bcrypt. - Add JWT authentication
middleware. - Add protected REST routes. - Authenticate Socket.IO
handshakes. - Implement logout/session strategy appropriate to the
chosen token storage. - Add input validation and consistent error
handling.

Initial data entities (refine when designing schema): - User - Project -
ProjectMember - File - FileVersion - CollaborationRoom - Message

Acceptance checklist: - \[ \] Registration works. - \[ \] Login works. -
\[ \] Passwords are hashed. - \[ \] Invalid/expired tokens are
rejected. - \[ \] Protected APIs reject unauthenticated requests. - \[
\] Socket.IO rejects unauthenticated connections. - \[ \] Prisma
migrations work from a clean database.

### Phase 3 --- Project and room management

**Estimated time:** 3--4 days

Tasks: - Create/list/get/update/delete projects. - Add project
membership and invitations. - Implement Owner, Editor, Viewer roles. -
Create and retrieve collaboration rooms. - Enforce authorization on
every project/file/room operation.

Acceptance checklist: - \[ \] Users can create and list their
projects. - \[ \] Project membership works. - \[ \] Role permissions are
enforced on the backend. - \[ \] Users cannot access projects they do
not belong to. - \[ \] Room membership is validated server-side.

### Phase 4 --- Monaco Editor and file explorer

**Estimated time:** 2--3 days

Tasks: - Add Monaco Editor to Next.js. - Build file explorer. - Create,
rename, delete, and open files. - Add language selection and syntax
highlighting. - Add editor themes and tabs. - Load/save a single user's
file before collaboration is added.

Acceptance checklist: - \[ \] Editor renders correctly. - \[ \] File
operations work. - \[ \] Language highlighting works. - \[ \] File
content is loaded from backend. - \[ \] File content can be saved and
reloaded.

### Phase 5 --- Socket.IO rooms and connection lifecycle

**Estimated time:** 3--4 days

Tasks: - Attach Socket.IO to the Express HTTP server. - Add JWT
handshake authentication. - Validate room access before joining. -
Implement join/leave events. - Add acknowledgements and structured error
responses. - Handle disconnects and reconnects. - Track room membership
safely.

Suggested event names (final payloads should be defined in code/docs): -
`room:join` - `room:leave` - `room:joined` - `room:error` -
`user:joined` - `user:left`

Acceptance checklist: - \[ \] Two browser sessions can join the same
authorized room. - \[ \] Unauthorized users cannot join. - \[ \]
Join/leave notifications work. - \[ \] Disconnects clean up room
membership. - \[ \] Reconnection does not create duplicate presence
entries.

### Phase 6 --- Yjs collaborative editing

**Estimated time:** 5--7 days

Tasks: - Understand Y.Doc, updates, state vectors, and Awareness. -
Create a Y.Doc per collaborative file/document. - Bind Y.Text to Monaco
using y-monaco. - Implement a Socket.IO-compatible Yjs synchronization
provider. - Exchange document updates between authorized room members. -
Exchange Awareness updates for cursor/presence. - Prevent update loops
and clean up listeners/documents. - Test concurrent edits from
independent browser sessions.

Acceptance checklist: - \[ \] Two separate browser sessions edit the
same file. - \[ \] Both see remote edits without manual refresh. - \[ \]
Simultaneous edits converge to the same document state. - \[ \]
Cursor/awareness updates do not alter document text. - \[ \]
Unauthorized users cannot publish document updates. - \[ \]
Disconnect/reconnect restores a consistent document.

### Phase 7 --- Cursor, presence, and chat

**Estimated time:** 3--4 days

Tasks: - Display collaborator cursors and names. - Show active
collaborators. - Maintain online presence. - Implement room chat. -
Persist chat messages in PostgreSQL. - Add typing indicators if time
permits. - Handle presence expiry after abrupt disconnects.

Acceptance checklist: - \[ \] Collaborator cursors are visible. - \[ \]
User list updates on join/leave. - \[ \] Presence does not remain stuck
forever after disconnect. - \[ \] Chat messages are delivered to room
members. - \[ \] Chat history loads after refresh. - \[ \] Server
validates room membership for chat events.

### Phase 8 --- Persistence and version history

**Estimated time:** 3--5 days

Tasks: - Persist Yjs document state safely. - Use debounced or batched
persistence to avoid writing on every keystroke. - Store snapshots or
update logs with a clear recovery strategy. - Load persisted state when
a room/document is opened. - Implement version snapshots. - Implement
restore-to-version. - Test server restart and reconnect recovery.

Acceptance checklist: - \[ \] Document survives backend restart. - \[ \]
Two users load the same persisted state. - \[ \] Updates are not
silently lost during normal operation. - \[ \] Version history is
listed. - \[ \] Restoring a version produces the expected document. - \[
\] Persistence failures are logged and retried/handled.

### Phase 9 --- Redis scaling, code execution, testing, and deployment

**Estimated time:** 7--10 days; split into sub-milestones if needed.

**A. Redis and multi-instance support** - Add Socket.IO Redis Adapter. -
Test users connected to separate backend instances. - Store ephemeral
presence in Redis if needed. - Configure load balancing and sticky
sessions if HTTP long-polling is enabled. - Test behavior during Redis
interruption.

Acceptance: - \[ \] Cross-instance room broadcasts work. - \[ \]
Presence behavior is understood and tested. - \[ \] Redis is not treated
as the durable document database.

**B. Secure code execution** - Add an execution API/module. - Support a
small initial language set, then expand. - Run each submission in an
isolated container. - Enforce timeouts, CPU/memory limits, non-root
execution, restricted filesystem access, no privileged mode, and network
restrictions. - Clean up containers and temporary files. - Stream or
return execution output safely.

Acceptance: - \[ \] Supported sample programs execute. - \[ \]
Compilation/runtime errors are returned. - \[ \] Infinite loops are
stopped by timeout. - \[ \] Resource limits are enforced. - \[ \]
Submitted code cannot access the host or backend secrets. - \[ \]
Containers are cleaned up after execution.

**C. Testing and deployment** - Jest unit tests for
services/utilities. - Supertest API integration tests. - Playwright
end-to-end tests. - Collaboration tests with multiple browser
sessions. - Load test room connections and document updates. - Dockerize
the application. - Add CI checks with GitHub Actions. - Deploy and
document configuration.

Acceptance: - \[ \] Main user journey works on deployed environment. -
\[ \] Automated tests pass. - \[ \] No secrets are committed. - \[ \]
README has setup, architecture, features, screenshots, and demo
instructions. - \[ \] Performance claims are based on actual test
results.

------------------------------------------------------------------------

## 6. Suggested Initial API Areas

Exact routes and payloads should be decided when implementing each
module.

``` text
/api/auth
/api/users
/api/projects
/api/projects/:projectId/members
/api/projects/:projectId/files
/api/rooms
/api/rooms/:roomId/messages
/api/execution
```

All resource access must be authorized on the server. Hiding buttons in
the frontend is not security.

------------------------------------------------------------------------

## 7. Development Rules

1.  Implement one small feature at a time.
2.  Explain the purpose of each file and important code block.
3.  Do not paste an entire large application at once.
4.  After each feature, run the relevant test or manual verification.
5.  Do not proceed while a blocking error remains unresolved.
6.  Keep the existing working code; inspect it before proposing
    replacements.
7.  Prefer minimal targeted edits over rewriting files.
8.  Keep secrets in `.env`; commit only `.env.example` with placeholder
    values.
9.  Do not claim a feature is complete until it has been tested.
10. Record actual decisions, commands, test results, and known issues in
    the progress log below.
11. Avoid unnecessary dependencies and architecture changes.
12. If a technical choice changes, explain why and update this document.

------------------------------------------------------------------------

## 8. Chat Handoff Protocol

Use this process whenever starting a new ChatGPT conversation.

### What to provide in the new chat

1.  Upload this `CodeSync_Master_Plan_and_Handoff.md` file.
2.  Paste the latest relevant code from the previous chat (usually the
    file being edited and any directly related file).
3.  Paste the latest terminal output, test result, or error.
4.  Include the exact current checkpoint from the Progress Log.

### Prompt to paste into the new chat

``` text
We are continuing my CodeSync project. Read the uploaded
CodeSync_Master_Plan_and_Handoff.md completely and treat it as the
project's source of truth.

Do not restart the project or repeat completed phases.

Continue from the latest Progress Log checkpoint. First inspect the
code/output I paste below, identify exactly where we left off, and
tell me the next smallest implementation step.

Preserve the existing architecture: a TypeScript modular monolith
using Next.js, Express, Socket.IO, Yjs, PostgreSQL/Prisma, Redis,
and Docker. Do not introduce microservices.

Explain code changes step by step. Prefer targeted edits, give the
exact file path and commands, and wait for me to run/test each step
before moving on. If the supplied code conflicts with the plan or
progress log, point it out and ask before making a destructive change.

LATEST CODE / OUTPUT FROM PREVIOUS CHAT:
[Paste the relevant code, terminal output, or error here.]
```

### Important handoff tip

Do not paste the entire repository into every new chat. Paste only: -
the current file being changed, - directly related files/interfaces, -
the latest error or test output, - the current checkpoint.

If the assistant needs another file, provide that file when requested.

------------------------------------------------------------------------

## 9. Progress Log --- Update This After Every Work Session

**Current overall status:** Planning finalized; implementation not yet
confirmed started.

**Current phase:** Phase 1 --- Project setup and infrastructure.

**Last completed step:** Finalized the modular-monolith architecture,
technology stack, and phase roadmap.

**Next exact step:** Create the CodeSync repository and initialize the
Next.js frontend and Express/TypeScript backend. Then configure
PostgreSQL and Redis with Docker Compose.

### Phase status

  Phase                                             Status        Notes
  ------------------------------------------------- ------------- -----------
  1\. Setup and infrastructure                      NOT STARTED   Next step
  2\. Database and authentication                   NOT STARTED   
  3\. Projects and rooms                            NOT STARTED   
  4\. Monaco and file explorer                      NOT STARTED   
  5\. Socket.IO rooms                               NOT STARTED   
  6\. Yjs collaboration                             NOT STARTED   
  7\. Cursor, presence, chat                        NOT STARTED   
  8\. Persistence and versions                      NOT STARTED   
  9\. Redis scaling, execution, tests, deployment   NOT STARTED   

### Session notes

Add a new entry after each work session:

``` text
Date:
Phase:
Completed:
Files created/modified:
Commands run:
Tests and results:
Current errors / blockers:
Next exact step:
```

### Decisions / issues to remember

-   Architecture remains a modular monolith.
-   Do not restart completed phases in a new chat.
-   Do not assume code has been implemented just because it appears in
    the roadmap.
-   Verify the actual repository and latest code before suggesting
    changes.
-   Update the Progress Log when a phase or meaningful milestone is
    completed.
-   If a new chat receives code that is newer than this file, treat the
    actual code and latest user-provided test output as the current
    implementation evidence, then reconcile the log.

------------------------------------------------------------------------

## 10. Definition of Done

CodeSync is ready to showcase when:

-   Users can register and log in.
-   Users can create projects and invite collaborators.
-   Multiple users can edit a shared file concurrently.
-   Yjs keeps document states convergent.
-   Live cursors and presence work.
-   Documents persist across refreshes and server restarts.
-   Access permissions are enforced on the backend.
-   Code runs in appropriately isolated Docker containers.
-   Tests cover the main workflows.
-   The deployed demo and GitHub README explain the architecture and
    trade-offs.

**Build the reliable core first. A smaller, tested collaborative editor
is better than a large collection of unfinished features.**
