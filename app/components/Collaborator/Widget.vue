<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between w-full">
        <CardHeader>
          Collaborators
          <UTooltip class="ml-2" :ui="{ content: 'p-2 text-xs' }">
            <template #content>
              <div class="flex flex-col gap-y-1.5 *:max-w-sm">
                <p class="mb-3 whitespace-normal wrap-break-word">
                  Create an invite link and share it with people you want to
                  collaborate with, using your preferred means of
                  communication.
                </p>
                <p class="mb-3 whitespace-normal wrap-break-word">
                  Anyone opening the link can request access. You then decide
                  whether to accept or reject the request.
                </p>
                <p class="whitespace-normal wrap-break-word">
                  Invite links are stored securely (hashed) and can neither be
                  retrieved nor forged by anyone, including the server
                  maintainers. If you lose the link, create a new one.
                </p>
              </div>
            </template>
            <UIcon class="text-lg" name="i-heroicons-information-circle" />
          </UTooltip>
        </CardHeader>
      </div>
    </template>

    <div class="flex flex-col gap-2 mb-6">
      <template v-if="inviteUrl">
        <p class="text-sm text-muted">
          Share this link with the people you want to collaborate with. It
          expires {{ prettyDate(inviteLinkExpiresAt) }}.
        </p>
        <div class="flex gap-2">
          <UInput class="flex-1" readonly :model-value="inviteUrl" />
          <UButton
            variant="outline"
            color="info"
            icon="i-heroicons-clipboard"
            @click="copyInviteUrl"
            >Copy</UButton
          >
        </div>
      </template>
      <template v-else-if="inviteLink?.active">
        <p class="text-sm text-muted">
          An invite link is active until {{ prettyDate(inviteLink.expiresAt) }}.
          It was created in another session and cannot be retrieved again.
        </p>
      </template>
      <template v-else>
        <p class="text-sm text-muted">
          No invite link is active. Create one to start inviting
          collaborators.
        </p>
      </template>

      <div class="flex flex-wrap items-center gap-2">
        <USelectMenu
          v-model="expiresInDays"
          :items="expiryOptions"
          value-key="value"
          label-key="label"
          class="w-40"
        />
        <UButton
          variant="outline"
          color="info"
          icon="i-heroicons-link"
          :loading="creatingLink"
          @click="handleCreateLink"
        >
          {{ inviteLink?.active ? "Create new link" : "Create invite link" }}
        </UButton>
        <UButton
          v-if="inviteLink?.active"
          variant="outline"
          color="error"
          icon="i-heroicons-x-mark"
          @click="handleRevokeLink"
          >Revoke</UButton
        >
      </div>
    </div>

    <div v-if="pendingRequests.length > 0" class="mb-6">
      <h4 class="font-medium mb-2">Access requests</h4>
      <div
        v-for="request in pendingRequests"
        :key="request.id"
        class="flex flex-wrap items-center gap-2 py-1 border-b border-default last:border-b-0"
      >
        <span class="font-medium">
          {{ request.user_name || "Deleted user" }}
        </span>
        <span class="text-sm text-muted">
          requested {{ prettyDate(request.createdAt) }}
        </span>
        <span class="flex-1" />
        <UButton
          size="sm"
          color="success"
          variant="outline"
          @click="() => handleRequest(request, true)"
          >Accept</UButton
        >
        <UButton
          size="sm"
          color="error"
          variant="outline"
          @click="() => handleRequest(request, false)"
          >Reject</UButton
        >
      </div>
    </div>

    <CollaboratorList
      :project="project"
      :collaborators="collaborators"
      :loading="collaboratorsLoading"
      :on-edit-alias="beginEditAlias"
    />
  </UCard>
  <CollaboratorAliasModal
    v-if="activeCollaborator"
    :open="openAliasModal"
    @close="onAliasModalClose"
    :project="project"
    :collaborator="activeCollaborator"
  />
</template>

<script setup lang="ts">
const props = defineProps({
  project: requireProjectProp,
});

const toast = useToast();
const openAliasModal = ref(false);
const activeCollaborator = ref<Collaborator | null>(null);

const expiryOptions = [
  { label: "1 day", value: 1 },
  { label: "7 days", value: 7 },
  { label: "30 days", value: 30 },
];
const expiresInDays = ref(7);
const creatingLink = ref(false);
const inviteUrl = ref("");
const inviteLinkExpiresAt = ref<Date | string | null>(null);

const { params } = useRoute();
const {
  createInviteLink,
  revokeInviteLink,
  confirmAccessRequest,
  rejectAccessRequest,
} = await useProjects(params);

const {
  data: collaboratorsResponse,
  pending: collaboratorsLoading,
  refresh: collaboratorsRefresh,
} = await useFetch<{
  collaborators: Collaborator[];
  pendingRequests: PendingAccessRequest[];
}>(() => `/api/projects/${props.project.id}/collaborators`, {
  watch: [props.project],
  method: "GET",
  immediate: true,
  server: true,
  credentials: "include",
  onResponse: async (context) => {
    if (context.response.status === 401) {
      await navigateTo("/login", { replace: true });
    }
  },
  onResponseError: async (context) => {
    if (context.response.status === 401) {
      await navigateTo("/login", { replace: true });
    }
  },
});

const {
  data: inviteLink,
  refresh: inviteLinkRefresh,
} = await useFetch<{
  active: boolean;
  expiresAt: Date | string | null;
}>(() => `/api/projects/${props.project.id}/invite-link`, {
  watch: [props.project],
  method: "GET",
  immediate: true,
  server: true,
  credentials: "include",
});

const collaborators = computed<Collaborator[]>(() => {
  return collaboratorsResponse.value?.collaborators || [];
});

const pendingRequests = computed<PendingAccessRequest[]>(() => {
  return collaboratorsResponse.value?.pendingRequests || [];
});

function beginEditAlias(collaborator: Collaborator) {
  activeCollaborator.value = collaborator;
  openAliasModal.value = true;
}

function onAliasModalClose() {
  openAliasModal.value = false;
}

async function handleCreateLink() {
  creatingLink.value = true;
  const res = await createInviteLink(
    props.project.id,
    expiresInDays.value as 1 | 7 | 30,
  );
  creatingLink.value = false;

  if (!res.ok) {
    toastError(await res.json());
    return;
  }

  const json = await res.json();
  inviteUrl.value = `${window.location.origin}/invitation/${encodeURIComponent(json.token)}`;
  inviteLinkExpiresAt.value = json.expiresAt;
  await inviteLinkRefresh();
}

async function handleRevokeLink() {
  const res = await revokeInviteLink(props.project.id);
  if (!res.ok) {
    toastError(await res.json());
    return;
  }
  inviteUrl.value = "";
  inviteLinkExpiresAt.value = null;
  await inviteLinkRefresh();
}

async function copyInviteUrl() {
  await navigator.clipboard.writeText(inviteUrl.value);
  toast.add({ title: "Link copied to clipboard" });
}

async function handleRequest(request: PendingAccessRequest, accept: boolean) {
  const res = accept
    ? await confirmAccessRequest(props.project.id, request.id)
    : await rejectAccessRequest(props.project.id, request.id);

  if (!res.ok) {
    toastError(await res.json());
    return;
  }

  toast.add({
    title: accept ? "Collaborator added" : "Request rejected",
    color: "success",
  });
  await collaboratorsRefresh();
}

function toastError(json: any) {
  toast.add({
    title: "Error",
    description: getErrMsg(json),
    color: "error",
    icon: "i-heroicons-exclamation-triangle",
  });
}
</script>
