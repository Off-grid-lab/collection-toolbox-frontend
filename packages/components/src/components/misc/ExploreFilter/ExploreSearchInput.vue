<template>
  <div class="relative">
    <BaseIcon
      icon="magnifyingGlass"
      :size="32"
      class="absolute left-0 top-1 size-8 md:top-2 md:!size-12"
    />
    <input
      v-model="model"
      type="text"
      class="w-full text-current text-heading-1 border-b-2 placeholder:text-current pl-16 py-1 md:text-display-3"
      :class="[ focusClasses ]"
      :placeholder="t('exploreFilter.searchPlaceholder')"
    >
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import {
  BaseIcon,
  focusClasses,
} from '@metafori/components';

const { t } = useI18n();

const model = defineModel<string>();

defineEmits([
  'update:model-value',
  'change',
]);

</script>
