/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import {
  syncTestDatabase,
  registerUser,
  createListDirect,
  createTodoDirect,
  authHeader,
} from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

describe("Feature 3 — Todo List Item Management", () => {
  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(auth.body.token))
        .send({ title: "Buy milk" });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        title: "Buy milk",
        completed: false,
        userId: auth.body.userId,
        listId: list.id,
      });
      expect(res.body.id).toEqual(expect.any(Number));
    });

    it("User adds a todo with an empty title", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(auth.body.token))
        .send({ title: "   " });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Todo title is required." });
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });

      const listA = await createListDirect(userA.body.userId, "Work");
      const listB = await createListDirect(userB.body.userId, "Work");
      await createTodoDirect({
        userId: userA.body.userId,
        listId: listA.id,
        title: "My task",
      });
      await createTodoDirect({
        userId: userB.body.userId,
        listId: listB.id,
        title: "Their task",
      });

      const res = await request(app)
        .get(`/todo/lists/${listA.id}/todos`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(200);
      expect(res.body.map((t) => t.title)).toEqual(["My task"]);
      expect(res.body.some((t) => t.title === "Their task")).toBe(false);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");
      const todo = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy milk",
        completed: false,
      });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(auth.body.token))
        .send({ completed: true });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(true);
    });

    it("User marks a completed todo as incomplete", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");
      const todo = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy milk",
        completed: true,
      });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(auth.body.token))
        .send({ completed: false });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(false);
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");
      const todo = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy milk",
      });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(auth.body.token))
        .send({ title: "Buy oat milk" });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");
      const todo = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy milk",
      });

      const res = await request(app)
        .delete(`/todo/todos/${todo.id}`)
        .set(authHeader(auth.body.token));

      expect([200, 204]).toContain(res.status);
      expect(await db.todo.findByPk(todo.id)).toBeNull();
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createListDirect(userB.body.userId, "Secret");
      await createTodoDirect({
        userId: userB.body.userId,
        listId: listB.id,
        title: "Hidden task",
      });

      const res = await request(app)
        .get(`/todo/lists/${listB.id}/todos`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.id} not found.`,
      });
    });

    it("User attempts to add a todo to another user's list", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createListDirect(userB.body.userId, "Secret");

      const res = await request(app)
        .post(`/todo/lists/${listB.id}/todos`)
        .set(authHeader(userA.body.token))
        .send({ title: "Intruder task" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.id} not found.`,
      });
      expect(await db.todo.count({ where: { listId: listB.id } })).toBe(0);
    });

    it("User attempts to rename another user's todo", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createListDirect(userB.body.userId, "Secret");
      const todoB = await createTodoDirect({
        userId: userB.body.userId,
        listId: listB.id,
        title: "Secret task",
      });

      const res = await request(app)
        .put(`/todo/todos/${todoB.id}`)
        .set(authHeader(userA.body.token))
        .send({ title: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `Todo with id=${todoB.id} not found.`,
      });
      const refreshed = await db.todo.findByPk(todoB.id);
      expect(refreshed.title).toBe("Secret task");
    });

    it("User attempts to delete another user's todo", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createListDirect(userB.body.userId, "Secret");
      const todoB = await createTodoDirect({
        userId: userB.body.userId,
        listId: listB.id,
        title: "Secret task",
      });

      const res = await request(app)
        .delete(`/todo/todos/${todoB.id}`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `Todo with id=${todoB.id} not found.`,
      });
      expect(await db.todo.findByPk(todoB.id)).not.toBeNull();
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      const list = await createListDirect(userA.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(userA.body.token))
        .send({ title: "Buy milk", userId: userB.body.userId });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.body.userId);
      expect(res.body.userId).not.toBe(userB.body.userId);
    });

    it("Unauthenticated API request for todos", async () => {
      const res = await request(app).get("/todo/lists/1/todos");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");
      const milk = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy milk",
      });
      const eggs = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy eggs",
      });

      const res = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set(authHeader(auth.body.token));

      expect([200, 204]).toContain(res.status);
      expect(await db.todo.findByPk(milk.id)).toBeNull();
      expect(await db.todo.findByPk(eggs.id)).toBeNull();
    });
  });
});

describe("Feature 5 — Todo Due Date", () => {
  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(auth.body.token))
        .send({ title: "Buy milk", dueDate: "2026-07-15" });

      expect(res.status).toBe(201);
      expect(res.body.dueDate).toBe("2026-07-15");
    });

    it("User adds a todo without a due date", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(auth.body.token))
        .send({ title: "Buy milk" });

      expect(res.status).toBe(201);
      expect(res.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on create", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(auth.body.token))
        .send({ title: "Task", dueDate: "not-a-date" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Due date must be a valid date in YYYY-MM-DD format.",
      });
      expect(await db.todo.count()).toBe(0);
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");
      const todo = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy milk",
        dueDate: null,
      });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(auth.body.token))
        .send({ dueDate: "2026-07-20" });

      expect(res.status).toBe(200);
      expect(res.body.dueDate).toBe("2026-07-20");
    });

    it("User clears a due date when editing a todo", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");
      const todo = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy milk",
        dueDate: "2026-07-20",
      });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(auth.body.token))
        .send({ dueDate: null });

      expect(res.status).toBe(200);
      expect(res.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on update", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");
      const todo = await createTodoDirect({
        userId: auth.body.userId,
        listId: list.id,
        title: "Buy milk",
        dueDate: "2026-07-15",
      });

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(auth.body.token))
        .send({ dueDate: "2026-99-99" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Due date must be a valid date in YYYY-MM-DD format.",
      });
      const refreshed = await db.todo.findByPk(todo.id);
      expect(refreshed.dueDate).toBe("2026-07-15");
    });

    it("User cannot set due date on another user's todo", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createListDirect(userB.body.userId, "Secret");
      const todoB = await createTodoDirect({
        userId: userB.body.userId,
        listId: listB.id,
        title: "Secret task",
        dueDate: null,
      });

      const res = await request(app)
        .put(`/todo/todos/${todoB.id}`)
        .set(authHeader(userA.body.token))
        .send({ dueDate: "2026-07-15" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `Todo with id=${todoB.id} not found.`,
      });
      const refreshed = await db.todo.findByPk(todoB.id);
      expect(refreshed.dueDate).toBeNull();
    });
  });
});
