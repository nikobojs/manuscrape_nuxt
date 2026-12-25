<template>
  <div>
    <ObservationListWidget
      v-if="project"
      :project="project"
      :show-create-button="true"
      @on-project-updated="
        () => {
          refreshObservations();
        }
      "
    />
  </div>
</template>

<script lang="ts" setup>
const props = defineProps({
  project: {
    type: Object as PropType<FullProject>,
    required: true,
  },
});

const project = toRef(props, "project");
const { refreshObservations } = await useObservations(project, undefined);
const nuxtApp = useNuxtApp();
onMounted(() => {
  const isSSr = nuxtApp.isHydrating && nuxtApp.payload.serverRendered;
  if (!isSSr) {
    refreshObservations();
  }
});
</script>
