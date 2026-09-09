/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Register from "../src/views/Register.vue";
import AuthServices from "../src/services/authServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    registerUser: vi.fn(),
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

async function mountRegister() {
  return mountWithPlugins(Register, {
    router: await createTestRouter("/register"),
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

  describe("US-1.1 — Registration", () => {
    it("User submits registration with invalid email format", async () => {
      const { wrapper } = await mountRegister();
      const textFields = wrapper.findAll("input");

      await textFields[0].setValue("Jane");
      await textFields[1].setValue("Doe");
      await textFields[2].setValue("notanemail");
      await textFields[3].setValue("jdoe");
      await textFields[4].setValue("password1");
      await textFields[5].setValue("password1");

      await submitForm(wrapper);

      expect(wrapper.text()).toContain("Enter a valid email address.");
      expect(AuthServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with missing username", async () => {
      const { wrapper } = await mountRegister();
      const textFields = wrapper.findAll("input");

      await textFields[0].setValue("Jane");
      await textFields[1].setValue("Doe");
      await textFields[2].setValue("jdoe@example.com");
      await textFields[3].setValue("");
      await textFields[4].setValue("password1");
      await textFields[5].setValue("password1");

      await submitForm(wrapper);

      expect(wrapper.text()).toContain("Username is required.");
      expect(AuthServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with password too short", async () => {
      const { wrapper } = await mountRegister();
      const textFields = wrapper.findAll("input");

      await textFields[0].setValue("Jane");
      await textFields[1].setValue("Doe");
      await textFields[2].setValue("jdoe@example.com");
      await textFields[3].setValue("jdoe");
      await textFields[4].setValue("short");
      await textFields[5].setValue("short");

      await submitForm(wrapper);

      expect(wrapper.text()).toContain(
        "Password must be at least 8 characters."
      );
      expect(AuthServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with mismatched passwords", async () => {
      const { wrapper } = await mountRegister();
      const textFields = wrapper.findAll("input");

      await textFields[0].setValue("Jane");
      await textFields[1].setValue("Doe");
      await textFields[2].setValue("jdoe@example.com");
      await textFields[3].setValue("jdoe");
      await textFields[4].setValue("password1");
      await textFields[5].setValue("password2");

      await submitForm(wrapper);

      expect(wrapper.text()).toContain("Passwords do not match.");
      expect(AuthServices.registerUser).not.toHaveBeenCalled();
    });
  });
});
