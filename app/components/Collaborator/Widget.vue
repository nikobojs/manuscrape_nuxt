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
                  If invited email is already registered on manuscrape, they
                  will receive access instantly.
                </p>
                <p class="mb-3 whitespace-normal wrap-break-word">
                  If not, they will get access once they sign up on manuscrape
                  with that email. In that case, the invitation expire after one
                  week.
                </p>
                <p class="whitespace-normal wrap-break-word">
                  Manuscrape stores invitations by using one-way encryption on
                  the emails. (aka. hashing). This prevents you from seeing the
                  invited email, however, it makes the invitation system more
                  complaint with GDPR.
                </p>
              </div>
            </template>
            <UIcon class="text-lg" name="i-heroicons-information-circle" />
          </UTooltip>
        </CardHeader>
      </div>
    </template>
    <div class="flex gap-4">
      <UInput type="email" v-model="email" placeholder="Enter email" />
      <UButton
        variant="outline"
        color="info"
        icon="i-heroicons-user-plus"
        :disabled="!validEmail"
        @click="onSubmit"
        >Add contributor</UButton
      >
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
const email = ref("");
const openAliasModal = ref(false);
const activeCollaborator = ref<Collaborator | null>(null);
const validEmail = computed(() => {
  return isEmail(email.value);
});

const { params } = useRoute();
const { addCollaborator } = await useProjects(params);

const {
  data: collaboratorsResponse,
  pending: collaboratorsLoading,
  refresh: collaboratorsRefresh,
} = await useFetch<{ collaborators: Collaborator[] }>(
  () => `/api/projects/${props.project.id}/collaborators`,
  {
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
  },
);

const collaborators = computed<Collaborator[]>(() => {
  return collaboratorsResponse.value?.collaborators || [];
});

function beginEditAlias(collaborator: Collaborator) {
  activeCollaborator.value = collaborator;
  openAliasModal.value = true;
}

function onAliasModalClose() {
  openAliasModal.value = false;
}

async function onSubmit() {
  if (!validEmail.value) {
    toast.add({
      title: "Invalid email",
      color: "error",
      icon: "i-heroicons-exclamation-triangle",
    });
    return;
  }

  await addCollaborator(props.project?.id, email.value)
    .then(async (res: Response) => {
      if ([201, 202].includes(res.status)) {
        const msg =
          res.status === 202
            ? "Collaborator has been added!"
            : "Invitation has been created, and is valid for 7 days.";

        toast.add({
          title: "Success!",
          description: msg,
          color: "success",
        });

        await collaboratorsRefresh();
      } else {
        throw res;
      }
    })
    .catch(async (res: Response) => {
      const json = await res.json();
      const msg = getErrMsg(json);
      toast.add({
        title: "Error",
        description: msg,
        color: "error",
        icon: "i-heroicons-exclamation-triangle",
      });
    });
}
</script>
