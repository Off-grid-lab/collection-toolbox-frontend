<template>
  <div class="">
    <ExploreFilter
      v-model="filter"
      :highlight="highlight"
      :aggregations="aggregations"
      @search="handleSearch"
      @clear-search="handleClearSearch"
    />

    <div class="container pb-8">
      <div class="flex items-center justify-between mb-4 min-h-[75px] md:mb-8">
        <h2 class="text-heading-2">
          {{ artworkCountReadable }}
        </h2>
        <label
          class="flex items-center gap-4"
          for="orderby"
        >
          {{ t('explore.orderBy') }}
          <InputSelect
            id="orderby"
            v-model="orderBy"
            class="md:w-[180px]"
            :options="orderbyOptions"
          />
        </label>
      </div>
      <div
        v-if="error"
        class="flex justify-center py-16"
      >
        <ErrorState
          :title="t('explore.error.title')"
          :text="t('explore.error.text')"
        >
          <template #action>
            <BaseButton @click="loadItems">
              {{ t('common.retry') }}
            </BaseButton>
          </template>
        </ErrorState>
      </div>
      <div v-else>
        <MasonryWall
          :items="items"
          :column-width="300"
          :gap="16"
        >
          <template #default="{ item }">
            <ArtworkCard
              :thumbnail="item.attributes.thumbnail?.conversions?.thumb?.url"
              :thumbnail-width="item.attributes.thumbnail?.conversions?.thumb?.width"
              :thumbnail-height="item.attributes.thumbnail?.conversions?.thumb?.height"
              :title="item.attributes.title"
              :authors="formatAuthors(item.attributes.authors)"
              :date="item.attributes.creation_date"
              :to="{
                name: 'ArtworkDetail',
                params: { id: item.attributes.slug },
              }"
            />
          </template>
        </MasonryWall>
        <div class="flex flex-col items-center gap-8 mt-8">
          <div class="text-center text-label">
            {{ t('explore.shownCount', { shown: items.length, total }) }}
          </div>
          <BaseButton
            v-if="showLoadMore"
            variant="secondary"
            :disabled="isLoadingMore"
            @click="loadMore"
          >
            {{ t('explore.loadMore') }}
          </BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatAuthors } from '../../../misc/artwork';
import { MasonryWall } from '@yeger/vue-masonry-wall';
import ExploreFilter from '../../misc/ExploreFilter';

import {
  InputSelect,
  ArtworkCard,
  BaseButton,
  ErrorState,
} from '@metafori/components';

import {
  type Artwork,
  type ArtworkListResponse,
  type ArtworkListResponseMeta,
  type ArtworkAggregations,
  type ArtworkFilter,
} from '../../../types/artwork';

const {
  getList,
  getAggregations,
  highlight = undefined,
} = defineProps<{
  getList: (orderBy: string, page: number, filter: ArtworkFilter, query: string) => Promise<ArtworkListResponse>
  getAggregations: (filter: ArtworkFilter) => Promise<ArtworkAggregations>
  highlight?: 'filter' | 'search' | undefined
}>();

const { t } = useI18n();

// Search
const query = ref('');

// Filter
const filter = ref<ArtworkFilter>({});
const aggregations = ref<ArtworkAggregations>({});

let aggregationsRequestId = 0;

const loadAggregations = async () => {
  const currentRequestId = ++aggregationsRequestId;
  try {
    const result = await getAggregations(filter.value);
    if (currentRequestId === aggregationsRequestId) {
      aggregations.value = result;
    }
  } catch {
    // Keep the previous options; the list itself reports load errors
  }
};

// Items
const orderBy = ref('id');

const orderbyOptions = computed(() => [
  { label: t('explore.orderByOptions.newest'), value: '-creation_date' },
  { label: t('explore.orderByOptions.oldest'), value: 'creation_date' },
  { label: t('explore.orderByOptions.id'), value: 'id' },
  { label: t('explore.orderByOptions.title'), value: 'title' },
  { label: t('explore.orderByOptions.titleDescending'), value: '-title' },
]);

const items = ref<Artwork[]>([]);
const meta = ref<ArtworkListResponseMeta | null>(null);

const total = computed(() => meta.value?.total ?? 0);
const currentPage = computed(() => meta.value?.current_page ?? 1);
const error = ref(false);
const artworkCountReadable = computed(() => {
  if (!total.value) {
    return '';
  }
  return t('artwork.count', { count: total.value }, total.value);
});

const showLoadMore = computed(
  () => meta.value?.current_page !== meta.value?.last_page,
);
const isLoadingItems = ref(false);
const isLoadingMore = ref(false);

let requestId = 0;

const loadItems = async () => {
  const currentRequestId = ++requestId;
  error.value = false;
  isLoadingItems.value = true;
  // A new first page supersedes any in-flight load more request
  isLoadingMore.value = false;
  try {
    const result = await getList(orderBy.value, 1, filter.value, query.value);
    if (currentRequestId !== requestId) {
      return;
    }
    items.value = result.data;
    meta.value = result.meta;
  } catch {
    if (currentRequestId !== requestId) {
      return;
    }
    error.value = true;
  } finally {
    if (currentRequestId === requestId) {
      isLoadingItems.value = false;
    }
  }
};

const loadMore = async () => {
  if (isLoadingItems.value || isLoadingMore.value) {
    return;
  }
  const currentRequestId = ++requestId;
  const nextPage = currentPage.value + 1;
  isLoadingMore.value = true;
  try {
    const result = await getList(orderBy.value, nextPage, filter.value, query.value);
    if (currentRequestId !== requestId) {
      return;
    }
    items.value = [...items.value, ...result.data];
    meta.value = result.meta;
  } catch {
    if (currentRequestId !== requestId) {
      return;
    }
    error.value = true;
  } finally {
    if (currentRequestId === requestId) {
      isLoadingMore.value = false;
    }
  }
};

const handleSearch = (value: string) => {
  if (value === query.value) {
    return;
  }
  query.value = value;
  loadItems();
};

const handleClearSearch = () => {
  if (!query.value) {
    return;
  }
  query.value = '';
  loadItems();
};

watch(orderBy, loadItems);
watch(filter, () => {
  loadItems();
  loadAggregations();
});
loadItems();
loadAggregations();
</script>
