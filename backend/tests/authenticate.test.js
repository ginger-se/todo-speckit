/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase, registerUser, createUserDirect } from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

describe("Feature 1 — User Authentication & Session Management", () => {
  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const { res } = await registerUser(app);
      const token = res.body.token;

      const listsRes = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${token}`);

      expect(listsRes.status).toBe(200);
      expect(Array.isArray(listsRes.body)).toBe(true);
    });

    it("Protected API request succeeds with a valid session", async () => {
      const { res: userA } = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      await createUserDirect({
        username: "userb",
        email: "userb@example.com",
      });

      const listsRes = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(listsRes.status).toBe(200);
      expect(listsRes.body).toEqual([]);
      // Feature 1 stub returns only the authenticated user's lists (none yet).
      expect(listsRes.body.every((list) => list.userId === userA.body.userId)).toBe(
        true
      );
    });

    it("Expired or invalid session token", async () => {
      const { res } = await registerUser(app);
      const token = res.body.token;

      await db.session.update(
        { expirationDate: new Date(Date.now() - 60_000) },
        { where: { token } }
      );

      const listsRes = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${token}`);

      expect(listsRes.status).toBe(401);
      expect(listsRes.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const listsRes = await request(app).get("/todo/lists");

      expect(listsRes.status).toBe(401);
      expect(listsRes.body.message).toMatch(/Unauthorized/i);
    });
  });
});
