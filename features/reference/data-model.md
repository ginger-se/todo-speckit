# Data Model Reference

**Status:** current after Feature 5 (Todo Due Date)

Update this file when a feature that defines schema merges to `dev`.

## Tables

### `users`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` | STRING | Required; editable via profile `PUT` |
| `lName` | STRING | Required; editable via profile `PUT` |
| `email` | STRING | Required, unique; editable via profile `PUT` |
| `username` | STRING(100) | Required, unique; stored lowercase; editable via profile `PUT` |
| `password` | STRING(255) | Required; bcrypt hash; optional on profile update; excluded from default scope / API responses |
| `role` | STRING(20) | Default `worker`; read-only in profile API |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

### `sessions`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `token` | STRING | Required; JWT stored server-side |
| `email` | STRING | Required |
| `expirationDate` | DATE | Required; 24h from issue |
| `userId` | INTEGER FK | Required; references `users.id` |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

### `lists`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(100) | Required; trimmed; max 100 chars |
| `userId` | INTEGER FK | Required; references `users.id`; set from `req.user.id` on create |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

### `todos`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `listId` | INTEGER FK | Required; references `lists.id`; removed when list is deleted |
| `title` | STRING(255) | Required; trimmed; max 255 chars |
| `completed` | BOOLEAN | Default `false` |
| `dueDate` | DATEONLY | Nullable; optional calendar date (`YYYY-MM-DD`) |
| `userId` | INTEGER FK | Required; references `users.id`; set from `req.user.id` on create |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

## Associations

* `User` hasMany `Session` (`as: "sessions"`, `foreignKey: "userId"`)
* `Session` belongsTo `User` (`as: "user"`, `foreignKey: "userId"`)
* `User` hasMany `List` (`as: "lists"`, `foreignKey: "userId"`)
* `List` belongsTo `User` (`as: "user"`, `foreignKey: "userId"`)
* `List` hasMany `Todo` (`as: "todos"`, `foreignKey: "listId"`, `onDelete: CASCADE`)
* `Todo` belongsTo `List` (`as: "list"`, `foreignKey: "listId"`)
* `User` hasMany `Todo` (`as: "todos"`, `foreignKey: "userId"`)
* `Todo` belongsTo `User` (`as: "user"`, `foreignKey: "userId"`)
