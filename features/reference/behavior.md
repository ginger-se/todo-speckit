# Behavior & Rules Reference

**Living snapshot** of product rules currently in force (Features 1–5).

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
| Unauthenticated UI → redirect to login; guest on login/register while signed in → home | `router.beforeEach` | Feature 1 US-1.5 / Feature 2 US-2.5 |
| Axios attaches Bearer token; on `401` clears `user` and routes to login | `services.js` interceptors | Feature 1 US-1.3 |

## Lists (ownership & CRUD)

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| All list endpoints require `authenticate` | `list.routes.js` | Feature 2 FR-001 |
| List belongs to one user for life; `userId` set only from `req.user.id` on create | `list.controller` create | Feature 2 FR-002 / FR-004 |
| Reads/updates/deletes filter by `userId: req.user.id` via `getAccessibleListOrNull` | authorization helper + controller | Feature 2 FR-003 |
| Cross-user access → `404` `List with id=<id> not found.` | update/delete controllers | Feature 2 US-2.5 |
| Names trimmed; empty rejected; max 100 chars | controller validation | Feature 2 FR-005 |
| Lists ordered alphabetically by name | `findAll` `order: [["name","ASC"]]` | Feature 2 FR-006 |
| Deleting a list removes its todos | `list.controller` delete + association cascade | Feature 3 FR-008 / US-3.6 |

## Todos (ownership & CRUD)

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| All todo endpoints require `authenticate` | todo routes | Feature 3 FR-001 |
| Todo belongs to one list and one user; create sets both from server context | `todo.controller` create | Feature 3 FR-002 / FR-005 |
| Parent list must be owned before create/list; else `404` | `getAccessibleListOrNull` | Feature 3 FR-004 |
| Reads/updates/deletes scope by `userId` via `getAccessibleTodoOrNull` | authorization helper | Feature 3 FR-003 |
| New todos default `completed: false` | create controller | Feature 3 FR-007 |
| Titles trimmed; empty rejected; max 255 chars | controller validation | Feature 3 FR-006 |
| Order: incomplete first, then `createdAt` ASC | `findAllByList` | Feature 3 FR-009 |
| Cross-user todo access → `404` `Todo with id=<id> not found.` | update/delete | Feature 3 US-3.5 |
| Optional `dueDate` (`YYYY-MM-DD` or `null`); omit on PUT leaves unchanged | `todo.controller` | Feature 5 FR-002–FR-006 |
| Invalid due date → `400` `"Due date must be a valid date in YYYY-MM-DD format."` | create/update | Feature 5 FR-004 |
| Overdue styling (frontend only): incomplete + `dueDate` before local today | `isTodoOverdue` / Dashboard | Feature 5 FR-008 |

## Profile

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Profile endpoints require `authenticate` | `user.routes.js` | Feature 4 FR-001 |
| Self-access only via `getAccessibleUserOrNull` (`:id` must equal `req.user.id`) | authorization helper | Feature 4 FR-002 / FR-003 |
| Fields trimmed; username lowercased; empty required fields rejected | `user.controller` update | Feature 4 FR-004 / FR-006 |
| Password optional on update; min 8 + bcrypt when provided | `user.controller` update | Feature 4 FR-005 |
| Responses never include password hash | default scope + profile payload | Feature 4 FR-007 |
| After save, refresh `localStorage` `user` and dispatch `user-logged-in` | `MenuBar.vue` | Feature 4 FR-008 |

## Validation

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Registration email uses shared `emailRules` (required + format) | `frontend/src/config/validation.js` on Register view | Feature 1 FR-009 |
| Edit Profile uses shared `emailRules` | `MenuBar.vue` | Feature 4 FR-009 |
| Password minimum 8 characters | Client rules + server `400` | Feature 1 Gherkin / ADR-0002 / Feature 4 |
| Duplicate username → `400` `"Username is already taken."` | Register / profile update | Feature 1 / Feature 4 |
| Duplicate email → `400` `"Email is already registered."` | Register / profile update | Feature 1 / Feature 4 |
| Invalid credentials → `401` `"Invalid username or password."` (same message either field) | Login controller | Feature 1 edge cases |
| Empty list name → `"List name is required."` | Client + server | Feature 2 US-2.1 |
| List name > 100 chars → `"List name must be 100 characters or fewer."` | Server `400` | Feature 2 US-2.1 |
| Empty todo title → `"Todo title is required."` | Client + server | Feature 3 US-3.1 |

## UI

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| `MenuBar` hidden on login/register | `App.vue` | Feature 2 |
| Profile icon + dropdown (name, username, email, Edit Profile, Log out) | `MenuBar.vue` | Feature 4 US-4.1 / US-4.3 |
| No standalone **Sign out** on menu bar | `MenuBar.vue` | Feature 4 US-4.4 |
| Edit Profile dialog with optional password | `MenuBar.vue` | Feature 4 US-4.2 |
| Single-view dashboard (`Dashboard.vue`) — My Lists, dialogs for add/rename/delete | route `home` | Feature 2 FR-007 |
| Empty state: **"No lists yet. Create your first list."** | `Dashboard.vue` | Feature 2 US-2.2 |
| Row icon actions: Items / Edit list / Delete list (`aria-label`, `size="small"`) | `Dashboard.vue` | Feature 2 US-2.3 / Feature 3 FR-010 |
| List-items dialog with add/edit/delete nested dialogs; empty **"No todos in this list yet."** | `Dashboard.vue` | Feature 3 Screen Requirements |
| Optional due date on add/edit; formatted date on rows; overdue uses error color | `Dashboard.vue` | Feature 5 Screen Requirements |
| Completed todos struck-through / muted | `Dashboard.vue` | Feature 3 US-3.3 |
| **+ Add Item** only inside the items dialog | `Dashboard.vue` | Feature 3 US-3.1 |
