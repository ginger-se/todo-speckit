# API Reference

**Status:** current after Feature 5 (Todo Due Date)

API mount path: `/todo/` (see `backend/server.js`).

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Health check `{ status: "ok" }` |
| `POST` | `/todo/register` | No | Create account; returns session payload (`201`) |
| `POST` | `/todo/login` | No | Authenticate; returns session payload (`200`) |
| `POST` | `/todo/logout` | Bearer | Invalidate current session token |
| `GET` | `/todo/lists` | Bearer | Lists owned by the authenticated user (alphabetical by name) |
| `POST` | `/todo/lists` | Bearer | Create a list for the authenticated user (`201`) |
| `PUT` | `/todo/lists/:listId` | Bearer | Rename an owned list (`200`); other user's id → `404` |
| `DELETE` | `/todo/lists/:listId` | Bearer | Delete an owned list and its todos (`200`); other user's id → `404` |
| `GET` | `/todo/lists/:listId/todos` | Bearer | Todos in an owned list (incomplete first, then `createdAt` ASC); includes `dueDate` |
| `POST` | `/todo/lists/:listId/todos` | Bearer | Add a todo to an owned list (`201`); optional `dueDate` |
| `PUT` | `/todo/todos/:id` | Bearer | Update title, `completed`, and/or `dueDate` (`null` clears) |
| `DELETE` | `/todo/todos/:id` | Bearer | Delete an owned todo |
| `GET` | `/todo/users/:id` | Bearer | Fetch own profile only (`:id` must equal `req.user.id`) |
| `PUT` | `/todo/users/:id` | Bearer | Update own profile; optional password |

### Login / register success payload

```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

### List success payload (`200` / `201`)

```json
{
  "id": 1,
  "name": "Groceries",
  "userId": 42,
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:00:00.000Z"
}
```

**Create body:** `{ "name": "Groceries" }` — any `userId` in the body is ignored; ownership comes from the session.

### Todo success payload (`200` / `201`)

```json
{
  "id": 10,
  "listId": 1,
  "title": "Buy milk",
  "completed": false,
  "dueDate": "2026-07-15",
  "userId": 42,
  "createdAt": "2026-07-02T12:05:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

**Create body:** `{ "title": "Buy milk", "dueDate": "2026-07-15" }` — `dueDate` optional; omit or `null` for none. Invalid dates → `400`.
**Update body:** any of `title`, `completed`, `dueDate`; omit `dueDate` to leave unchanged; `dueDate: null` clears it.

### Profile success payload (`200`)

```json
{
  "id": 42,
  "fName": "Jane",
  "lName": "Doe",
  "email": "jane@example.com",
  "username": "jdoe",
  "role": "worker",
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

**Update body:** `fName`, `lName`, `email`, `username` required; `password` optional (min 8 when provided). Never returns a password hash.

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.
- Missing/invalid/expired token → `401` with an `Unauthorized! …` message.
- Cross-user list, todo, or profile access → `404` (never `403`).
