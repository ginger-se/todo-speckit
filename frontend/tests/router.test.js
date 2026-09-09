/**
 * Feature 1 — User Authentication & Session Management
 * Feature 2 — Todo List Management (dashboard guard)
 * Spec: features/feature-1-user-auth.md, features/feature-2-todo-list-management.md
 */
import { describe, it, expect, beforeEach } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import Utils from "../src/config/utils.js";

async function createGuardedRouter(initialPath = "/") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/",
        name: "home",
        component: { template: "<div>Home</div>" },
        meta: { requiresAuth: true },
      },
      {
        path: "/login",
        name: "login",
        component: { template: "<div>Login</div>" },
        meta: { guestOnly: true },
      },
      {
        path: "/register",
        name: "register",
        component: { template: "<div>Register</div>" },
        meta: { guestOnly: true },
      },
    ],
  });

  router.beforeEach((to) => {
    const user = Utils.getStore("user");

    if (to.meta.requiresAuth && !user?.token) {
      return { name: "login" };
    }

    if (to.meta.guestOnly && user?.token) {
      return { name: "home" };
    }

    return true;
  });

  await router.push(initialPath);
  await router.isReady();
  return router;
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("Signed-in user visits login page", async () => {
      Utils.setStore("user", {
        userId: 1,
        username: "jdoe",
        token: "valid-token",
        role: "worker",
      });

      const router = await createGuardedRouter("/login");
      expect(router.currentRoute.value.name).toBe("home");
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const router = await createGuardedRouter("/");
      expect(router.currentRoute.value.name).toBe("login");
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("Unauthenticated user accesses the dashboard", async () => {
      const router = await createGuardedRouter("/");
      expect(router.currentRoute.value.name).toBe("login");
    });
  });
});
