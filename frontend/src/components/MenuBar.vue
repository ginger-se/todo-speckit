<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import AuthServices from "../services/authServices.js";
import UserServices from "../services/userServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const user = ref(Utils.getStore("user"));
const loading = ref(false);
const menuOpen = ref(false);
const editDialog = ref(false);
const saving = ref(false);
const errorMessage = ref("");
const formRef = ref(null);

const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");

function refreshUser() {
  user.value = Utils.getStore("user");
}

const fullName = computed(() => {
  if (!user.value) {
    return "";
  }
  return `${user.value.fName || ""} ${user.value.lName || ""}`.trim();
});

const fNameRules = [(v) => !!v?.trim() || "First name is required."];
const lNameRules = [(v) => !!v?.trim() || "Last name is required."];
const usernameRules = [(v) => !!v?.trim() || "Username is required."];
const passwordRules = [
  (v) =>
    !v ||
    String(v).length >= 8 ||
    "Password must be at least 8 characters.",
];
const confirmPasswordRules = computed(() => [
  (v) => {
    if (!password.value && !v) {
      return true;
    }
    return v === password.value || "Passwords do not match.";
  },
]);

function openEditProfile() {
  errorMessage.value = "";
  fName.value = user.value?.fName || "";
  lName.value = user.value?.lName || "";
  email.value = user.value?.email || "";
  username.value = user.value?.username || "";
  password.value = "";
  confirmPassword.value = "";
  menuOpen.value = false;
  editDialog.value = true;
}

function cancelEdit() {
  editDialog.value = false;
  errorMessage.value = "";
}

async function saveProfile() {
  errorMessage.value = "";
  const { valid } = await formRef.value.validate();
  if (!valid) {
    return;
  }

  const userId = user.value?.userId;
  if (!userId) {
    return;
  }

  const payload = {
    fName: fName.value.trim(),
    lName: lName.value.trim(),
    email: email.value.trim(),
    username: username.value.trim(),
  };
  if (password.value) {
    payload.password = password.value;
  }

  saving.value = true;
  try {
    const res = await UserServices.updateUser(userId, payload);
    const current = Utils.getStore("user") || {};
    Utils.setStore("user", {
      ...current,
      userId: res.data.id,
      fName: res.data.fName,
      lName: res.data.lName,
      email: res.data.email,
      username: res.data.username,
      role: res.data.role,
    });
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    refreshUser();
    editDialog.value = false;
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Unable to update profile.";
  } finally {
    saving.value = false;
  }
}

async function onLogOut() {
  loading.value = true;
  menuOpen.value = false;
  try {
    await AuthServices.logoutUser();
  } catch {
    // Clear local session even if the API call fails.
  } finally {
    Utils.removeItem("user");
    window.dispatchEvent(new CustomEvent("user-logged-out"));
    loading.value = false;
    await router.push({ name: "login" });
  }
}

onMounted(() => {
  window.addEventListener("user-logged-in", refreshUser);
  window.addEventListener("user-logged-out", refreshUser);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", refreshUser);
  window.removeEventListener("user-logged-out", refreshUser);
});
</script>

<template>
  <v-app-bar color="primary" density="comfortable" flat>
    <v-app-bar-title>Todo Speckit</v-app-bar-title>
    <v-spacer />

    <v-menu v-model="menuOpen" location="bottom end">
      <template #activator="{ props }">
        <v-btn
          v-bind="props"
          icon="mdi-account-circle"
          variant="text"
          aria-label="Profile menu"
        />
      </template>

      <v-card min-width="260" rounded="lg">
        <v-list>
          <v-list-item>
            <v-list-item-title>{{ fullName }}</v-list-item-title>
            <v-list-item-subtitle>{{ user?.username }}</v-list-item-subtitle>
            <v-list-item-subtitle>{{ user?.email }}</v-list-item-subtitle>
          </v-list-item>
        </v-list>
        <v-card-actions class="px-4 pb-4">
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            @click="openEditProfile"
          >
            Edit Profile
          </v-btn>
          <v-spacer />
          <v-btn
            color="secondary"
            variant="text"
            :loading="loading"
            @click="onLogOut"
          >
            Log out
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-menu>

    <v-dialog v-model="editDialog" max-width="520">
      <v-card rounded="lg">
        <v-card-item>
          <v-card-title>Edit Profile</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-alert
            v-if="errorMessage"
            type="error"
            density="compact"
            class="mb-4"
          >
            {{ errorMessage }}
          </v-alert>

          <v-form ref="formRef" @submit.prevent="saveProfile">
            <v-row>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="fName"
                  label="First name"
                  :rules="fNameRules"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="lName"
                  label="Last name"
                  :rules="lNameRules"
                />
              </v-col>
            </v-row>
            <v-text-field
              v-model="email"
              label="Email"
              type="email"
              :rules="emailRules"
              class="mb-2"
            />
            <v-text-field
              v-model="username"
              label="Username"
              :rules="usernameRules"
              class="mb-2"
            />
            <v-text-field
              v-model="password"
              label="New password (optional)"
              type="password"
              :rules="passwordRules"
              class="mb-2"
            />
            <v-text-field
              v-model="confirmPassword"
              label="Confirm password"
              type="password"
              :rules="confirmPasswordRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="cancelEdit">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="saveProfile"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-app-bar>
</template>
