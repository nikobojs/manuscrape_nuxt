<template>
  <div>
    <UAlert
      v-if="project && !isOwner"
      icon="i-heroicons-lock-closed"
      color="warning"
      variant="soft"
      title="Read-only view"
      description="Only project owners can modify parameters, since they define the shape of every observation in the project. You can review them here, but not change them."
      class="mb-6"
    />
    <div>
      <ProjectParametersWidget
        v-if="project"
        :project="project"
        :on-project-updated="onProjectUpdated"
      />
    </div>
    <div class="grid grid-cols-1 gap-6 mt-6" v-if="isOwner && project">
      <div class="col-span-1">
        <ProjectDynamicFieldWidget :project="project" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
const props = defineProps({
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

function onProjectUpdated() {
  if (props.project) {
    emit("onProjectUpdated", props.project);
  }
}
</script>
