<template>
  <UContainer>
    <BackButton href="/projects"> Go to projects </BackButton>
  </UContainer>
  <UContainer v-if="project">
    <div class="flex items-center gap-2">
      <div class="text-2xl">
        {{ project.name }}
      </div>
      <UButton
        variant="ghost"
        color="neutral"
        square
        icon="i-mdi-information-outline"
        @click="openDescriptionModal = true"
        class="h-6 w-6 rounded-full flex justify-center items-center"
      />
    </div>

    <UTabs
      v-model="activeTab"
      color="neutral"
      variant="link"
      :items="tabItems"
      class="w-full mt-6"
      :ui="{ content: 'pt-6', trigger: 'cursor-pointer' }"
      size="xl"
    >
      <template #observations>
        <ProjectTabObservations :project="project" />
      </template>
      <template #data-description>
        <ProjectTabDataDescription />
      </template>
      <template #project-parameters>
        <ProjectTabProjectParameters
          :project="project"
          :is-owner="!!isOwner"
          @on-project-updated="onProjectUpdated"
        />
      </template>
      <template #collaboration>
        <ProjectTabCollaboration :project="project" :is-owner="!!isOwner" />
      </template>
      <template #export>
        <ProjectTabExport :project="project" :is-owner="!!isOwner" />
      </template>
      <template #settings>
        <ProjectTabSettings
          :project="project"
          :is-owner="!!isOwner"
          @on-project-updated="onProjectUpdated"
        />
      </template>
    </UTabs>

    <ProjectDescriptionModal
      :open="openDescriptionModal"
      :project="project"
      :isOwner="!!isOwner"
      @close="() => (openDescriptionModal = false)"
      @save="saveDescription"
    />
  </UContainer>
</template>

<script lang="ts" setup>
import type { TabsItem } from "@nuxt/ui";
import ProjectDescriptionModal from "~/components/Project/DescriptionModal.vue";

definePageMeta({ middleware: "auth" });

const { ensureUserFetched, refreshUser } = await useAuth();
await ensureUserFetched();
const route = useRoute();
const router = useRouter();
const { params } = route;
const { project, isOwner, patchProject } = await useProjects(params);
const toast = useToast();
const { isElectron } = useDevice();

// tabs are reflected in the ?tab= query parameter, so that the active tab
// survives refreshes and can be linked to. Query parameters cannot collide
// with the file-based routes used by the electron client (e.g. /parameters).
const tabItems: TabsItem[] = [
  {
    label: "Observation list",
    slot: "observations",
    value: "observations",
  },
  {
    label: "Data description",
    slot: "data-description",
    value: "data-description",
  },
  {
    label: "Parameters",
    slot: "project-parameters",
    value: "parameters",
  },
  {
    label: "Collaboration",
    slot: "collaboration",
    value: "collaboration",
  },
  {
    label: "Export",
    slot: "export",
    value: "export",
  },
  {
    label: "Settings",
    slot: "settings",
    value: "settings",
    icon: "i-mdi-settings-outline",
    // push the settings tab to the right edge of the tab list
    ui: {
      trigger: "ml-auto",
      leadingIcon: "h-6 w-6",
    },
  },
];

const defaultTab = "observations";
const activeTab = computed({
  get: () => {
    const tab = route.query.tab;
    return typeof tab === "string" && tabItems.some((t) => t.value === tab)
      ? tab
      : defaultTab;
  },
  set: (tab: string) => router.replace({ query: { ...route.query, tab } }),
});

async function onProjectUpdated(_project: FullProject) {
  await refreshUser();
  if (isElectron.value && project.value?.id) {
    window.electronAPI?.projectUpdated?.(project.value?.id);
  }
}

const openDescriptionModal = ref(false);

if (!project.value) {
  toast.add({
    title: "Access denied",
    description: "You don't have access to this project",
    color: "warning",
    icon: "i-heroicons-exclamation-triangle",
  });
  navigateTo("/");
}

async function saveDescription(description: string) {
  if (!project.value?.id) return;

  try {
    const response = await patchProject(project.value.id, { description });
    if (response.ok) {
      toast.add({
        title: "Description updated",
        icon: "i-heroicons-check",
        color: "success",
      });
      openDescriptionModal.value = false;
    } else {
      throw new Error("Failed to update description");
    }
  } catch (error) {
    toast.add({
      title: "Failed to update description",
      description: error instanceof Error ? error.message : "Unknown error",
      color: "error",
      icon: "i-heroicons-exclamation-triangle",
    });
  }
}
</script>
