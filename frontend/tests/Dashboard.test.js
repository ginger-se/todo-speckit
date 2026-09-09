/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import ListServices from "../src/services/listServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

function seedUser() {
  Utils.setStore("user", {
    userId: 1,
    username: "jdoe",
    fName: "Jane",
    lName: "Doe",
    token: "test-token",
    role: "worker",
  });
}

async function mountDashboard() {
  return mountWithPlugins(Dashboard, {
    router: await createTestRouter("/"),
    attachTo: document.body,
    global: {
      stubs: {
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

async function setDialogName(wrapper, value) {
  const input = wrapper.find(".v-dialog-stub input");
  expect(input.exists()).toBe(true);
  await input.setValue(value);
  await flushPromises();
}

async function clickButtonByText(wrapper, label) {
  const button = wrapper
    .findAll("button")
    .find((b) => b.text().trim() === label);
  expect(button, `button "${label}"`).toBeTruthy();
  await button.trigger("click");
  await flushPromises();
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = "";
    vi.clearAllMocks();
    seedUser();
    ListServices.getLists.mockResolvedValue({ data: [] });
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      ListServices.getLists
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        });
      ListServices.createList.mockResolvedValue({
        data: { id: 1, name: "Groceries", userId: 1 },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await clickButtonByText(wrapper, "+ New List");
      await setDialogName(wrapper, "Groceries");
      await clickButtonByText(wrapper, "Create");

      expect(ListServices.createList).toHaveBeenCalledWith({
        name: "Groceries",
      });
      expect(wrapper.text()).toContain("Groceries");
      wrapper.unmount();
    });

    it("User creates a list with an empty name", async () => {
      const { wrapper } = await mountDashboard();
      await flushPromises();

      await clickButtonByText(wrapper, "+ New List");
      await setDialogName(wrapper, "   ");
      await clickButtonByText(wrapper, "Create");

      expect(wrapper.text()).toContain("List name is required.");
      expect(ListServices.createList).not.toHaveBeenCalled();
      wrapper.unmount();
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      ListServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Personal", userId: 1 },
          { id: 2, name: "Work", userId: 1 },
        ],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain("Personal");
      expect(wrapper.text()).toContain("Work");
      expect(
        wrapper.findAll('[aria-label="Edit list"]').length
      ).toBeGreaterThanOrEqual(2);
      expect(
        wrapper.findAll('[aria-label="Delete list"]').length
      ).toBeGreaterThanOrEqual(2);
    });

    it("User has no lists", async () => {
      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain(
        "No lists yet. Create your first list."
      );
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      ListServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain("Groceries");
      expect(wrapper.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(wrapper.find('[aria-label="Delete list"]').exists()).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      ListServices.getLists
        .mockResolvedValueOnce({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        })
        .mockResolvedValueOnce({
          data: [{ id: 1, name: "Shopping", userId: 1 }],
        });
      ListServices.updateList.mockResolvedValue({
        data: { id: 1, name: "Shopping", userId: 1 },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper.find('[aria-label="Edit list"]').trigger("click");
      await flushPromises();

      await setDialogName(wrapper, "Shopping");
      await clickButtonByText(wrapper, "Save");

      expect(ListServices.updateList).toHaveBeenCalledWith(1, {
        name: "Shopping",
      });
      expect(wrapper.text()).toContain("Shopping");
      expect(wrapper.text()).not.toContain("Groceries");
      wrapper.unmount();
    });

    it("User deletes a list", async () => {
      ListServices.getLists
        .mockResolvedValueOnce({
          data: [{ id: 1, name: "Groceries", userId: 1 }],
        })
        .mockResolvedValueOnce({ data: [] });
      ListServices.deleteList.mockResolvedValue({ data: { message: "ok" } });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await wrapper.find('[aria-label="Delete list"]').trigger("click");
      await flushPromises();
      await clickButtonByText(wrapper, "Delete");

      expect(ListServices.deleteList).toHaveBeenCalledWith(1);
      expect(wrapper.text()).toContain(
        "No lists yet. Create your first list."
      );
      wrapper.unmount();
    });
  });
});
