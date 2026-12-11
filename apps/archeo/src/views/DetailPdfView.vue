<template>
  <BaseViewer class="relative md:sticky md:top-14 h-[calc(100dvh-3.5rem)] min-w-0">
    <BaseButton
      class="absolute left-26 top-4 z-20"
      size="small"
      variant="secondary"
      @click="$router.push({ name: 'DetailMap' })"
    >
      <BaseIcon icon="arrowLeft" />
      {{ $t('gallery.back') }}
    </BaseButton>
    <PdfViewer
      v-if="pdf?.url"
      :key="pdf.url"
      :url="pdf.url"
    />
  </BaseViewer>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  BaseButton,
  BaseIcon,
  BaseViewer,
  PdfViewer,
} from '@metafori/components';

import { type Attachment } from '@/api';

const {
  detail,
  attachmentId,
} = defineProps<{
  detail: {
    pdfs?: Attachment[]
  }
  attachmentId: string
}>();

const pdf = computed(() => detail.pdfs?.find(
  ({ id, is_available: isAvailable }) => String(id) === attachmentId && isAvailable,
));
</script>
