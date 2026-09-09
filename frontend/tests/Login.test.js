/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Login from "../src/views/Login.vue";
import AuthServices from "../src/services/authServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    registerUser: vi.fn(),
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

async function mountLogin() {
  return mountWithPlugins(Login, {
    router: await createTestRouter("/login"),
  });
}

async function submitForm(wrapper) {
  await wrapper.find("form").trigger("submit.prevent");
  await flushPromises();
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with invalid password", async () => {
      AuthServices.loginUser.mockRejectedValue({
        response: {
          status: 401,
          data: { message: "Invalid username or password." },
        },
      });

      const { wrapper } = await mountLogin();
      const textFields = wrapper.findAll("input");
      await textFields[0].setValue("jdoe");
      await textFields[1].setValue("wrong-password");
      await submitForm(wrapper);

      expect(AuthServices.loginUser).toHaveBeenCalled();
      expect(wrapper.text()).toContain("Invalid username or password.");
      expect(wrapper.vm.$router.currentRoute.value.name).toBe("login");
    });

    it("User signs in with missing username", async () => {
      const { wrapper } = await mountLogin();
      const textFields = wrapper.findAll("input");
      await textFields[0].setValue("");
      await textFields[1].setValue("password1");
      await submitForm(wrapper);

      expect(wrapper.text()).toContain("Username is required.");
      expect(AuthServices.loginUser).not.toHaveBeenCalled();
    });

    it("User signs in with missing password", async () => {
      const { wrapper } = await mountLogin();
      const textFields = wrapper.findAll("input");
      await textFields[0].setValue("jdoe");
      await textFields[1].setValue("");
      await submitForm(wrapper);

      expect(wrapper.text()).toContain("Password is required.");
      expect(AuthServices.loginUser).not.toHaveBeenCalled();
    });
  });
});
