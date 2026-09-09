<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import AuthServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const user = ref(Utils.getStore("user"));
const loading = ref(false);

function refreshUser() {
  user.value = Utils.getStore("user");
}

const displayName = computed(() => {
  if (!user.value) {
    return "";
  }
  const first = user.value.fName || "";
  const last = user.value.lName || "";
  return `${first} ${last}`.trim() || user.value.username || "";
});

async function onSignOut() {
  loading.value = true;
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
    <span v-if="displayName" class="text-body-2 mr-4">{{ displayName }}</span>
    <v-btn
      variant="text"
      class="oc-cta"
      :loading="loading"
      @click="onSignOut"
    >
      Sign out
    </v-btn>
  </v-app-bar>
</template>
