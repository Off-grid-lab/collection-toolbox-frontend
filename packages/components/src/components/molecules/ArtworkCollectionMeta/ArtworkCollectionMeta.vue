<template>
  <ul class="flex flex-wrap items-center gap-y-1 gap-x-4 text-label text-text-tertiary">
    <li
      v-if="attributes.published_at"
      class="flex gap-1 items-center"
    >
      <BaseIcon icon="calendar" />
      {{ formatDateSingle(attributes.published_at, 'day') }}
    </li>
    <li
      v-if="attributes.author"
      class="flex gap-1 items-center"
    >
      <BaseIcon icon="user" />
      {{ attributes.author }}
    </li>
    <li
      class="flex gap-1 items-center"
    >
      <BaseIcon icon="image" />
      {{ t('artwork.count', { count: attributes.artworks_count }, attributes.artworks_count) }}
    </li>
    <!-- li
      v-if="attributes.datespan"
      class="flex gap-1 items-center"
    >
      <BaseIcon icon="arrowsHorizontal" />
      {{ formatDatePeriod(attributes.datespan) }}
    </li -->
  </ul>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n';
import BaseIcon from '../../atoms/BaseIcon';
import { type ArtworkCollectionAttributes } from '../../../types/artwork';
import { formatDateSingle } from '@metafori/shared';

const {
  attributes,
} = defineProps<{
  attributes: ArtworkCollectionAttributes
}>();

const { t } = useI18n();
</script>
