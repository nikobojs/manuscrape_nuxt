<template>
  <div>
    <UCard class="w-full" v-if="project">
      <template #header>
        <CardHeader>Project settings</CardHeader>
      </template>
      <div class="grid grid-cols-1 gap-y-3 [&_label]:text-toned">
        <div>
          <label for="project-id" class="grow whitespace-nowrap"
            >Project name:</label
          >
          <InputImportant
            class="[&_.stale-placeholder]:text-muted"
            :disabled="!isOwner"
            :value="projectName || ''"
            @edit="
              (name: string) => {
                saveName(name);
              }
            "
          />
        </div>
        <div>
          <label for="project-id" class="grow whitespace-nowrap"
            >Project description:</label
          >
          <InputImportant
            class="[&_.stale-placeholder]:text-muted"
            :disabled="!isOwner"
            :value="projectDescription || ''"
            @edit="
              (desc: string) => {
                saveDescription(desc);
              }
            "
          />
        </div>
        <div class="flex justify-between items-baseline">
          <label>Observation author can delock own observations:</label>
          <USwitch
            :ui="{ base: 'cursor-pointer' }"
            id="author-can-delock"
            :model-value="authorCanDelockObservations"
            :disabled="loading || !isOwner"
            @update:model-value="
              (v: boolean) => setSwitch('authorCanDelockObservations', v)
            "
          />
        </div>
        <div class="flex justify-between items-baseline">
          <label>Owner can delock all observations:</label>
          <USwitch
            :ui="{ base: 'cursor-pointer' }"
            id="owner-can-delock"
            :model-value="ownerCanDelockObservations"
            :disabled="loading || !isOwner"
            @update:model-value="
              (v: boolean) => setSwitch('ownerCanDelockObservations', v)
            "
          />
        </div>
        <div class="flex justify-between items-baseline">
          <label>Contributors can see each others' observations</label>
          <USwitch
            :ui="{ base: 'cursor-pointer' }"
            id="enable-contributors-full-read-access"
            :model-value="contributorsCanReadAllObservations"
            :disabled="loading || !isOwner"
            @update:model-value="
              (v: boolean) => setSwitch('contributorsCanReadAllObservations', v)
            "
          />
        </div>
        <div class="flex justify-between items-baseline">
          <label>Contributors can read/write/delete exports</label>
          <USwitch
            :ui="{ base: 'cursor-pointer' }"
            id="enable-contributors-full-read-access"
            :model-value="contributorsCanExport"
            :disabled="
              loading || !isOwner || !contributorsCanReadAllObservations
            "
            @update:model-value="
              (v: boolean) => setSwitch('contributorsCanExport', v)
            "
          />
        </div>
        <div class="max-w-lg" v-if="project && !isOwner">
          <UAlert
            icon="i-heroicons-information-circle"
            title="As a collaborator, you cannot change these settings"
            color="info"
            variant="subtle"
          />
        </div>
        <span class="text-red-500 block mt-2 mb-2" v-if="error">{{
          error
        }}</span>
      </div>
    </UCard>
  </div>
</template>

<script lang="ts" setup>
const { hasRoles, refreshUser } = await useUser();
const { patchProject, getProjectById } = await useProjects();
const props = defineProps({
  project: {
    type: Object as PropType<FullProject>,
    required: true,
  },
});
const { report } = useSentry();
const loading = ref(false);
const projectName = ref("");
const projectDescription = ref("");
const authorCanDelockObservations = ref(false);
const ownerCanDelockObservations = ref(false);
const contributorsCanReadAllObservations = ref(false);
const contributorsCanExport = ref(false);
const emit = defineEmits<{ onProjectUpdated: [FullProject] }>();

type SwitchKey =
  | "authorCanDelockObservations"
  | "ownerCanDelockObservations"
  | "contributorsCanReadAllObservations"
  | "contributorsCanExport";

const switchRefs: Record<SwitchKey, Ref<boolean>> = {
  authorCanDelockObservations,
  ownerCanDelockObservations,
  contributorsCanReadAllObservations,
  contributorsCanExport,
};

// switches save immediately: optimistic update, reverted on save failure
async function setSwitch(key: SwitchKey, value: boolean) {
  const previous = switchRefs[key].value;
  switchRefs[key].value = value;

  error.value = "";
  loading.value = true;
  const saved = await updateProject(props.project.id, switchPatch());
  if (!saved) {
    switchRefs[key].value = previous;
  }
}

function switchPatch() {
  return {
    authorCanDelockObservations: authorCanDelockObservations.value,
    ownerCanDelockObservations: ownerCanDelockObservations.value,
    contributorsCanReadAllObservations:
      contributorsCanReadAllObservations.value,
    contributorsCanExport:
      contributorsCanExport.value && contributorsCanReadAllObservations.value,
  };
}

async function saveName(name: string) {
  error.value = "";
  loading.value = true;

  await updateProject(props.project.id, { name });
}

async function saveDescription(description: string) {
  error.value = "";
  loading.value = true;

  await updateProject(props.project.id, { description });
}

watch(contributorsCanReadAllObservations, (n, o) => {
  if (n === false && o === true && contributorsCanExport.value) {
    contributorsCanExport.value = false;
  }
});

watch(
  () => props.project,
  (p) => setProject(p),
  { immediate: true },
);

const toast = useToast();
const error = ref("");

async function updateProject(
  projectId: number | undefined,
  patch: Record<string, any>,
): Promise<boolean> {
  if (typeof projectId !== "number" || !isFinite(projectId)) {
    error.value = "You need to pick a project";
    return false;
  }

  try {
    const res = await patchProject(projectId, patch);
    if (res.status !== 204) {
      const errMsg = `patchProject api response returned ${res.status}`;
      console.error(errMsg);
      toast.add({
        title: "Server error :(",
        color: "error",
        description: `We're working to fix this as soon as possible`,
      });
      report("error", errMsg);
      return false;
    }

    // refresh user state, so getProjectById returns the project as saved
    // (the caller also gets the fresh project via the onProjectUpdated emit)
    await refreshUser();
    const newProject = getProjectById(projectId);
    if (newProject) {
      setProject(newProject);
      emit("onProjectUpdated", newProject);
    } else {
      console.warn("Unable to find new project!");
    }
    toast.add({
      title: "Project settings updated successfully",
      color: "success",
    });
    return true;
  } catch (err: any) {
    console.error(" caught error:", { err });
    const msg = getErrMsg(err);
    error.value = msg;
    toast.add({
      title: "Could not save settings",
      description: msg,
      color: "error",
      icon: "i-heroicons-exclamation-triangle",
    });
    return false;
  } finally {
    loading.value = false;
  }
}

async function setProject(_project: FullProject) {
  projectName.value = _project.name;
  projectDescription.value = _project.description || "";
  authorCanDelockObservations.value = _project.authorCanDelockObservations;
  ownerCanDelockObservations.value = _project.ownerCanDelockObservations;
  contributorsCanReadAllObservations.value =
    _project.contributorsCanReadAllObservations;
  contributorsCanExport.value = _project.contributorsCanExport;
}

const isOwner = computed(() => hasRoles(props.project.id, ["OWNER"]));
</script>
