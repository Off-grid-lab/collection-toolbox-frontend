<template>
  <div
    class="bg-white md:max-w-[392px]"
  >
    <div class="sticky z-10 top-14 bg-white px-4 py-2 flex items-center gap-2 border-b border-neutral-200 min-h-[49px]">
      <span class="">
        {{ $t('detail.panel.title') }}
      </span>
      <span class="font-mono text-xs font-bold text-primary-500 bg-primary-50 px-2 py-0.5 rounded-full">
        {{ detail.id }}
      </span>
    </div>

    <div class="p-4 flex flex-col gap-8">
      <div
        v-if="isDev && availableViewers.length"
        class="flex flex-col gap-2"
      >
        <span class="text-label text-neutral-500">{{ $t('detail.viewer.label') }}</span>

        <div

          class="flex flex-wrap items-center gap-2"
        >
          <InputSelect
            :model-value="viewerActive ?? undefined"
            :options="availableViewers.map((v) => ({
              value: v.key,
              label: v.key,
            }))"
            @update:model-value="(v) => v && $emit('update:viewerActive', v)"
          />
        </div>
      </div>

      <div class="flex flex-col gap-1">
        <h1 class="text-heading-3">
          {{ detail.title }}
        </h1>
        <p v-if="detail.subtitle">
          {{ detail.subtitle }}
        </p>
      </div>

      <DetailSection
        :title="$t('detail.section.basicInfo')"
      >
        <DetailTable
          :rows="basicInfo"
          @select-filter="applyFilter"
        />
      </DetailSection>

      <DetailSection
        v-if="detail.abstract"
        :title="$t('detail.section.abstract')"
      >
        <p class="text-sm text-neutral-500">
          {{ detail.abstract }}
        </p>
      </DetailSection>

      <DetailSection
        :title="$t('detail.section.keywords')"
      >
        <ul class="flex gap-1.5 flex-wrap">
          <li
            v-for="keyword in detail.keywords"
            :key="keyword.id"
          >
            <button
              class="rounded-md px-2 py-0.5 text-xs font-semibold bg-primary-100 text-primary-700 cursor-pointer hover:bg-primary-200 transition-colors"
              @click="applyFilter('keyword.id', String(keyword.id))"
              v-text="keyword.name"
            />
          </li>
        </ul>
      </DetailSection>

      <h2 class="text-heading-4">
        {{ $t('detail.section.data') }}
      </h2>

      <DetailSection
        :title="tableDesc.title"
      >
        <DetailTable
          :rows="tableDesc.items"
          @select-filter="applyFilter"
        />
        <div
          v-if="detail.content_note || detail.technical_note"
          class="flex flex-col gap-2"
        >
          <div
            v-if="detail.content_note"
            class="flex flex-col gap-1 rounded-md border border-neutral-300 bg-neutral-100 px-3 py-2.5 text-neutral-600"
          >
            <h3 class="text-label-sm font-bold text-neutral-500">
              {{ $t('detail.table.contentNote') }}
            </h3>
            <p class="text-sm font-medium">
              {{ detail.content_note }}
            </p>
          </div>
          <div
            v-if="detail.technical_note"
            class="flex flex-col gap-1 rounded-md border border-neutral-300 bg-neutral-100 px-3 py-2.5 text-neutral-600"
          >
            <h3 class="text-label-sm font-bold text-neutral-500">
              {{ $t('detail.table.technicalNote') }}
            </h3>
            <p class="text-sm font-medium">
              {{ detail.technical_note }}
            </p>
          </div>
        </div>
      </DetailSection>

      <DetailSection
        :title="tableAuthors.title"
      >
        <DetailTable
          :rows="tableAuthors.items"
          @select-filter="applyFilter"
        />
      </DetailSection>

      <DetailSection
        :title="tableGeographic.title"
      >
        <DetailTable
          :rows="tableGeographic.items"
          @select-filter="applyFilter"
        />
      </DetailSection>

      <DetailSection
        v-if="detail.location_note"
        :title="$t('detail.section.locationNote')"
      >
        <p class="text-sm text-neutral-500">
          {{ detail.location_note }}
        </p>
      </DetailSection>

      <DetailSection
        :title="tableFormal.title"
      >
        <DetailTable
          :rows="tableFormal.items"
          @select-filter="applyFilter"
        />
      </DetailSection>

      <DetailSection
        :title="tableAdministrative.title"
      >
        <DetailTable
          :rows="tableAdministrative.items"
        />
      </DetailSection>

      <DetailSection
        v-if="detail.general_note || citationText"
        :title="$t('detail.section.additionalNotes')"
      >
        <div class="space-y-4">
          <div
            v-if="detail.general_note"
            class="flex flex-col gap-1 rounded-md border border-neutral-300 bg-neutral-100 px-3 py-2.5 text-neutral-600"
          >
            <h3 class="text-xs font-bold text-neutral-500 uppercase tracking-wide">
              {{ $t('detail.table.generalNote') }}
            </h3>
            <p class="text-sm font-medium">
              {{ detail.general_note }}
            </p>
          </div>
          <div
            v-if="detail.how_to_cite"
            class="flex flex-col gap-1.5"
          >
            <h4 class="text-xs font-bold text-neutral-500 uppercase tracking-wide">
              {{ $t('detail.table.howToCite') }}
            </h4>
            <p class="text-sm font-medium leading-relaxed text-neutral-800">
              {{ detail.how_to_cite }}
              <a
                v-if="doiUrl"
                :href="doiUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="text-primary-500 hover:underline break-all"
              >{{ doiUrl }}</a>
            </p>
            <div>
              <BaseButton
                variant="secondary"
                size="small"
                @click="copyCitation"
              >
                {{ $t('detail.citation.copy') }}
              </BaseButton>
            </div>
          </div>
        </div>
      </DetailSection>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { type Detail, type PersonOrOriginator } from '@/api';
import { useTranslateEnum } from '@/composables/useTranslateEnum';

import { InputSelect, BaseButton } from '@metafori/components';
import DetailSection from './DetailSection.vue';
import DetailTable from './DetailTable.vue';

import { formatLegacyDatePeriod } from '@metafori/shared';
import { resolveDisplayName } from '@/misc/toNameReadable';
import { filterValues } from '@/store';

const {
  detail,
  viewerActive = null,
  availableViewers = [],
} = defineProps<{
  detail: Detail
  viewerActive?: string | null
  availableViewers?: { key: string }[]
}>();

const isDev = import.meta.env.DEV;

defineEmits<{
  'update:viewerActive': [value: string]
}>();

const router = useRouter();
const { t } = useI18n();
const { translateEnum } = useTranslateEnum();

const applyFilter = (filterId: string, filterValue: string) => {
  filterValues.value[filterId] = [filterValue];
  router.push({ name: 'Explore' });
};

const toPersonValues = (people: PersonOrOriginator[] | undefined) =>
  (people ?? []).map((entry) => {
    const personId = 'person' in entry ? entry.person?.id : entry.id;
    return {
      text: resolveDisplayName(entry),
      filterId: 'author.person_id',
      filterValue: String(personId),
    };
  });

// Tables
const basicInfo = computed(() => [
  {
    label: t('detail.table.doi'),
    value: {
      text: doiUrl.value,
    },
  },
  {
    label: t('detail.table.authorship'),
    values: toPersonValues(detail.authors),
  },
  {
    label: t('detail.table.documentType'),
    value: {
      text: translateEnum('ItemType', detail.type),
      filterId: 'type',
      filterValue: detail.type,
    },
  },
  {
    label: t('detail.table.researchCollection'),
    values: detail.research_collections?.map((o) => ({
      text: o.title,
      filterId: 'research_collection.id',
      filterValue: String(o.id),
    })),
  },
  {
    label: t('detail.table.termsOfUse'),
    value: { text: detail.terms_of_use },
  },
]);

const tableDesc = computed(() => ({
  title: t('detail.section.descriptiveData'),
  items: [
    {
      label: t('detail.table.language'),
      value: {
        text: translateEnum('Language', detail.language),
        filterId: 'language',
        filterValue: detail.language,
      },
    },
  ],
}));

const tableAuthors = computed(() => ({
  title: t('detail.section.authorsAndOriginators'),
  items: [
    {
      label: t('detail.table.authorship'),
      values: toPersonValues(detail.authors),
    },
    {
      label: t('detail.table.research'),
      values: toPersonValues(detail.researchers),
    },
    {
      label: t('detail.table.origin'),
      values: toPersonValues(detail.originators),
    },
  ],
}));

const tableGeographic = computed(() => {
  return {
    title: t('detail.section.geographic'),
    items: detail.locality?.map((item) => ({
      label: t(`detail.table.${item.type}`),
      value: {
        text: item.name,
        filterId: `${item.type}.id`,
        filterValue: String(item.id),
      },
    })),
  };
});

const tableFormal = computed(() => ({
  title: t('detail.section.researchOriginContext'),
  items: [
    {
      label: t('detail.table.institution'),
      value: { text: detail.institution?.name },
    },
    {
      label: t('detail.table.collectionMethod'),
      value: {
        text: translateEnum('CollectionMethod', detail.collection_method),
        filterId: 'collection_method',
        filterValue: detail.collection_method,
      },
    },
    {
      label: t('detail.table.accrualMethod'),
      value: { text: translateEnum('AccrualMethod', detail.accrual_method) },
    },
    {
      label: t('detail.table.timeOfRealization'),
      value: {
        text: formatLegacyDatePeriod(detail.time_period),
      },
    },
    {
      label: t('detail.table.submissionDate'),
      value: {
        text: formatLegacyDatePeriod(detail.submission_date),
      },
    },
    {
      label: t('detail.table.project'),
      value: {
        text: detail.project?.title,
        filterId: 'project',
        filterValue: String(detail.project?.id),
      },
    },
    {
      label: t('detail.table.extents'),
      values: detail.extents.map((e) => ({
        text: `${translateEnum('ExtentUnit', e.unit)} - ${e.value}`,
      })),
    },
  ],
}));

const tableAdministrative = computed(() => ({
  title: t('detail.section.rightsAndAccess'),
  items: [
    {
      label: t('detail.table.accessRights'),
      value: { text: translateEnum('AccessRights', detail.access_rights) },
    },
    {
      label: t('detail.table.license'),
      value: { text: translateEnum('License', detail.license) },
    },
  ],
}));

const doiUrl = computed(() => {
  const doi = detail.doi?.trim();
  if (!doi) {
    return null;
  }
  if (/^https?:\/\//i.test(doi)) {
    return doi;
  }
  return `https://doi.org/${doi}`;
});
const citationText = computed(() => `${detail.how_to_cite ?? ''} ${doiUrl.value ?? ''}`.trim());

const copyCitation = () => {
  if (!citationText.value) return;
  navigator.clipboard.writeText(citationText.value);
};
</script>
