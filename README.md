# SprintPulse — Full-Stack Sprint & Issue Tracker

> **Track. Solve. Move.**

A lightweight, dark-mode Kanban **Sprint & Issue Tracker** (inspired by Linear/Jira) built with a strictly separated architecture: Vanilla HTML5/CSS3/ES6+ frontend, Spring Boot 3 REST API with stateless JWT authentication & RBAC, and PostgreSQL.

---

## System Architecture

![System Architecture](docs/system-architecture.jpg)

```text
[ Browser (SPA: index.html + style.css + app.js) ]
         │  HTTPS / JSON + Authorization: Bearer <JWT>
         ▼
[ Spring Boot 3 REST API (Java 17+) ]
  ├── config/      (SecurityConfig, JwtAuthFilter, CorsConfig)
  ├── exception/   (GlobalExceptionHandler — consistent JSON errors)
  ├── controller/  (AuthController, IssueController)
  ├── dto/         (Validated Request/Response records & classes)
  ├── service/     (AuthService, IssueService + RBAC rules)
  ├── repository/  (Spring Data JPA Repositories)
  └── entity/      (User, Issue, Role, Status, Priority)
         │  JDBC / Hibernate JPA
         ▼
[ PostgreSQL Database ]
  ├── users   (id, name, email, password_hash, role, created_at)
  └── issues  (id, title, description, status, priority, created_by FK, assignee_id FK, created_at)
```

## Architecture Overview
- **Frontend (`frontend/`):** Single-page app (`index.html`, `style.css`, `app.js`) with zero inline CSS/JS, a 60-30-10 dark-mode design system, 3-column CSS Grid Kanban board, and `fetch()` (`async/await`) API integration.
- **Backend (`backend/`):** Spring Boot 3 layered architecture (`config`, `controller`, `dto`, `entity`, `exception`, `repository`, `service`) with BCrypt password hashing, stateless JWT auth, Jakarta Validation, and centralized error handling.
- **Database:** PostgreSQL (`users` and `issues` tables with foreign keys for `assignee_id` and `created_by`).
- **Testing & DevOps:** JUnit 5 + Mockito unit tests and a backend `Dockerfile`.

## Core Features
- Stateless **Register / Login** with JWT stored in `localStorage`
- Live board counters (**Total**, **Open**, **In Progress**, **Resolved**)
- In-place filtering by **Status** and **Priority** (`LOW`, `MEDIUM`, `HIGH`)
- Create issues via native HTML5 `<dialog>` modal
- Move issues across `OPEN` → `IN_PROGRESS` → `RESOLVED`
- **RBAC Delete Protection:** Only `ADMIN` or the issue creator can delete a ticket

## API Endpoints
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register user, return JWT + user info |
| `POST` | `/api/auth/login` | Public | Authenticate user, return JWT |
| `GET` | `/api/issues` | JWT | List issues (optional `?status=&priority=` filters) |
| `POST` | `/api/issues` | JWT | Create a new issue (validated DTO) |
| `PATCH` | `/api/issues/{id}/status` | JWT | Update issue status |
| `DELETE` | `/api/issues/{id}` | JWT + RBAC | Delete issue (`ADMIN` or creator only) |

## Project Structure
```text
pulsetrack-fullstack/
├── docs/
│   └── system-architecture.jpg
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js
└── backend/
    ├── src/main/java/com/pulsetrack/
    │   ├── config/
    │   ├── controller/
    │   ├── dto/
    │   ├── entity/
    │   ├── exception/
    │   ├── repository/
    │   └── service/
    ├── src/test/java/com/pulsetrack/
    ├── Dockerfile
    └── pom.xml
```
