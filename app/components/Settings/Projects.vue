<template>
  <SettingsBox
    title="Project settings"
    description="These settings applies to the chosen project, potentially affecting all collaborators on the respective project."
  >
    <div>
      <p class="mb-2">Choose a project to show its settings:</p>
      <div class="mb-6">
        <ProjectDropdown
          :project="project"
          :setProject="
            async (p) => {
              project = p;
            }
          "
          classes="max-w-[350px] mr-3 h-7 w-[230px]"
        />
      </div>
      <SettingsProject
        :project="project"
        v-if="project"
        @on-project-updated="
          async (p) => {
            project = p;
            await refreshUser();
          }
        "
      />
    </div>
  </SettingsBox>
</template>

<script lang="ts" setup>
const { ensureUserFetched } = await useAuth();
await ensureUserFetched();
const { refreshUser } = await useUser();
const project = ref<FullProject | null>(null);
</script>
