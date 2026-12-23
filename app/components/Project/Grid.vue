<template>
  <div>
    <div
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5 md:gap-6 lg:gap-9"
    >
      <div v-for="p in shownProjects">
        <a
          :disabled="navigating"
          @click="onCardClick"
          :href="`/projects/${p.id}`"
          class="shadow-xl block bg-slate-800/80 rounded-lg p-3 relative group cursor-pointer transition-all hover:bg-slate-700"
        >
          <div class="absolute right-3">
            <UDropdownMenu :items="getProjectMenu(p)">
              <UButton
                icon="i-mdi-dots-vertical"
                variant="link"
                color="neutral"
                class="p-0 text-lg"
                :ui="{ base: 'rounded-full' }"
              />
            </UDropdownMenu>
          </div>
          <UTooltip>
            <h4
              class="text-md font-semibold whitespace-nowrap text-ellipsis max-w-[calc(100%-23px)] overflow-hidden mb-1.5"
            >
              {{ p.name }}
            </h4>
            <template #content>
              {{ p.name }}
            </template>
          </UTooltip>
          <div
            class="grid grid-cols-2 [&>label]:select-none [&>label]:pointer-events-none gap-y-1 text-muted text-sm"
          >
            <label>Description</label>
            <UTooltip :disabled="!p.description">
              <p class="w-full overflow-hidden text-ellipsis whitespace-nowrap">
                {{ p.description ?? "No description" }}
              </p>
              <template #content>
                <div class="*:max-w-sm *:whitespace-break-spaces">
                  <p>{{ p.description }}</p>
                </div>
              </template>
            </UTooltip>
            <label>Observations</label>
            <p>{{ p.observationCount }}</p>
            <label>Parameters</label>
            <div class="flex align-middle gap-x-2">
              <p>{{ p.fields.length }}</p>
              <UTooltip>
                <template #content>
                  <div>
                    <p
                      class="max-w-xs wrap-break-word whitespace-normal mb-1.5"
                      v-for="f in sortFieldsByIndex(p.fields)"
                    >
                      <span class="font-bold"
                        >{{ getFieldLabel(f.type) }}:</span
                      >
                      {{ f.label }}
                    </p>
                  </div>
                </template>
                <UIcon class="text-xl" name="i-heroicons-information-circle" />
              </UTooltip>
            </div>
            <label>Role</label>
            <div>{{ getPrettyRole(p.id, projectAccess) }}</div>
            <label>Created at</label>
            <p>{{ prettyDate(p.createdAt) }}</p>
          </div>
        </a>
      </div>
    </div>
    <div v-if="projects.length > pageSize" class="mt-12">
      <div class="flex justify-center">
        <UPagination
          variant="ghost"
          :items-per-page="pageSize"
          v-model:page="page"
          :total="projects.length"
          active-variant="soft"
          active-color="secondary"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from "@nuxt/ui";
import { ProjectDuplicationModal, ConfirmModal } from "#components";

const pageSize = 9;
const { params } = useRoute();
const { refreshUser, projectAccess, hasRoles } = await useUser();
const { projects, deleteProject } = await useProjects(params);
const overlay = useOverlay();
const toast = useToast();
const page = ref(1);
const dupliModal = overlay.create(ProjectDuplicationModal);
const navigating = ref(false);
const shownProjects = computed(() => {
  return projects.value.slice(
    (page.value - 1) * pageSize,
    (page.value - 1) * pageSize + pageSize,
  );
});

const confirmModal = overlay.create(
  h(
    ConfirmModal,
    h(
      "p",
      { class: "text-error" },
      "Are you sure? This will delete your project permanently, including access for all collaborators.",
    ),
  ),
  { props: { title: "Confirm deletion" } },
);

function onCardClick() {
  navigating.value = true;
}

function getProjectMenu(p: FullProject): DropdownMenuItem[][] {
  const fieldMenu: DropdownMenuItem[][] = [
    [
      {
        label: "Open",
        to: `/projects/${p.id}`,
        icon: "i-heroicons:arrow-top-right-on-square",
      },
    ],
  ];

  if (hasRoles(p.id, ["OWNER"])) {
    fieldMenu[0]!.push({
      label: "Duplicate",
      icon: "i-mdi:content-duplicate",
      onSelect: () => {
        dupliModal.open({
          open: true,
          project: p,
          "onProject-duplicated": async () => {
            toast.add({
              title: "Project duplicated successfully",
              color: "success",
              icon: "i-heroicons-check",
            });
            dupliModal.close();
            await refreshUser();
          },
        });
      },
    });
    fieldMenu[0]!.push({
      label: "Close project",
      color: "error",
      icon: "i-mdi-trash-outline",
      onSelect: () => {
        // TODO: open confirm modal and actually delete project
        confirmModal.open({
          onConfirm: async () => {
            await deleteProject(p.id);
            toast.add({
              title: "Succesfully deleted the project",
              color: "success",
              icon: "i-mdi-check",
            });
          },
        });
      },
    });
  }
  return fieldMenu;
}
</script>
