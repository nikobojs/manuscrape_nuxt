<template>
  <UContainer>
    <UPageHeader class="mb-9">
      <div v-if="hasProjects" class="flex items-center justify-between">
        <div class="flex gap-x-1">
          <p class="text-xl text-toned">Active projects</p>
          <UTooltip>
            <UIcon class="text-xl" name="i-heroicons-information-circle" />
            <template #content>
              Shows a list with all the projects you have access to. Click on a
              project to open it.
            </template>
          </UTooltip>
        </div>
        <UButton variant="outline" icon="i-mdi-plus">Create project</UButton>
      </div>
      <div v-else class="flex items-center justify-between">
        <p class="text-xl text-toned">Create first project</p>
        <div></div>
      </div>
    </UPageHeader>
    <div>
      <Transition name="fade">
        <div v-if="hasProjects">
          <ProjectGrid />
        </div>
      </Transition>
      <Transition name="fade">
        <div v-if="!hasProjects">
          <ProjectCreateWidget :onClose="onCreateWidgetClose" />
        </div>
      </Transition>
    </div>
  </UContainer>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: "auth" });
const { ensureUserFetched } = await useAuth();
await ensureUserFetched();
const { params } = useRoute();
const { refreshUser } = await useUser();
const { projects } = await useProjects(params);
const hasProjects = computed(() => !!projects?.value?.length);

function onCreateWidgetClose() {
  console.log("hello");
}
</script>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
