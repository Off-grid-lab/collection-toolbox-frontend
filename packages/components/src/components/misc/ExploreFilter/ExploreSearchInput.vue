<template>
  <form
    role="search"
    class="flex items-center gap-4"
    @submit.prevent="handleSubmit"
  >
    <div class="relative flex-1 min-w-0">
      <BaseIcon
        icon="magnifyingGlass"
        :size="32"
        class="absolute left-0 top-1 size-8 md:top-2 md:!size-12"
      />
      <input
        v-model="query"
        type="text"
        class="w-full text-current text-heading-1 border-b-2 placeholder:text-current pl-16 py-1 md:text-display-3"
        :class="[ focusClasses ]"
        :placeholder="t('exploreFilter.searchPlaceholder')"
        @input="handleInput"
      >
      <BaseButton
        v-if="hasQuery"
        type="submit"
        variant="secondary"
        class="!hidden md:!flex absolute right-16 top-3"
      >
        <BaseIcon
          icon="keyReturn"
        />
        {{ t('exploreFilter.search') }}
      </BaseButton>
      <BaseButton
        v-if="hasQuery"
        type="submit"
        variant="secondary"
        class="!hidden md:!flex absolute right-2 top-3"
        @click="handleClear"
      >
        <BaseIcon
          icon="x"
        />
      </BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  BaseButton,
  BaseIcon,
  focusClasses,
} from '@metafori/components';

const { t } = useI18n();

const emit = defineEmits<{
  search: [query: string]
  clearSearch: []
}>();

const query = ref('');
const hasQuery = computed(() => query.value.trim().length > 0);

// An emptied input clears the active search, as there is no button to submit it
const handleInput = () => {
  if (!hasQuery.value) {
    emit('clearSearch');
  }
};

const handleClear = () => {
  query.value = '';
  emit('clearSearch');
};

const handleSubmit = () => {
  if (!hasQuery.value) {
    return;
  }
  emit('search', query.value.trim());
};
</script>
