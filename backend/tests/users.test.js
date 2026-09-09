/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import {
  syncTestDatabase,
  registerUser,
  authHeader,
} from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

describe("Feature 4 — User Profile Management", () => {
  describe("US-4.2 — Edit profile", () => {
    it("User saves profile changes", async () => {
      const { res: auth } = await registerUser(app);

      const res = await request(app)
        .put(`/todo/users/${auth.body.userId}`)
        .set(authHeader(auth.body.token))
        .send({
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "jsmith",
        });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: auth.body.userId,
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
        role: "worker",
      });
      expect(res.body).not.toHaveProperty("password");
    });

    it("User fetches their own profile", async () => {
      const { res: auth } = await registerUser(app);

      const res = await request(app)
        .get(`/todo/users/${auth.body.userId}`)
        .set(authHeader(auth.body.token));

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: auth.body.userId,
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
      });
      expect(res.body).not.toHaveProperty("password");
    });

    it("User attempts to fetch another user's profile", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });

      const res = await request(app)
        .get(`/todo/users/${userB.body.userId}`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `User with id=${userB.body.userId} not found.`,
      });
    });

    it("User attempts to update another user's profile", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
        fName: "Bob",
        lName: "Builder",
      });

      const res = await request(app)
        .put(`/todo/users/${userB.body.userId}`)
        .set(authHeader(userA.body.token))
        .send({
          fName: "Hijacked",
          lName: "Name",
          email: "hijack@example.com",
          username: "hijacked",
        });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `User with id=${userB.body.userId} not found.`,
      });

      const stored = await db.user.findByPk(userB.body.userId);
      expect(stored.fName).toBe("Bob");
      expect(stored.username).toBe("userb");
    });

    it("Unauthenticated profile API request", async () => {
      const res = await request(app).get("/todo/users/1");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });

    it("Profile update rejects a password that is too short", async () => {
      const { res: auth } = await registerUser(app);

      const res = await request(app)
        .put(`/todo/users/${auth.body.userId}`)
        .set(authHeader(auth.body.token))
        .send({
          fName: "Jane",
          lName: "Doe",
          email: "jdoe@example.com",
          username: "jdoe",
          password: "short",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Password must be at least 8 characters.",
      });
    });

    it("Profile update rejects missing required fields", async () => {
      const { res: auth } = await registerUser(app);

      const res = await request(app)
        .put(`/todo/users/${auth.body.userId}`)
        .set(authHeader(auth.body.token))
        .send({
          lName: "Doe",
          email: "jdoe@example.com",
          username: "jdoe",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "First name is required." });

      const stored = await db.user.findByPk(auth.body.userId);
      expect(stored.fName).toBe("Jane");
    });

    it("Profile update rejects a duplicate username", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });

      const res = await request(app)
        .put(`/todo/users/${userA.body.userId}`)
        .set(authHeader(userA.body.token))
        .send({
          fName: "Jane",
          lName: "Doe",
          email: "usera@example.com",
          username: "userb",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is already taken." });
    });

    it("Profile update rejects a duplicate email", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      await registerUser(app, {
        username: "userb",
        email: "b@example.com",
      });

      const res = await request(app)
        .put(`/todo/users/${userA.body.userId}`)
        .set(authHeader(userA.body.token))
        .send({
          fName: "Jane",
          lName: "Doe",
          email: "b@example.com",
          username: "usera",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is already registered." });
    });

    it("Unauthenticated profile update API request", async () => {
      const res = await request(app).put("/todo/users/1").send({
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
      });

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });
});
