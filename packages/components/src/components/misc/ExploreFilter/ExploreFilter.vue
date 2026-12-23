<template>
  <div
    class="mb-8 md:mb-16"
  >
    <div
      class="py-6 mb-8 border-b-2 border-border-default"
      :class="{
        'bg-primary-500': highlight === 'filter'
      }"
    >
      <div class="container">
        <ExploreSearchInput
          class="mb-10"
          :class="{
            'text-primary-500': highlight === 'search',
          }"
          @search="emit('search', $event)"
          @clear-search="emit('clearSearch')"
        />
        <BaseButton
          variant="secondary"
          class="md:hidden"
          block
          :aria-expanded="filtersOpen"
          aria-controls="explore-filter-groups"
          @click="filtersOpen = !filtersOpen"
        >
          {{ t('exploreFilter.toggle') }}
        </BaseButton>
        <div
          id="explore-filter-groups"
          class="md:block"
          :class="{ hidden: !filtersOpen, 'mt-4 md:mt-0': filtersOpen }"
        >
          <h2 class="mb-2 text-label text-text-tertiary">
            {{ t('exploreFilter.filterResults') }}
          </h2>
          <div class="flex flex-col gap-2 md:flex-row md:flex-wrap md:gap-4">
            <InputMultiselect
              v-for="filterGroup in filterGroups"
              :key="filterGroup.key"
              :model-value="filter[filterGroup.key] ?? []"
              :options="filterGroup.options"
              :label="t(filterGroup.labelKey)"
              class="flex-1 md:min-w-[200px]"
              @update:model-value="setGroupValues(filterGroup.key, $event)"
            />
          </div>
        </div>
      </div>
    </div>
    <div
      v-if="appliedFilters.length"
      class="container flex flex-col justify-between gap-3 md:flex-row"
    >
      <div
        class="flex flex-col gap-3 md:flex-row md:items-center"
      >
        <h3 class="label text-text-tertiary">
          {{ t('exploreFilter.appliedFilters') }}
        </h3>

        <div class="flex flex-wrap gap-2">
          <AppliedFilterChip
            v-for="applied in appliedFilters"
            :key="`${applied.filterKey}-${applied.value}`"
            :label="applied.filterLabel"
            :value="applied.valueLabel"
            @clear="applied.clear()"
          />
        </div>
      </div>
      <div>
        <BaseButton
          variant="secondary"
          @click="clearAllFilters"
        >
          {{ t('exploreFilter.clearAll') }}
        </BaseButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';

import {
  InputMultiselect,
  BaseButton,
  AppliedFilterChip,
} from '@metafori/components';
import ExploreSearchInput from './ExploreSearchInput.vue';
import type { ArtworkAggregations, ArtworkFilter } from '../../../types/artwork';

const {
  highlight = undefined,
  aggregations = {},
} = defineProps<{
  highlight?: 'filter' | 'search' | undefined
  aggregations?: ArtworkAggregations
}>();

const filter = defineModel<ArtworkFilter>({ default: () => ({}) });

const { t } = useI18n();

const emit = defineEmits<{
  search: [query: string]
  clearSearch: []
}>();

// Filter groups are collapsed behind a toggle on mobile, always visible from `md` up
const filtersOpen = ref(false);

// Keys match the aggregation fields returned by the API
const FILTER_GROUPS = [
  { key: 'author.label', labelKey: 'exploreFilter.groups.author' },
  { key: 'work_types', labelKey: 'exploreFilter.groups.artType' },
  { key: 'techniques', labelKey: 'exploreFilter.groups.technique' },
  { key: 'mediums', labelKey: 'exploreFilter.groups.material' },
];

const filterGroups = computed(() => FILTER_GROUPS.map((group) => ({
  ...group,
  options: (aggregations[group.key] ?? []).map(({ value, label }) => ({ value, label })),
})));

// Always replace the object, so watchers in the parent fire without `deep`
const setGroupValues = (key: string, values: string[]) => {
  filter.value = { ...filter.value, [key]: values };
};

// Built from the selected values, since a selected option can drop out of narrowed aggregations
const appliedFilters = computed(() => filterGroups.value.flatMap((group) => (filter.value[group.key] ?? [])
  .map((value) => ({
    filterKey: group.key,
    value,
    filterLabel: t(group.labelKey),
    valueLabel: group.options.find((option) => option.value === value)?.label ?? value,
    clear: () => setGroupValues(group.key, (filter.value[group.key] ?? []).filter((v) => v !== value)),
  }))));

function clearAllFilters() {
  filter.value = {};
}

</script>
