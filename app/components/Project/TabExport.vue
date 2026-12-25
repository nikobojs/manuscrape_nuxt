<template>
  <div
    class="grid grid-cols-1 gap-6"
    v-if="project && (isOwner || project.contributorsCanExport)"
  >
    <div>
      <ProjectExportWidget :project="project" />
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
</script>
