/**
 * Feature 2 — Todo List Management
 * Feature 3 — Todo List Item Management
 * Feature 5 — Todo Due Date
 * Spec: features/feature-2-todo-list-management.md
 * Spec: features/feature-3-todo-list-item-management.md
 * Spec: features/feature-5-todo-due-date.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import ListServices from "../src/services/listServices.js";
import TodoServices from "../src/services/todoServices.js";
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

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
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
  const fields = wrapper.findAllComponents({ name: "VTextField" });
  const titleField =
    fields.find((f) => {
      const label = f.props("label") || "";
      return (
        label === "Todo title" ||
        label === "List name" ||
        label.includes("name") ||
        label.includes("title")
      );
    }) || fields.at(0);
  expect(titleField.exists()).toBe(true);
  await titleField.setValue(value);
  await flushPromises();
}

async function setDueDateField(wrapper, value) {
  const fields = wrapper.findAllComponents({ name: "VTextField" });
  const dueField = fields.find(
    (f) => f.props("label") === "Due date (optional)"
  );
  expect(dueField, "due date field").toBeTruthy();
  await dueField.setValue(value);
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

async function openItemsForList(wrapper, listName = "Groceries") {
  const itemsBtn = wrapper.find(`[aria-label="View items for ${listName}"]`);
  expect(itemsBtn.exists()).toBe(true);
  await itemsBtn.trigger("click");
  await flushPromises();
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = "";
    vi.clearAllMocks();
    seedUser();
    ListServices.getLists.mockResolvedValue({ data: [] });
    TodoServices.getTodos.mockResolvedValue({ data: [] });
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
      wrapper.unmount();
    });

    it("User has no lists", async () => {
      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain(
        "No lists yet. Create your first list."
      );
      wrapper.unmount();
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
      wrapper.unmount();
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

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = "";
    vi.clearAllMocks();
    seedUser();
    ListServices.getLists.mockResolvedValue({
      data: [{ id: 1, name: "Groceries", userId: 1 }],
    });
    TodoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      TodoServices.getTodos
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy milk",
              completed: false,
              userId: 1,
            },
          ],
        });
      TodoServices.createTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await openItemsForList(wrapper, "Groceries");
      await clickButtonByText(wrapper, "+ Add Item");
      await setDialogName(wrapper, "Buy milk");
      await clickButtonByText(wrapper, "Add");

      expect(TodoServices.createTodo).toHaveBeenCalledWith(1, {
        title: "Buy milk",
      });
      expect(wrapper.text()).toContain("Buy milk");
      wrapper.unmount();
    });

    it("User adds a todo with an empty title", async () => {
      const { wrapper } = await mountDashboard();
      await flushPromises();

      await openItemsForList(wrapper, "Groceries");
      await clickButtonByText(wrapper, "+ Add Item");
      await setDialogName(wrapper, "");
      await clickButtonByText(wrapper, "Add");

      expect(wrapper.text()).toContain("Todo title is required.");
      expect(TodoServices.createTodo).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it("Add item is only available inside the items dialog", async () => {
      const { wrapper } = await mountDashboard();
      await flushPromises();

      const addItemOnMain = wrapper
        .findAll("button")
        .find((b) => b.text().trim() === "+ Add Item");
      expect(addItemOnMain).toBeFalsy();
      wrapper.unmount();
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      ListServices.getLists.mockResolvedValue({
        data: [{ id: 2, name: "Personal", userId: 1 }],
      });
      TodoServices.getTodos.mockResolvedValue({ data: [] });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await openItemsForList(wrapper, "Personal");
      expect(wrapper.text()).toContain("No todos in this list yet.");
      wrapper.unmount();
    });

    it("User opens items for different lists", async () => {
      ListServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Personal", userId: 1 },
          { id: 2, name: "Work", userId: 1 },
        ],
      });
      TodoServices.getTodos
        .mockResolvedValueOnce({
          data: [
            {
              id: 1,
              listId: 1,
              title: "Call mom",
              completed: false,
              userId: 1,
            },
          ],
        })
        .mockResolvedValueOnce({
          data: [
            {
              id: 2,
              listId: 2,
              title: "Email client",
              completed: false,
              userId: 1,
            },
            {
              id: 3,
              listId: 2,
              title: "Write report",
              completed: false,
              userId: 1,
            },
          ],
        });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      await openItemsForList(wrapper, "Personal");
      expect(wrapper.text()).toContain("Call mom");
      expect(wrapper.text()).not.toContain("Email client");

      await clickButtonByText(wrapper, "Close");
      await openItemsForList(wrapper, "Work");
      expect(wrapper.text()).toContain("Email client");
      expect(wrapper.text()).toContain("Write report");
      expect(wrapper.text()).not.toContain("Call mom");
      wrapper.unmount();
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      TodoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            userId: 1,
          },
        ],
      });
      TodoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: true,
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");

      const checkbox = wrapper.findComponent({ name: "VCheckbox" });
      expect(checkbox.exists()).toBe(true);
      await checkbox.vm.$emit("update:modelValue", true);
      await flushPromises();

      expect(TodoServices.updateTodo).toHaveBeenCalledWith(10, {
        completed: true,
      });
      expect(wrapper.html()).toMatch(/text-decoration-line-through/);
      wrapper.unmount();
    });

    it("User marks a completed todo as incomplete", async () => {
      TodoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: true,
            userId: 1,
          },
        ],
      });
      TodoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");

      const checkbox = wrapper.findComponent({ name: "VCheckbox" });
      await checkbox.vm.$emit("update:modelValue", false);
      await flushPromises();

      expect(TodoServices.updateTodo).toHaveBeenCalledWith(10, {
        completed: false,
      });
      expect(wrapper.html()).not.toMatch(/text-decoration-line-through/);
      wrapper.unmount();
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      TodoServices.getTodos
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy milk",
              completed: false,
              userId: 1,
            },
          ],
        })
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy oat milk",
              completed: false,
              userId: 1,
            },
          ],
        });
      TodoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy oat milk",
          completed: false,
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");

      await wrapper.find('[aria-label="Edit todo"]').trigger("click");
      await flushPromises();
      await setDialogName(wrapper, "Buy oat milk");
      await clickButtonByText(wrapper, "Save");

      expect(TodoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy oat milk",
        dueDate: null,
      });
      expect(wrapper.text()).toContain("Buy oat milk");
      wrapper.unmount();
    });

    it("User deletes a todo", async () => {
      TodoServices.getTodos
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy milk",
              completed: false,
              userId: 1,
            },
          ],
        })
        .mockResolvedValueOnce({ data: [] });
      TodoServices.deleteTodo.mockResolvedValue({ data: { message: "ok" } });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");

      await wrapper.find('[aria-label="Delete todo"]').trigger("click");
      await flushPromises();
      await clickButtonByText(wrapper, "Delete");

      expect(TodoServices.deleteTodo).toHaveBeenCalledWith(10);
      expect(wrapper.text()).toContain("No todos in this list yet.");
      wrapper.unmount();
    });
  });
});

describe("Feature 5 — Todo Due Date", () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = "";
    vi.clearAllMocks();
    seedUser();
    ListServices.getLists.mockResolvedValue({
      data: [{ id: 1, name: "Groceries", userId: 1 }],
    });
    TodoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      TodoServices.getTodos
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy milk",
              completed: false,
              dueDate: "2026-07-15",
              userId: 1,
            },
          ],
        });
      TodoServices.createTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: "2026-07-15",
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");
      await clickButtonByText(wrapper, "+ Add Item");
      await setDialogName(wrapper, "Buy milk");
      await setDueDateField(wrapper, "2026-07-15");
      await clickButtonByText(wrapper, "Add");

      expect(TodoServices.createTodo).toHaveBeenCalledWith(1, {
        title: "Buy milk",
        dueDate: "2026-07-15",
      });
      expect(wrapper.text()).toMatch(/Jul 15, 2026|7\/15\/2026/);
      wrapper.unmount();
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      TodoServices.getTodos
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy milk",
              completed: false,
              dueDate: null,
              userId: 1,
            },
          ],
        })
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy milk",
              completed: false,
              dueDate: "2026-07-20",
              userId: 1,
            },
          ],
        });
      TodoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: "2026-07-20",
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");
      await wrapper.find('[aria-label="Edit todo"]').trigger("click");
      await flushPromises();
      await setDueDateField(wrapper, "2026-07-20");
      await clickButtonByText(wrapper, "Save");

      expect(TodoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: "2026-07-20",
      });
      expect(wrapper.text()).toMatch(/Jul 20, 2026|7\/20\/2026/);
      wrapper.unmount();
    });

    it("User clears a due date when editing a todo", async () => {
      TodoServices.getTodos
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy milk",
              completed: false,
              dueDate: "2026-07-20",
              userId: 1,
            },
          ],
        })
        .mockResolvedValueOnce({
          data: [
            {
              id: 10,
              listId: 1,
              title: "Buy milk",
              completed: false,
              dueDate: null,
              userId: 1,
            },
          ],
        });
      TodoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: null,
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");
      expect(wrapper.find('[data-testid="todo-due-date"]').exists()).toBe(true);

      await wrapper.find('[aria-label="Edit todo"]').trigger("click");
      await flushPromises();
      await setDueDateField(wrapper, "");
      await clickButtonByText(wrapper, "Save");

      expect(TodoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: null,
      });
      expect(wrapper.find('[data-testid="todo-due-date"]').exists()).toBe(
        false
      );
      wrapper.unmount();
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    function localYesterdayYmd() {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }

    it("Incomplete todo past due date is styled as overdue", async () => {
      const dueDate = localYesterdayYmd();

      TodoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            dueDate,
            userId: 1,
          },
        ],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");

      const dueEl = wrapper.find('[data-testid="todo-due-date"]');
      expect(dueEl.exists()).toBe(true);
      expect(dueEl.classes()).toContain("text-error");
      wrapper.unmount();
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      const dueDate = localYesterdayYmd();

      TodoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: true,
            dueDate,
            userId: 1,
          },
        ],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      await openItemsForList(wrapper, "Groceries");

      const dueEl = wrapper.find('[data-testid="todo-due-date"]');
      expect(dueEl.exists()).toBe(true);
      expect(dueEl.classes()).not.toContain("text-error");
      wrapper.unmount();
    });
  });
});
