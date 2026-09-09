# API Reference

**Status:** current after Feature 1 (User Authentication & Session Management)

API mount path: `/todo/` (see `backend/server.js`).

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Health check `{ status: "ok" }` |
| `POST` | `/todo/register` | No | Create account; returns session payload (`201`) |
| `POST` | `/todo/login` | No | Authenticate; returns session payload (`200`) |
| `POST` | `/todo/logout` | Bearer | Invalidate current session token |
| `GET` | `/todo/lists` | Bearer | Feature 1 stub — returns `[]` for the authenticated user (full CRUD in Feature 2) |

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

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.
- Missing/invalid/expired token → `401` with an `Unauthorized! …` message.
