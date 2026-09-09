/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import {
  syncTestDatabase,
  registerUser,
  createListDirect,
  authHeader,
} from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

describe("Feature 2 — Todo List Management", () => {
  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const { res: auth } = await registerUser(app);

      const res = await request(app)
        .post("/todo/lists")
        .set(authHeader(auth.body.token))
        .send({ name: "Groceries" });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        name: "Groceries",
        userId: auth.body.userId,
      });
      expect(res.body.id).toEqual(expect.any(Number));
    });

    it("User creates a list with an empty name", async () => {
      const { res: auth } = await registerUser(app);

      const res = await request(app)
        .post("/todo/lists")
        .set(authHeader(auth.body.token))
        .send({ name: "   " });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "List name is required." });
    });

    it("User creates a list with a name that is too long", async () => {
      const { res: auth } = await registerUser(app);
      const name = "a".repeat(101);

      const res = await request(app)
        .post("/todo/lists")
        .set(authHeader(auth.body.token))
        .send({ name });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "List name must be 100 characters or fewer.",
      });
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const { res: auth } = await registerUser(app);
      await createListDirect(auth.body.userId, "Work");
      await createListDirect(auth.body.userId, "Personal");

      const res = await request(app)
        .get("/todo/lists")
        .set(authHeader(auth.body.token));

      expect(res.status).toBe(200);
      expect(res.body.map((l) => l.name)).toEqual(["Personal", "Work"]);
    });

    it("User cannot see another user's lists", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
        fName: "Bob",
        lName: "Smith",
      });

      await createListDirect(userB.body.userId, "Secret Project");
      await createListDirect(userA.body.userId, "Mine");

      const res = await request(app)
        .get("/todo/lists")
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(200);
      expect(res.body.map((l) => l.name)).toEqual(["Mine"]);
      expect(res.body.some((l) => l.name === "Secret Project")).toBe(false);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");

      const res = await request(app)
        .put(`/todo/lists/${list.id}`)
        .set(authHeader(auth.body.token))
        .send({ name: "Shopping" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: list.id,
        name: "Shopping",
        userId: auth.body.userId,
      });
    });

    it("User deletes a list", async () => {
      const { res: auth } = await registerUser(app);
      const list = await createListDirect(auth.body.userId, "Groceries");

      const res = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set(authHeader(auth.body.token));

      expect([200, 204]).toContain(res.status);
      expect(await db.list.findByPk(list.id)).toBeNull();
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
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
        .put(`/todo/lists/${listB.id}`)
        .set(authHeader(userA.body.token))
        .send({ name: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.id} not found.`,
      });

      const refreshed = await db.list.findByPk(listB.id);
      expect(refreshed.name).toBe("Secret");
    });

    it("User attempts to delete another user's list", async () => {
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
        .delete(`/todo/lists/${listB.id}`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.id} not found.`,
      });
      expect(await db.list.findByPk(listB.id)).not.toBeNull();
    });

    it("Client cannot assign a list to another user on create", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });

      const res = await request(app)
        .post("/todo/lists")
        .set(authHeader(userA.body.token))
        .send({ name: "Groceries", userId: userB.body.userId });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.body.userId);
      expect(res.body.userId).not.toBe(userB.body.userId);
    });

    it("Unauthenticated API request to lists", async () => {
      const res = await request(app).get("/todo/lists");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });
});
