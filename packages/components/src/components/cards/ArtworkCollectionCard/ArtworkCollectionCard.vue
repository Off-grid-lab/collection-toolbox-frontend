<template>
  <div
    class="flex flex-col gap-4"
    :class="{
      'md:flex-row': layout === 'horizontal',
      'border border-neutral-300 rounded-lg p-3 md:p-4': !borderless
    }"
  >
    <ArtworkCollectionThumbnailGrid
      v-if="images.length > 1"
      :images="images"
      :title="collection.title"
      :class="{
        'h-[213px]': layout === 'vertical',
        'md:min-w-[300px] md:w-[300px]': layout === 'horizontal'
      }"
    />
    <ArtworkCollectionThumbnail
      v-else-if="firstImage"
      :src="firstImage"
      :title="collection.title"
      :class="{
        'h-[213px]': layout === 'vertical',
        'md:min-w-[300px] md:w-[300px]': layout === 'horizontal'
      }"
    />
    <div class="space-y-2">
      <h3 class="text-heading-3">
        {{ collection.title }}
      </h3>
      <ArtworkCollectionMeta
        :attributes="collection"
      />
      <p>{{ collection.description }}</p>
      <BaseButton
        variant="secondary"
        @click="emit('open')"
      >
        {{ t('collectionCard.view') }}
      </BaseButton>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ArtworkCollectionMeta from '../../molecules/ArtworkCollectionMeta';
import ArtworkCollectionThumbnail from '../../molecules/ArtworkCollectionThumbnail';
import ArtworkCollectionThumbnailGrid from '../../molecules/ArtworkCollectionThumbnailGrid';
import { type ArtworkCollectionAttributes } from '../../../types/artwork';

import {
  BaseButton,
} from '@metafori/components';

const {
  collection,
  layout = 'vertical',
  borderless = false,
} = defineProps<{
  collection: ArtworkCollectionAttributes
  layout?: 'vertical' | 'horizontal'
  borderless?: boolean
}>();

const emit = defineEmits(['open']);

const images = computed(() => (collection.images ?? []).map((image) => image.src));
const firstImage = computed(() => images.value[0]);

const { t } = useI18n();
</script>
