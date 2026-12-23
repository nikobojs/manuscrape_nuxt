<template>
  <UModal
    :open="open"
    @update:open="
      (value) => {
        if (!value) emit('close');
      }
    "
  >
    <template #content>
      <UCard>
        <template #header>
          <CardHeader>{{ title }}</CardHeader>
        </template>
        <slot />
        <div class="text-red-500 mt-4" v-if="errorMsg">{{ errorMsg }}</div>
        <div class="flex justify-end gap-x-2 mt-6">
          <UButton color="error" variant="subtle" @click="onConfirm"
            >Confirm</UButton
          >
          <UButton variant="subtle" color="neutral" @click="onCancel"
            >Cancel</UButton
          >
        </div>
      </UCard>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
const props = defineProps({
  ...requireModalProps,
  title: {
    type: String,
    required: true,
  },
});

const emit = defineEmits<{
  close: [];
  confirm: [];
}>();

const errorMsg = ref<null | string>(null);

async function onConfirm() {
  try {
    emit("confirm");
    emit("close");
  } catch (err) {
    errorMsg.value = getErrMsg(err);
  }
}

async function onCancel() {
  emit("close");
}
</script>
