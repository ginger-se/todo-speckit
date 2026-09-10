<script setup>
import { computed, onMounted, ref } from "vue";
import ListServices from "../services/listServices.js";
import TodoServices from "../services/todoServices.js";
import {
  formatDueDate,
  isTodoOverdue,
  optionalDueDateRules,
  toDateInputValue,
} from "../config/validation.js";

const lists = ref([]);
const loading = ref(false);
const errorMessage = ref("");

const addDialog = ref(false);
const renameDialog = ref(false);
const deleteDialog = ref(false);

const itemsDialog = ref(false);
const addItemDialog = ref(false);
const editItemDialog = ref(false);
const deleteItemDialog = ref(false);

const newListName = ref("");
const renameListName = ref("");
const activeList = ref(null);
const formRef = ref(null);
const renameFormRef = ref(null);
const saving = ref(false);

const todos = ref([]);
const todosLoading = ref(false);
const todosError = ref("");
const newTodoTitle = ref("");
const newTodoDueDate = ref("");
const editTodoTitle = ref("");
const editTodoDueDate = ref("");
const activeTodo = ref(null);
const addItemFormRef = ref(null);
const editItemFormRef = ref(null);
const itemSaving = ref(false);

const nameRules = [
  (v) => !!v?.trim() || "List name is required.",
  (v) =>
    !v ||
    String(v).trim().length <= 100 ||
    "List name must be 100 characters or fewer.",
];

const titleRules = [
  (v) => !!v?.trim() || "Todo title is required.",
  (v) =>
    !v ||
    String(v).trim().length <= 255 ||
    "Todo title must be 255 characters or fewer.",
];

const isEmpty = computed(() => !loading.value && lists.value.length === 0);
const todosEmpty = computed(
  () => !todosLoading.value && todos.value.length === 0
);

async function loadLists() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const res = await ListServices.getLists();
    lists.value = res.data;
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Failed to load lists.";
  } finally {
    loading.value = false;
  }
}

async function loadTodos() {
  if (!activeList.value) {
    return;
  }

  todosLoading.value = true;
  todosError.value = "";
  try {
    const res = await TodoServices.getTodos(activeList.value.id);
    todos.value = res.data;
  } catch (err) {
    todosError.value =
      err.response?.data?.message || "Failed to load todos.";
  } finally {
    todosLoading.value = false;
  }
}

function openAddDialog() {
  newListName.value = "";
  errorMessage.value = "";
  addDialog.value = true;
}

function openRenameDialog(list) {
  activeList.value = list;
  renameListName.value = list.name;
  errorMessage.value = "";
  renameDialog.value = true;
}

function openDeleteDialog(list) {
  activeList.value = list;
  errorMessage.value = "";
  deleteDialog.value = true;
}

async function openItemsDialog(list) {
  activeList.value = list;
  todos.value = [];
  todosError.value = "";
  itemsDialog.value = true;
  await loadTodos();
}

function closeItemsDialog() {
  itemsDialog.value = false;
  addItemDialog.value = false;
  editItemDialog.value = false;
  deleteItemDialog.value = false;
  activeTodo.value = null;
  todos.value = [];
}

function openAddItemDialog() {
  newTodoTitle.value = "";
  newTodoDueDate.value = "";
  todosError.value = "";
  addItemDialog.value = true;
}

function openEditItemDialog(todo) {
  activeTodo.value = todo;
  editTodoTitle.value = todo.title;
  editTodoDueDate.value = toDateInputValue(todo.dueDate);
  todosError.value = "";
  editItemDialog.value = true;
}

function openDeleteItemDialog(todo) {
  activeTodo.value = todo;
  todosError.value = "";
  deleteItemDialog.value = true;
}

async function createList() {
  const { valid } = await formRef.value.validate();
  if (!valid) {
    return;
  }

  saving.value = true;
  errorMessage.value = "";
  try {
    await ListServices.createList({ name: newListName.value.trim() });
    addDialog.value = false;
    await loadLists();
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Failed to create list.";
  } finally {
    saving.value = false;
  }
}

async function saveRename() {
  const { valid } = await renameFormRef.value.validate();
  if (!valid) {
    return;
  }

  saving.value = true;
  errorMessage.value = "";
  try {
    await ListServices.updateList(activeList.value.id, {
      name: renameListName.value.trim(),
    });
    renameDialog.value = false;
    await loadLists();
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Failed to rename list.";
  } finally {
    saving.value = false;
  }
}

async function confirmDelete() {
  saving.value = true;
  errorMessage.value = "";
  try {
    await ListServices.deleteList(activeList.value.id);
    deleteDialog.value = false;
    await loadLists();
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Failed to delete list.";
  } finally {
    saving.value = false;
  }
}

async function createTodo() {
  const { valid } = await addItemFormRef.value.validate();
  if (!valid) {
    return;
  }

  itemSaving.value = true;
  todosError.value = "";
  try {
    const payload = { title: newTodoTitle.value.trim() };
    if (newTodoDueDate.value) {
      payload.dueDate = newTodoDueDate.value;
    }
    await TodoServices.createTodo(activeList.value.id, payload);
    addItemDialog.value = false;
    await loadTodos();
  } catch (err) {
    todosError.value =
      err.response?.data?.message || "Failed to create todo.";
  } finally {
    itemSaving.value = false;
  }
}

async function saveTodoEdit() {
  const { valid } = await editItemFormRef.value.validate();
  if (!valid) {
    return;
  }

  itemSaving.value = true;
  todosError.value = "";
  try {
    await TodoServices.updateTodo(activeTodo.value.id, {
      title: editTodoTitle.value.trim(),
      dueDate: editTodoDueDate.value ? editTodoDueDate.value : null,
    });
    editItemDialog.value = false;
    await loadTodos();
  } catch (err) {
    todosError.value =
      err.response?.data?.message || "Failed to update todo.";
  } finally {
    itemSaving.value = false;
  }
}

async function toggleTodoCompleted(todo, completed) {
  todosError.value = "";
  try {
    const res = await TodoServices.updateTodo(todo.id, { completed });
    const index = todos.value.findIndex((t) => t.id === todo.id);
    if (index !== -1) {
      todos.value[index] = res.data;
    }
  } catch (err) {
    todosError.value =
      err.response?.data?.message || "Failed to update todo.";
    await loadTodos();
  }
}

async function confirmDeleteTodo() {
  itemSaving.value = true;
  todosError.value = "";
  try {
    await TodoServices.deleteTodo(activeTodo.value.id);
    deleteItemDialog.value = false;
    await loadTodos();
  } catch (err) {
    todosError.value =
      err.response?.data?.message || "Failed to delete todo.";
  } finally {
    itemSaving.value = false;
  }
}

onMounted(loadLists);
</script>

<template>
  <v-container class="py-8">
    <v-card-item class="px-0 mb-4">
      <template #default>
        <h1 class="text-h4">My Lists</h1>
      </template>
      <template #append>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          @click="openAddDialog"
        >
          + New List
        </v-btn>
      </template>
    </v-card-item>

    <v-alert
      v-if="errorMessage"
      type="error"
      density="compact"
      class="mb-4"
    >
      {{ errorMessage }}
    </v-alert>

    <div v-if="loading" class="py-6">
      <v-progress-linear indeterminate color="primary" />
    </div>

    <p v-else-if="isEmpty" class="text-body-1">
      No lists yet. Create your first list.
    </p>

    <v-list v-else lines="one" class="bg-transparent">
      <v-list-item
        v-for="list in lists"
        :key="list.id"
        :title="list.name"
        class="mb-2"
        border
        rounded="lg"
      >
        <template #append>
          <v-btn
            icon="mdi-format-list-checks"
            size="small"
            variant="text"
            :aria-label="`View items for ${list.name}`"
            @click="openItemsDialog(list)"
          />
          <v-btn
            icon="mdi-pencil"
            size="small"
            variant="text"
            aria-label="Edit list"
            @click="openRenameDialog(list)"
          />
          <v-btn
            icon="mdi-delete"
            size="small"
            variant="text"
            aria-label="Delete list"
            @click="openDeleteDialog(list)"
          />
        </template>
      </v-list-item>
    </v-list>

    <v-dialog v-model="addDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>New list</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-form ref="formRef" @submit.prevent="createList">
            <v-text-field
              v-model="newListName"
              label="List name"
              :rules="nameRules"
              autofocus
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="addDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="createList"
          >
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="renameDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>Rename list</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-form ref="renameFormRef" @submit.prevent="saveRename">
            <v-text-field
              v-model="renameListName"
              label="List name"
              :rules="nameRules"
              autofocus
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            color="secondary"
            variant="text"
            @click="renameDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="saveRename"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="420">
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>Delete list</v-card-title>
        </v-card-item>
        <v-card-text>
          Delete
          <strong>{{ activeList?.name }}</strong
          >? This cannot be undone.
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            color="secondary"
            variant="text"
            @click="deleteDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="confirmDelete"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      :model-value="itemsDialog"
      max-width="640"
      @update:model-value="(v) => (v ? (itemsDialog = true) : closeItemsDialog())"
    >
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>{{ activeList?.name }} — Items</v-card-title>
          <template #append>
            <v-btn
              color="primary"
              variant="elevated"
              class="oc-cta"
              @click="openAddItemDialog"
            >
              + Add Item
            </v-btn>
          </template>
        </v-card-item>

        <v-card-text>
          <v-alert
            v-if="todosError"
            type="error"
            density="compact"
            class="mb-4"
          >
            {{ todosError }}
          </v-alert>

          <div v-if="todosLoading" class="py-4">
            <v-progress-linear indeterminate color="primary" />
          </div>

          <p v-else-if="todosEmpty" class="text-body-1">
            No todos in this list yet.
          </p>

          <v-list v-else lines="one" class="bg-transparent">
            <v-list-item
              v-for="todo in todos"
              :key="todo.id"
              class="mb-2"
              border
              rounded="lg"
            >
              <template #prepend>
                <v-checkbox
                  :model-value="todo.completed"
                  hide-details
                  density="compact"
                  :aria-label="`Toggle ${todo.title}`"
                  @update:model-value="(v) => toggleTodoCompleted(todo, v)"
                />
              </template>
              <v-list-item-title
                :class="{
                  'text-decoration-line-through text-medium-emphasis':
                    todo.completed,
                }"
              >
                {{ todo.title }}
              </v-list-item-title>
              <v-list-item-subtitle
                v-if="todo.dueDate"
                :class="{ 'text-error': isTodoOverdue(todo) }"
                data-testid="todo-due-date"
              >
                {{ formatDueDate(todo.dueDate) }}
              </v-list-item-subtitle>
              <template #append>
                <v-btn
                  icon="mdi-pencil"
                  size="small"
                  variant="text"
                  aria-label="Edit todo"
                  @click="openEditItemDialog(todo)"
                />
                <v-btn
                  icon="mdi-delete"
                  size="small"
                  variant="text"
                  aria-label="Delete todo"
                  @click="openDeleteItemDialog(todo)"
                />
              </template>
            </v-list-item>
          </v-list>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="closeItemsDialog">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="addItemDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>Add item</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-form ref="addItemFormRef" @submit.prevent="createTodo">
            <v-text-field
              v-model="newTodoTitle"
              label="Todo title"
              :rules="titleRules"
              autofocus
            />
            <v-text-field
              v-model="newTodoDueDate"
              label="Due date (optional)"
              type="date"
              :rules="optionalDueDateRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            color="secondary"
            variant="text"
            @click="addItemDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="itemSaving"
            @click="createTodo"
          >
            Add
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editItemDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>Edit item</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-form ref="editItemFormRef" @submit.prevent="saveTodoEdit">
            <v-text-field
              v-model="editTodoTitle"
              label="Todo title"
              :rules="titleRules"
              autofocus
            />
            <v-text-field
              v-model="editTodoDueDate"
              label="Due date (optional)"
              type="date"
              :rules="optionalDueDateRules"
              clearable
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            color="secondary"
            variant="text"
            @click="editItemDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="itemSaving"
            @click="saveTodoEdit"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteItemDialog" max-width="420">
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>Delete item</v-card-title>
        </v-card-item>
        <v-card-text>
          Delete
          <strong>{{ activeTodo?.title }}</strong
          >?
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            color="secondary"
            variant="text"
            @click="deleteItemDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="itemSaving"
            @click="confirmDeleteTodo"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
