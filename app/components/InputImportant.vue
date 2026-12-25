<template>
  <div
    class="flex w-full gap-x-1 items-start"
    :class="{ 'flex-row-reverse': buttonPlacement === 'left' }"
  >
    <div class="w-full">
      <div v-if="editing" class="w-full">
        <UInput
          class="w-full"
          v-model="draftValue"
          :placeholder="placeholder || 'Insert value'"
          @keydown.enter="save"
        />
      </div>
      <div v-else class="w-full">
        <div
          class="wrap-break-word max-w-full whitespace-break-spaces py-1.5 text-sm stale-placeholder"
        >
          {{ value }}
          <span v-if="required" class="text-red-500">*</span>
        </div>
      </div>
    </div>
    <div>
      <UButton
        variant="ghost"
        class="h-8 w-8 p-1 rounded-full flex items-center justify-center"
        square
        :disabled="disabled"
        :loading="loading"
        :color="editing ? 'success' : 'neutral'"
        @click="toggleEdit"
      >
        <UIcon
          class="text-lg"
          :name="editing ? 'i-mdi-content-save-outline' : 'i-mdi-pencil'"
        />
      </UButton>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps({
  placeholder: String,
  value: {
    type: String,
    required: true,
  },
  disabled: {
    type: Boolean,
    required: false,
    default: false,
  },
  buttonPlacement: {
    type: String as PropType<"left" | "right">,
    required: false,
    default: "right",
  },
  loading: {
    type: Boolean,
    required: false,
    default: false,
  },
  required: {
    type: Boolean,
    required: false,
    default: false,
  },
  fullWidth: {
    type: Boolean,
    required: false,
    default: false,
  },
});
const value = computed(() => props.value);
const draftValue = ref<string>("");
const editing = ref(false);
const emit = defineEmits<{ edit: [string] }>();

function toggleEdit() {
  if (!editing.value) {
    editing.value = true;
  } else {
    save();
  }
}

function save() {
  if (!editing.value) return;
  emit("edit", draftValue.value);
  editing.value = false;
}

// when value changes, update draftValue
watch(
  value,
  (v: string) => {
    draftValue.value = v;
  },
  { immediate: true },
);

onMounted(() => (editing.value = false));
</script>
