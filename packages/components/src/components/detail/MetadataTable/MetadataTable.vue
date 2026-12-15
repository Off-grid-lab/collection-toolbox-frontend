<template>
  <table
    class="w-full border-collapse table-fixed"
  >
    <tbody>
      <tr
        v-for="(item, i) in displayedItems"
        :key="i"
      >
        <th
          class="text-text-tertiary pr-2"
          :class="cellClasses"
          scope="row"
        >
          {{ item.label }}
        </th>
        <td
          class="text-text-primary"
          :class="cellClasses"
        >
          {{ item.value }}
          <div
            v-for="(group, groupIndex) in item.groups"
            :key="groupIndex"
            class="flex flex-wrap items-center gap-x-2"
          >
            <template
              v-for="(gitem, itemIndex) in group"
              :key="itemIndex"
            >
              <span>{{ gitem.label }}</span>
              <BaseIcon
                v-if="itemIndex + 1 !== group.length"
                icon="arrowRight"
                :size="16"
              />
            </template>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script lang="ts" setup>
import { computed } from 'vue';

import BaseIcon from '../../atoms/BaseIcon';

export type MetadataGroupItem = {
  value: string
  label: string
};

// One group is a chain of items rendered as "a → b → c"
export type MetadataGroup = MetadataGroupItem[];

export type MetadataRecord = {
  label: string
  value?: string | number | null
  groups?: MetadataGroup[]
};

const cellClasses = 'py-2 text-left text-label border-b border-b-neutral-200';

const {
  items,
} = defineProps<{
  items: MetadataRecord[]
}>();

const displayedItems = computed(() => items.filter(
  (item) => !!item.value || !!item.groups?.length),
);
</script>
