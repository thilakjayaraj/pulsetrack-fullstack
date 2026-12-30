# SprintPulse — Single-Tenant Internal Team Sprint & Issue Tracker; live url : https://sprintpluse.netlify.app/

> **Track. Solve. Move.**

A single-tenant, internal team Kanban **Sprint & Issue Tracker** built with **Java**, **Spring Boot 3.4.3**, **Spring Security (JWT + BCrypt)**, **PostgreSQL**, and a **Vanilla JavaScript SPA**.

In **v1.0**, all registered users share one workspace and board with `ADMIN` oversight and `USER` ownership rules. Full multi-tenant SaaS isolation (`companies`, invite codes, and team-level isolation) is scoped for the **v2.0 Roadmap**.

---

## Core Features

- **Authentication:** User registration (with client-side **Confirm Password** validation) and login backed by stateless JWTs and BCrypt password hashing.
- **Full Issue CRUD:** Create, view, edit, move across workflow lanes (`OPEN` → `IN_PROGRESS` → `RESOLVED`), and delete issues via a native HTML5 `<dialog>` modal.
- **Status & Priority Filtering:** Server-side filtering via query parameters (`GET /api/issues?status=&priority=`) with live global sprint counters.
- **Multi-User Assignment:** Live **Assign to** dropdown populated from `GET /api/users` when creating or editing issues.
- **My Assigned Issues Toggle:** One-click filter isolating issues assigned to the currently logged-in user.
- **Members Panel:** Top-bar directory modal with `ADMIN` accounts pinned at the top, showing per-member assigned issue counts (`OPEN` / `IN_PROGRESS` / `RESOLVED` breakdown) and click-to-filter support with a clear active filter pill.
- **RBAC Delete Protection:** Only `ADMIN` users or an issue's creator (`created_by`) can delete an issue; unauthorized attempts return `403 Forbidden` cleanly without removing the card.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Java (`pom.xml` target `17`; verified locally on JDK `26`), Spring Boot `3.4.3`, Spring Data JPA / Hibernate 6, Spring Security 6, JJWT `0.12.6`, Jakarta Validation |
| **Frontend** | HTML5, CSS3 (60-30-10 Warm Peach Cream `#FFE8D6` + Lime `#87E64B` + Marker Black `#191919`), Vanilla ES6+ JavaScript (`fetch` API, `textContent` XSS protection) |
| **Database** | PostgreSQL (`17` locally / `postgres:16-alpine` in Docker Compose) |
| **Testing & Containers** | JUnit 5, Mockito, multi-stage `Dockerfile` (`eclipse-temurin:17-jdk-alpine` / `eclipse-temurin:17-jre-alpine`), `docker-compose.yml` |

---

## System Architecture

![System Architecture](docs/system-architecture.jpg)

```text
[ Browser (SPA: index.html + style.css + app.js) ]
         │  HTTP / JSON + Authorization: Bearer <JWT>
         ▼
[ Spring Boot 3 REST API (com.sprintpulse) ]
  ├── config/security/  (SecurityConfig, JwtAuthenticationFilter, JwtService, CustomUserDetailsService)
  ├── exception/        (GlobalExceptionHandler, ResourceNotFound / Forbidden / Duplicate exceptions)
  ├── controller/       (AuthController, UserController, IssueController)
  ├── dto/              (Validated Java record DTOs — never exposes raw entities or passwordHash)
  ├── service/          (AuthService, IssueService + RBAC ownership rules)
  ├── repository/       (Spring Data JPA: UserRepository, IssueRepository)
  └── entity/           (User, Issue, Role, Status, Priority)
         │  JDBC / Hibernate JPA (open-in-view: false)
         ▼
[ PostgreSQL Database ]
  ├── users   (id, name, email [unique], password_hash, role, created_at)
  └── issues  (id, title, description, status, priority, created_by FK, assignee_id FK, created_at, updated_at)
```

### Architecture & Security Highlights

- **Layered Separation:** Strict `Controller → Service → Repository → PostgreSQL` flow using immutable Java `record` DTOs at the API boundary so raw JPA entities and `passwordHash` are never exposed.
- **Stateless JWT Auth:** Requests to `/api/**` (except `/api/auth/**`) require `Authorization: Bearer <token>`. CSRF is disabled because authentication uses explicit Bearer tokens rather than browser cookie sessions.
- **Password & Role Safety:** Passwords are hashed with `BCryptPasswordEncoder` (per-password salt). Registration always forces `Role.USER` server-side so callers cannot self-assign `ADMIN` privileges.
- **RBAC Enforcement:** Delete permissions are enforced in `IssueService` (`ADMIN` or issue creator only), throwing `ForbiddenOperationException` (`403 Forbidden`) otherwise.
- **Consistent Error Envelope:** `@RestControllerAdvice` (`GlobalExceptionHandler`) maps validation, not-found, conflict, auth, forbidden, and unexpected errors to a uniform JSON `ErrorResponse` (`timestamp`, `status`, `error`, `message`, `fieldErrors`).
- **Frontend XSS Safety:** All user-supplied fields (`title`, `description`, `name`, `email`) are rendered exclusively with `textContent` rather than unsafe `innerHTML`.
- **No Hardcoded Secrets:** Database credentials and `JWT_SECRET` are loaded strictly from environment variables.

### API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new `USER` account, return `201` with JWT + `UserSummary` |
| `POST` | `/api/auth/login` | Public | Authenticate credentials, return `200` with JWT + `UserSummary` |
| `GET` | `/api/users` | JWT | List registered users (`UserSummary[]`, `ADMIN` pinned first) |
| `POST` | `/api/issues` | JWT | Create a new issue (forced `OPEN`, optional `assigneeId`), return `201` |
| `GET` | `/api/issues` | JWT | List issues with optional `?status=&priority=` query filters |
| `GET` | `/api/issues/{id}` | JWT | Retrieve a single issue by ID (`404` if missing) |
| `PUT` | `/api/issues/{id}` | JWT | Update issue fields (`title`, `description`, `status`, `priority`, `assigneeId`) |
| `DELETE` | `/api/issues/{id}` | JWT + RBAC | Delete issue (`ADMIN` or creator only; returns `204` or `403`) |

---

## Project Structure

```text
sprintpulse/
├── docs/
│   └── system-architecture.jpg
├── frontend/
│   ├── assets/
│   │   ├── hero.jpg
│   │   └── logo.png
│   ├── index.html
│   ├── style.css
│   └── app.js
├── backend/
│   ├── .mvn/wrapper/
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/sprintpulse/
│       │   ├── controller/
│       │   ├── dto/
│       │   ├── entity/
│       │   ├── exception/
│       │   ├── repository/
│       │   ├── security/
│       │   └── service/
│       ├── main/resources/application.yml
│       └── test/java/com/sprintpulse/
│           ├── security/JwtServiceTest.java
│           └── service/
│               ├── AuthServiceTest.java
│               └── IssueServiceTest.java
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## Local Setup Instructions (Windows PowerShell)

### Prerequisites
- **JDK 17+** (verified locally with JDK 26; Maven Wrapper compiles targeting Java 17)
- **PostgreSQL 16 or 17** running locally on port `5432` with a database named `sprintpulse`
- **Python 3** or **VS Code Live Server** to serve `frontend/` over `http://localhost:5500` (required to match backend CORS allowlist)

### 1. Start the Backend
```powershell
cd d:\sprintpluse\backend

# Generate a cryptographically random 256-bit Base64 JWT secret
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)

# Set PostgreSQL credentials (prompts securely for password)
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://localhost:5432/sprintpulse"
$env:SPRING_DATASOURCE_USERNAME = "postgres"
$env:SPRING_DATASOURCE_PASSWORD = Read-Host "Enter your PostgreSQL password"

# Launch Spring Boot via the bundled Maven Wrapper
.\mvnw.cmd spring-boot:run
```
Hibernate automatically creates/updates the `users` and `issues` tables on startup (`ddl-auto: update`).

### 2. Serve the Frontend
Open a second terminal:
```powershell
cd d:\sprintpluse\frontend
python -m http.server 5500
```
Then open **`http://localhost:5500`** in your browser *(or right-click `frontend/index.html` → **Open with Live Server** in VS Code)*.

### Promoting an Account to `ADMIN`
Because registration always assigns `Role.USER`, promote an existing account directly in PostgreSQL (`psql` or pgAdmin Query Tool):
```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';
```
Sign out and sign back in on the frontend so the new `ADMIN` role appears in the header and Members panel.

---

## Docker Compose Configuration

Multi-stage container build and Compose files are included and ready to run once Docker Desktop is available:

- `backend/Dockerfile`: multi-stage build (`eclipse-temurin:17-jdk-alpine` → `eclipse-temurin:17-jre-alpine`), runs as non-root user `spring`, exposes port `8080`.
- `docker-compose.yml`: orchestrates `db` (`postgres:16-alpine` with `sprintpulse_pgdata` volume + `pg_isready` healthcheck) and `backend` (waits for `condition: service_healthy`).

```powershell
# 1. Create a local .env from the placeholder template (never commit .env)
Copy-Item .env.example .env

# 2. Replace CHANGE_ME values and paste a generated Base64 JWT_SECRET into .env
# 3. Build and launch PostgreSQL + Spring Boot
docker compose up --build

# Check container status and backend logs
docker compose ps
docker compose logs backend

# Stop containers (data persists in the sprintpulse_pgdata volume)
docker compose down
```

---

## Running Unit Tests

All backend tests are pure JUnit 5 + Mockito unit tests and require **no live database**:

```powershell
cd d:\sprintpluse\backend
.\mvnw.cmd test
```

| Test Suite | Coverage |
|---|---|
| `IssueServiceTest` (8 tests) | Forced `OPEN` status, missing assignee `404`, get-by-id mapping/404, filtered repository delegation, RBAC delete (`creator` / `ADMIN` / `403` other user) |
| `AuthServiceTest` (3 tests) | Forced `Role.USER` + BCrypt hashing, duplicate email `409`, `AuthenticationManager` login + JWT issuance |
| `JwtServiceTest` (3 tests) | Token generation/subject extraction, tampered token rejection, expired token rejection |

Verified result: **`Tests run: 14, Failures: 0, Errors: 0, Skipped: 0`**.

---

## v2.0 Roadmap

- **Organization → Team → Issue hierarchy:** Multi-tenant `companies` table with invite codes and team-level isolation.
- **Open vs. Private workspace toggle:** Allow admins to choose between transparent team-wide visibility (Jira/Linear style) and isolated member/team views.
- **In-app Admin approval queue:** `PENDING` → `APPROVED` onboarding flow for new workspace members without requiring external SMTP.
