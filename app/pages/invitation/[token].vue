<template>
  <UContainer class="flex flex-col">
    <div
      class="w-[220px] min-h-[45px] pt-10 pb-6 cursor-pointer"
      @click="onLogoClick"
    >
      <span>
        <img src="/logo/manuscrape-logo-light.svg" alt="manuscrape logo light" />
      </span>
    </div>
    <div class="title">
      <div class="flex">
        <p class="text-2xl mb-8">Project invitation</p>
      </div>
    </div>

    <div class="w-80">
      <p v-if="pending" class="text-muted">Loading invitation…</p>

      <template v-else-if="invalid">
        <p>
          This invite link is invalid or has expired. Please ask the project
          owner for a new one.
        </p>
      </template>

      <template v-else-if="fetchFailed">
        <p class="mb-3">
          Something went wrong while loading the invitation. Please reload the
          page and try again.
        </p>
        <p class="text-sm text-muted">
          {{ fetchErrorMessage }}
        </p>
      </template>

      <template v-else-if="!invitation?.authenticated">
        <p class="mb-5">
          You have been invited to a project on ManuScrape. Sign in to continue.
        </p>
        <UButton
          :to="{ path: '/login', query: { redirect_to: `/invitation/${token}` } }"
        >
          Sign in
        </UButton>
      </template>

      <template v-else>
        <p class="mb-5">
          You have been invited to join the project
          <span class="font-medium">{{ invitation?.projectName }}</span
          >.
        </p>

        <div v-if="invitation?.alreadyMember" class="flex flex-col gap-3">
          <p class="text-muted">You are already a collaborator on this project.</p>
          <UButton
            icon="i-heroicons-arrow-right-circle"
            @click="goToProject"
          >
            Go to project
          </UButton>
        </div>

        <div v-else-if="requested || invitation?.alreadyRequested" class="flex flex-col gap-3">
          <p class="text-muted">
            You have requested access. The project owner has been notified and
            must accept your request before you get access.
          </p>
          <UButton to="/projects" variant="outline">Go to my projects</UButton>
        </div>

        <div v-else class="flex flex-col gap-3">
          <UButton
            :loading="requesting"
            :disabled="requesting"
            icon="i-heroicons-user-plus"
            @click="requestAccess"
          >
            Request access
          </UButton>
          <span class="text-sm text-muted">
            The project owner decides whether to accept your request.
          </span>
        </div>
      </template>
    </div>
  </UContainer>
</template>

<script setup lang="ts">
const toast = useToast();
const route = useRoute();
const token = route.params.token as string;
const { acceptInvitation } = await useProjects();

interface InvitationResponse {
  valid: true;
  authenticated: boolean;
  projectId?: number;
  projectName?: string;
  alreadyMember?: boolean;
  alreadyRequested?: boolean;
}

const {
  data: invitation,
  error,
  pending,
} = await useFetch<InvitationResponse>(
  `/api/invitations/${encodeURIComponent(token)}`,
  {
    credentials: "include",
  },
);

// useFetch's error is undefined on success, so check truthiness, not null
const invalid = computed(() => error.value?.statusCode === 404);
const fetchFailed = computed(
  () => !!error.value && error.value.statusCode !== 404,
);
if (error.value) {
  console.error("[invitation] failed to load invitation:", error.value);
}
const fetchErrorMessage = computed(() => {
  const e = error.value as any;
  return e?.data?.statusMessage || e?.statusMessage || e?.message || "";
});
const requesting = ref(false);
const requested = ref(false);

function onLogoClick() {
  navigateTo("/");
}

async function requestAccess() {
  requesting.value = true;
  const res = await acceptInvitation(token);
  requesting.value = false;

  if (!res.ok) {
    const json = await res.json();
    toast.add({
      title: "Unable to request access",
      description: json?.statusMessage || "Please try again later",
      color: "error",
      icon: "i-heroicons-exclamation-triangle",
    });
    return;
  }

  requested.value = true;
  toast.add({
    title: "Access requested",
    description: "The project owner has been notified.",
    color: "success",
  });
}

async function goToProject() {
  if (invitation.value?.authenticated && invitation.value.projectId) {
    await navigateTo(`/projects/${invitation.value.projectId}`);
  } else {
    await navigateTo("/projects");
  }
}
</script>
