<template>
  <div
    v-if="error"
    class="flex justify-center py-16"
  >
    <ErrorState
      :title="t('artworkDetail.error.title')"
      :text="t('artworkDetail.error.text')"
    >
      <template #action>
        <BaseButton @click="loadDetail">
          {{ t('common.retry') }}
        </BaseButton>
      </template>
    </ErrorState>
  </div>
  <div v-else-if="!isLoading && detail">
    <div
      class="flex flex-col md:flex-row"
    >
      <div class="flex-1 bg-neutral-700 min-h-[260px]" />
      <div
        class="md:w-[400px] p-6 flex flex-col gap-8"
      >
        <BreadcrumbList
          :items="[
            { label: t('artworkDetail.breadcrumbCatalogue'), to: { name: 'Explore' } },
            { label: t('artworkDetail.breadcrumbCurrent') },
          ]"
        />

        <div class="flex flex-col gap-3">
          <p class="text-heading-4">
            {{ authorsReadable }}
          </p>
          <h1 class="text-heading-1">
            {{ detail.attributes.title }}
          </h1>
        </div>

        <DetailSection
          :title="t('artworkDetail.aboutArtwork')"
        >
          <MetadataTable
            :items="metadataItems"
          />
        </DetailSection>

        <DetailSection
          v-if="license"
          :title="t('artworkDetail.license')"
        >
          <p>{{ license }}</p>
        </DetailSection>
      </div>
    </div>
    <div
      v-if="collections.length"
      class="container py-16"
    >
      <h2 class="text-heading-2 mb-4">
        {{ t('artworkDetail.partOfCollections', { count: collections.length }, collections.length) }}
      </h2>
      <div
        class="flex flex-col gap-4"
      >
        <ArtworkCollectionCard
          v-for="collection in collections"
          :key="collection.id"
          :collection="collection.attributes"
          layout="horizontal"
          @open="$router.push({
            name: 'CollectionDetail',
            params: { id: collection.id },
          })"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, watch, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDatePeriod } from '@metafori/shared';
import BreadcrumbList from '../../navigation/BreadcrumbList';
import DetailSection from '../../detail/DetailSection';
import MetadataTable, { type MetadataRecord } from '../../detail/MetadataTable';
import ArtworkCollectionCard from '../../cards/ArtworkCollectionCard';
import ErrorState from '../../molecules/ErrorState';
import BaseButton from '../../atoms/BaseButton';
import {
  type ArtworkDetail,
  type ArtworkDetailCollection,
  type ArtworkDetailResponse,
  type ArtworkMeasurement,
  type ResourceKey,
} from '../../../types/artwork';

const {
  id,
  getById,
  license = undefined,
} = defineProps<{
  id: string
  getById: (id: string) => Promise<ArtworkDetailResponse>
  license?: string
}>();

const { t } = useI18n();

const isLoading = ref(false);
const error = ref(false);
const detail = ref<ArtworkDetail | null>(null);
const linked = ref<ArtworkDetailResponse['included']>([]);

let requestId = 0;

const loadDetail = async () => {
  const currentRequestId = ++requestId;
  isLoading.value = true;
  error.value = false;
  try {
    const result = await getById(id);
    if (currentRequestId !== requestId) {
      return;
    }
    detail.value = result.data;
    linked.value = result.included;
  } catch {
    if (currentRequestId !== requestId) {
      return;
    }
    error.value = true;
  } finally {
    if (currentRequestId === requestId) {
      isLoading.value = false;
    }
  }
};

const formatMeasurements = (measurements: ArtworkMeasurement[]) => measurements
  .map((m) => `${m.type.label}: ${m.value} ${m.unit.label}`)
  .join(', ');

const metadataItems = computed<MetadataRecord[]>(() => {
  if (!detail.value) {
    return [];
  }
  const {
    creation_date: creationDate,
    dating,
    measurements,
    mediums,
    techniques,
    work_types: workTypes,
    acquisition_method: acquisitionMethod,
    acquisition_date: acquisitionDate,
  } = detail.value.attributes;
  return [
    {
      label: t('artworkDetail.metadata.creationDate'),
      value: formatDatePeriod(creationDate),
    },
    {
      label: t('artworkDetail.metadata.acquisitionDate'),
      value: formatDatePeriod(acquisitionDate),
    },
    {
      label: t('artworkDetail.metadata.dating'),
      value: dating ?? '',
    },
    {
      label: t('artworkDetail.metadata.measurements'),
      value: formatMeasurements(measurements),
    },
    {
      label: t('artworkDetail.metadata.workTypes'),
      groups: workTypes,
    },
    {
      label: t('artworkDetail.metadata.mediums'),
      groups: mediums,
    },
    {
      label: t('artworkDetail.metadata.techniques'),
      groups: techniques,
    },
    {
      label: t('artworkDetail.metadata.acquisitionMethod'),
      value: acquisitionMethod?.label,
    },
    {
      label: t('artworkDetail.metadata.locationOrigin'),
      value: '-',
    },
    {
      label: t('artworkDetail.metadata.inventoryNumber'),
      value: '-',
    },

  ];
});

watch(() => id, loadDetail, { immediate: true });

// Collections and authors
const getRelatedResource = (resource: ResourceKey) => {
  const { id, type } = resource;
  const match = linked.value.find((r) => r.id === id && r.type === type);
  return match;
};

const collections = computed(() => {
  const keys = detail.value?.relationships.collections.data ?? [];
  return keys.flatMap((rk): ArtworkDetailCollection[] => {
    const collection = getRelatedResource(rk);
    return collection?.type === 'collections' ? [collection] : [];
  });
});

const authorsReadable = computed(() => {
  const authors = detail.value?.relationships.authors.data;
  if (!authors) {
    return null;
  }
  const names = authors.flatMap((rk) => {
    const author = getRelatedResource(rk);
    return author?.type === 'artwork_authors' ? [author.attributes.label] : [];
  });
  return names.join(', ');
});
</script>
