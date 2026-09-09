<script setup>
import { computed, onMounted, ref } from "vue";
import ListServices from "../services/listServices.js";

const lists = ref([]);
const loading = ref(false);
const errorMessage = ref("");

const addDialog = ref(false);
const renameDialog = ref(false);
const deleteDialog = ref(false);

const newListName = ref("");
const renameListName = ref("");
const activeList = ref(null);
const formRef = ref(null);
const renameFormRef = ref(null);
const saving = ref(false);

const nameRules = [
  (v) => !!v?.trim() || "List name is required.",
  (v) =>
    !v ||
    String(v).trim().length <= 100 ||
    "List name must be 100 characters or fewer.",
];

const isEmpty = computed(() => !loading.value && lists.value.length === 0);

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
  </v-container>
</template>
