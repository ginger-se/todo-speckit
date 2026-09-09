<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import AuthServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const loading = ref(false);
const errorMessage = ref("");

const user = computed(() => Utils.getStore("user"));
const firstName = computed(() => user.value?.fName || "there");

async function onSignOut() {
  errorMessage.value = "";
  loading.value = true;
  try {
    await AuthServices.logoutUser();
  } catch {
    // Still clear local session even if the API call fails.
  } finally {
    Utils.removeItem("user");
    window.dispatchEvent(new CustomEvent("user-logged-out"));
    loading.value = false;
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-container class="py-10">
    <v-alert
      v-if="errorMessage"
      type="error"
      density="compact"
      class="mb-4"
    >
      {{ errorMessage }}
    </v-alert>

    <h1 class="text-h4 mb-2">Welcome, {{ firstName }}</h1>
    <p class="text-body-1 mb-6">
      You are signed in. Todo lists arrive in a later feature.
    </p>

    <v-btn
      color="primary"
      variant="elevated"
      class="oc-cta"
      :loading="loading"
      @click="onSignOut"
    >
      Sign out
    </v-btn>
  </v-container>
</template>
