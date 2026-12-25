<template>
  <div class="grid grid-cols-3 gap-6" v-if="isOwner && project">
    <SettingsProject
      class="col-span-2"
      :project="project"
      @on-project-updated="
        (p) => {
          emit('onProjectUpdated', p);
        }
      "
    />
    <div>
      <ProjectTagsWidget :project="project" />
    </div>
  </div>
</template>

<script lang="ts" setup>
defineProps({
  project: {
    type: Object as PropType<FullProject>,
    required: true,
  },
  isOwner: {
    type: Boolean,
    required: true,
  },
});

const emit = defineEmits<{ onProjectUpdated: [FullProject] }>();
</script>
