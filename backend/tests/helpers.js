import request from "supertest";
import bcrypt from "bcryptjs";
import db from "../app/models/index.js";

/** Sync schema for tests (disable FKs so force drop works on MySQL). */
export const syncTestDatabase = async () => {
  await db.sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
  await db.sequelize.sync({ force: true });
  await db.sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
};

export const registerUser = async (app, overrides = {}) => {
  const payload = {
    fName: "Jane",
    lName: "Doe",
    email: "jdoe@example.com",
    username: "jdoe",
    password: "password1",
    ...overrides,
  };

  const res = await request(app).post("/todo/register").send(payload);
  return { res, payload };
};

export const createUserDirect = async (overrides = {}) => {
  const password = overrides.password || "password1";
  const hashed = await bcrypt.hash(password, 10);

  const user = await db.user.create({
    fName: overrides.fName || "Jane",
    lName: overrides.lName || "Doe",
    email: overrides.email || "jdoe@example.com",
    username: (overrides.username || "jdoe").trim().toLowerCase(),
    password: hashed,
    role: overrides.role || "worker",
  });

  return { user, password };
};

export const createListDirect = async (userId, name) => {
  return db.list.create({ userId, name });
};

export const createTodoDirect = async (overrides = {}) => {
  return db.todo.create({
    title: overrides.title || "Buy milk",
    listId: overrides.listId,
    userId: overrides.userId,
    completed: overrides.completed ?? false,
    dueDate: overrides.dueDate ?? null,
  });
};

export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });
