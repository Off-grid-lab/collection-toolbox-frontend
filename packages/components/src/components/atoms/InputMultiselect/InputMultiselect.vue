<template>
  <div
    ref="containerRef"
    class="relative"
    @keydown.esc="handleEscape"
  >
    <button
      :id="id"
      ref="triggerRef"
      type="button"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      class="w-full flex items-center gap-2 rounded-lg bg-neutral-0 border border-neutral-300 px-3 py-2 text-label text-left cursor-pointer"
      :class="[focusClasses, {
        // Disabled
        [disabledClasses]: disabled,
        'hover:border-primary-500': !disabled,
      }]"
      :disabled="disabled"
      @click="toggle"
    >
      <span
        v-if="model.length"
        class="w-5 h-5 text-label-sm rounded-full bg-neutral-900 text-white flex items-center justify-center"
      >
        {{ model.length }}
      </span>
      <span class="truncate">
        {{ label ?? t('multiselect.label') }}
      </span>
      <BaseIcon
        icon="caretDown"
        :size="16"
        class="shrink-0 ml-auto"
      />
    </button>
    <div
      v-if="isOpen"
      class="absolute z-10 mt-1 w-full min-w-[240px] rounded-lg border border-neutral-300 bg-neutral-0 shadow-lg"
    >
      <div class="p-2 border-b border-neutral-200">
        <InputText
          v-model="query"
          type="search"
          icon="magnifyingGlass"
          :placeholder="t('multiselect.searchPlaceholder')"
        />
      </div>
      <div class="max-h-60 overflow-y-auto">
        <InputCheckbox
          v-for="option in filteredOptions"
          :key="option.value"
          :model-value="model.includes(option.value)"
          :label="option.label"
          @update:model-value="toggleOption(option.value, $event ?? false)"
        />
        <div
          v-if="filteredOptions.length === 0"
          class="px-4 py-2 text-sm text-neutral-400"
        >
          {{ t('multiselect.noResults') }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { focusClasses, disabledClasses } from '../../../misc/reusableCss';
import BaseIcon from '../BaseIcon';
import InputText from '../InputText';
import { InputCheckbox } from '../InputCheckbox';

export type MultiselectOption = {
  value: string
  label: string
  disabled?: boolean
};

const {
  options,
  id = undefined,
  disabled = false,
  label = undefined,
} = defineProps<{
  options: MultiselectOption[]
  id?: string
  disabled?: boolean
  label?: string
}>();

const { t } = useI18n();

const model = defineModel<string[]>({ default: () => [] });

const isOpen = ref(false);
const query = ref('');
const containerRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);

// Options
const filteredOptions = computed(() => {
  const normalizedQuery = query.value.trim().toLowerCase();
  if (!normalizedQuery) {
    return options;
  }
  return options.filter((option) => option.label.toLowerCase().includes(normalizedQuery));
});

function toggleOption(value: string, checked: boolean) {
  if (checked) {
    model.value = [...model.value, value];
  } else {
    model.value = model.value.filter((v) => v !== value);
  }
}

// Dropdown toggle
function toggle() {
  if (disabled) {
    return;
  }
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    query.value = '';
  }
}

function close() {
  isOpen.value = false;
}

function handleEscape() {
  if (!isOpen.value) {
    return;
  }
  close();
  triggerRef.value?.focus();
}

function handleOutsideClick(event: MouseEvent) {
  if (containerRef.value && !containerRef.value.contains(event.target as Node)) {
    close();
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideClick);
});

onUnmounted(() => {
  document.removeEventListener('mousedown', handleOutsideClick);
});

defineExpose({ close, isOpen });
</script>
