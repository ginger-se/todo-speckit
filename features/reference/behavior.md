# Behavior & Rules Reference

**Living snapshot** of product rules currently in force (Feature 1).

These files answer: *"What rules does the app enforce right now?"*  
They do **not** authorize new scope — implement only from `features/feature-*.md`.

| File | Role |
|------|------|
| [api.md](./api.md) | Routes / payloads |
| [data-model.md](./data-model.md) | Tables / columns |
| **This file** | Ownership, sort, validation, UI rules |

## Authentication & session

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Login uses **username + password** (not email-only) | `POST /todo/login`; username normalized `trim().toLowerCase()` | Feature 1 FR-001 |
| Passwords hashed with bcrypt (`SALT_ROUNDS = 10`); hashes never returned | `auth.controller` + User `defaultScope` excludes `password` | Feature 1 FR-003 |
| JWT + Session table; client sends `Authorization: Bearer <token>` | `authenticate` middleware + Session model | Feature 1 FR-004 |
| Session lifetime 24 hours | JWT `expiresIn: 86400` + matching `expirationDate` | Feature 1 FR-005 |
| Login reuses a non-expired session for the same email | `issueOrReuseSession` | Feature 1 FR-006 |
| Default role for new users is `worker` | `User.create` / model default | Feature 1 FR-007 |
| Authenticated requests resolve to `req.user.id` | `authenticate` sets `{ id, role, organizationId }` | Feature 1 FR-008 |
| Client stores session under localStorage key `user` | `Utils.setStore("user", …)` after login/register | Feature 1 US-1.3 |
| Logout clears server session then local `user` | `POST /todo/logout` + `Utils.removeItem("user")` | Feature 1 US-1.4 |
| Unauthenticated UI → redirect to login; guest on login/register while signed in → home | `router.beforeEach` | Feature 1 US-1.5 / US-1.3 |
| Axios attaches Bearer token; on `401` clears `user` and routes to login | `services.js` interceptors | Feature 1 US-1.3 |

## Validation

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Registration email uses shared `emailRules` (required + format) | `frontend/src/config/validation.js` on Register view | Feature 1 FR-009 |
| Password minimum 8 characters | Client rules + server `400` | Feature 1 Gherkin / ADR-0002 |
| Duplicate username → `400` `"Username is already taken."` | Register controller | Feature 1 edge cases |
| Duplicate email → `400` `"Email is already registered."` | Register controller | Feature 1 edge cases |
| Invalid credentials → `401` `"Invalid username or password."` (same message either field) | Login controller | Feature 1 edge cases |

## UI (Feature 1)

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| No `MenuBar` — full-screen login, register, and home placeholder | `App.vue` shell + views | Feature 1 Screen Requirements |
| Home shows welcome with first name and **Sign out** | `Home.vue` | Feature 1 Screen Requirements |
