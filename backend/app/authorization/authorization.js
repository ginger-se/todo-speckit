import db from "../models/index.js";
import logger from "../config/logger.js";

const Session = db.session;
const User = db.user;
const List = db.list;
const Todo = db.todo;

/**
 * Require a valid Bearer token backed by a non-expired Session row.
 * Sets req.user = { id, role, organizationId }.
 */
export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).send({
        message: "Unauthorized! No token provided.",
      });
    }

    const session = await Session.findOne({
      where: { token },
      include: [{ model: User, as: "user" }],
    });

    if (!session) {
      return res.status(401).send({
        message: "Unauthorized! Invalid token.",
      });
    }

    if (new Date(session.expirationDate).getTime() < Date.now()) {
      return res.status(401).send({
        message: "Unauthorized! Token has expired.",
      });
    }

    if (!session.user) {
      return res.status(401).send({
        message: "Unauthorized! User not found for session.",
      });
    }

    req.user = {
      id: session.user.id,
      role: session.user.role,
      organizationId: null,
    };

    return next();
  } catch (err) {
    logger.error(`authenticate failed: ${err.message}`);
    return res.status(401).send({
      message: "Unauthorized! Authentication failed.",
    });
  }
}

/**
 * Return the list if it belongs to req.user; otherwise null (treat as not found).
 */
export async function getAccessibleListOrNull(req, listId) {
  const id = parseInt(listId, 10);
  if (Number.isNaN(id)) {
    return null;
  }

  return List.findOne({
    where: { id, userId: req.user.id },
  });
}

/**
 * Return the todo if it belongs to req.user; otherwise null (treat as not found).
 */
export async function getAccessibleTodoOrNull(req, todoId) {
  const id = parseInt(todoId, 10);
  if (Number.isNaN(id)) {
    return null;
  }

  return Todo.findOne({
    where: { id, userId: req.user.id },
  });
}

/**
 * Return the user if :id matches req.user.id; otherwise null (self-access only).
 */
export async function getAccessibleUserOrNull(req, userId) {
  const id = parseInt(userId, 10);
  if (Number.isNaN(id) || id !== req.user.id) {
    return null;
  }

  return User.findByPk(id);
}

export function requireAdmin(req, res, next) {
  if (req.user?.role === "admin" || req.user?.role === "superadmin") {
    return next();
  }
  return res.status(403).send({ message: "Require Admin Role!" });
}

export function requireSuperAdmin(req, res, next) {
  if (req.user?.role === "superadmin") {
    return next();
  }
  return res.status(403).send({ message: "Require Super Admin Role!" });
}
