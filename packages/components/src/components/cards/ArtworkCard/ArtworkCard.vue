<template>
  <RouterLink
    class="flex flex-col gap-1 mb-6"
    :to="to"
  >
    <img
      v-if="thumbnail"
      :src="thumbnail"
      :style="{
        aspectRatio,
      }"
      class="w-full object-cover"
      :alt="thumbnail"
    >
    <div>
      <h2 class="text-title-card mb-1">
        {{ title }}
      </h2>
      <p
        v-if="author"
        class="text-label-sm text-text-secondary"
      >
        {{ author }}
      </p>
      <p
        v-if="date"
        class="text-sm text-text-tertiary"
      >
        {{ formatDatePeriod(date) }}
      </p>
    </div>
  </RouterLink>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, type RouteLocationRaw } from 'vue-router';
import { formatDatePeriod, type FuzzyDate } from '@metafori/shared';

const {
  thumbnail = null,
  thumbnailWidth = null,
  thumbnailHeight = null,
  title,
  author = null,
  date = null,
  to,
} = defineProps<{
  thumbnail?: string,
  thumbnailWidth?: number,
  thumbnailHeight?: number,
  title: string
  author?: string,
  date?: FuzzyDate,
  to: RouteLocationRaw,
}>();

const aspectRatio = computed(() => thumbnailWidth && thumbnailHeight
  ? `${thumbnailWidth} / ${thumbnailHeight}`
  : '4 / 3',
);

</script>
