<template>
  <div>
    <CollaboratorWidget v-if="isOwner && project" :project="project" />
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
