/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import MenuBar from "../src/components/MenuBar.vue";
import AuthServices from "../src/services/authServices.js";
import UserServices from "../src/services/userServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
    registerUser: vi.fn(),
  },
}));

vi.mock("../src/services/userServices.js", () => ({
  default: {
    getUser: vi.fn(),
    updateUser: vi.fn(),
  },
}));

function seedUser(overrides = {}) {
  Utils.setStore("user", {
    userId: 1,
    username: "jdoe",
    fName: "Jane",
    lName: "Doe",
    email: "jdoe@example.com",
    token: "test-token",
    role: "worker",
    ...overrides,
  });
}

async function mountMenuBar() {
  return mountWithPlugins(MenuBar, {
    router: await createTestRouter("/"),
    attachTo: document.body,
    global: {
      stubs: {
        VAppBar: {
          name: "VAppBar",
          template: '<div class="v-app-bar-stub"><slot /></div>',
        },
        VAppBarTitle: {
          name: "VAppBarTitle",
          template: "<div><slot /></div>",
        },
        VMenu: {
          name: "VMenu",
          props: {
            modelValue: { type: Boolean, default: false },
          },
          emits: ["update:modelValue"],
          template: `
            <div class="v-menu-stub">
              <div class="v-menu-activator" @click="$emit('update:modelValue', true)">
                <slot name="activator" :props="{}" />
              </div>
              <div v-if="modelValue" class="v-menu-content"><slot /></div>
            </div>
          `,
        },
        VDialog: {
          name: "VDialog",
          props: {
            modelValue: { type: Boolean, default: false },
          },
          emits: ["update:modelValue"],
          template:
            '<div class="v-dialog-stub" v-if="modelValue"><slot /></div>',
        },
      },
    },
  });
}

async function openProfileMenu(wrapper) {
  await wrapper.find('[aria-label="Profile menu"]').trigger("click");
  await flushPromises();
}

async function openEditDialog(wrapper) {
  await openProfileMenu(wrapper);
  const editBtn = wrapper
    .findAll("button")
    .find((b) => b.text().trim() === "Edit Profile");
  expect(editBtn).toBeTruthy();
  await editBtn.trigger("click");
  await flushPromises();
}

async function setFieldByLabel(wrapper, label, value) {
  const fields = wrapper.findAllComponents({ name: "VTextField" });
  const field = fields.find((f) => f.props("label") === label);
  expect(field, `field ${label}`).toBeTruthy();
  await field.setValue(value);
  await flushPromises();
}

describe("Feature 4 — User Profile Management", () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = "";
    vi.clearAllMocks();
    seedUser();
  });

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      const { wrapper } = await mountMenuBar();
      await openProfileMenu(wrapper);

      expect(wrapper.text()).toContain("Jane Doe");
      expect(wrapper.text()).toContain("jdoe");
      expect(wrapper.text()).toContain("jdoe@example.com");
      expect(wrapper.text()).toContain("Edit Profile");
      expect(wrapper.text()).toContain("Log out");
      wrapper.unmount();
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditDialog(wrapper);

      expect(wrapper.text()).toContain("Edit Profile");
      const fields = wrapper.findAllComponents({ name: "VTextField" });
      expect(fields.find((f) => f.props("modelValue") === "Jane")).toBeTruthy();
      expect(fields.find((f) => f.props("modelValue") === "Doe")).toBeTruthy();
      expect(
        fields.find((f) => f.props("modelValue") === "jdoe@example.com")
      ).toBeTruthy();
      expect(fields.find((f) => f.props("modelValue") === "jdoe")).toBeTruthy();
      wrapper.unmount();
    });

    it("User cancels the edit profile dialog", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditDialog(wrapper);

      await setFieldByLabel(wrapper, "First name", "Janet");
      const cancelBtn = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "Cancel");
      await cancelBtn.trigger("click");
      await flushPromises();

      expect(UserServices.updateUser).not.toHaveBeenCalled();
      expect(Utils.getStore("user").fName).toBe("Jane");
      expect(wrapper.find(".v-dialog-stub").exists()).toBe(false);
      wrapper.unmount();
    });

    it("User saves profile changes", async () => {
      UserServices.updateUser.mockResolvedValue({
        data: {
          id: 1,
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "jsmith",
          role: "worker",
        },
      });

      const { wrapper } = await mountMenuBar();
      await openEditDialog(wrapper);

      await setFieldByLabel(wrapper, "First name", "Janet");
      await setFieldByLabel(wrapper, "Last name", "Smith");
      await setFieldByLabel(wrapper, "Email", "janet@example.com");
      await setFieldByLabel(wrapper, "Username", "jsmith");

      const saveBtn = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "Save");
      await saveBtn.trigger("click");
      await flushPromises();

      expect(UserServices.updateUser).toHaveBeenCalledWith(1, {
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
      });
      expect(Utils.getStore("user").fName).toBe("Janet");
      expect(Utils.getStore("user").username).toBe("jsmith");

      await openProfileMenu(wrapper);
      expect(wrapper.text()).toContain("Janet Smith");
      expect(wrapper.text()).toContain("jsmith");
      expect(wrapper.text()).toContain("janet@example.com");
      wrapper.unmount();
    });

    it("User saves profile with invalid email format", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditDialog(wrapper);

      await setFieldByLabel(wrapper, "Email", "notanemail");
      const saveBtn = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "Save");
      await saveBtn.trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Enter a valid email address.");
      expect(UserServices.updateUser).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it("User saves profile with mismatched passwords", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditDialog(wrapper);

      await setFieldByLabel(wrapper, "New password (optional)", "password1");
      await setFieldByLabel(wrapper, "Confirm password", "password2");
      const saveBtn = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "Save");
      await saveBtn.trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Passwords do not match.");
      expect(UserServices.updateUser).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it("User saves profile with a password that is too short", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditDialog(wrapper);

      await setFieldByLabel(wrapper, "New password (optional)", "short");
      await setFieldByLabel(wrapper, "Confirm password", "short");
      const saveBtn = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "Save");
      await saveBtn.trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain(
        "Password must be at least 8 characters."
      );
      expect(UserServices.updateUser).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it("Profile update API returns an error", async () => {
      UserServices.updateUser.mockRejectedValue({
        response: {
          status: 400,
          data: { message: "Username is already taken." },
        },
      });

      const { wrapper } = await mountMenuBar();
      await openEditDialog(wrapper);

      const saveBtn = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "Save");
      await saveBtn.trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Username is already taken.");
      expect(wrapper.find(".v-dialog-stub").exists()).toBe(true);
      wrapper.unmount();
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      AuthServices.logoutUser.mockResolvedValue({ data: { message: "ok" } });
      const { wrapper, router } = await mountMenuBar();
      await openProfileMenu(wrapper);

      const logoutBtn = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "Log out");
      await logoutBtn.trigger("click");
      await flushPromises();

      expect(AuthServices.logoutUser).toHaveBeenCalled();
      expect(Utils.getStore("user")).toBeNull();
      expect(router.currentRoute.value.name).toBe("login");
      wrapper.unmount();
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      const { wrapper } = await mountMenuBar();
      await flushPromises();

      const signOut = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "Sign out");
      expect(signOut).toBeFalsy();
      wrapper.unmount();
    });
  });
});
