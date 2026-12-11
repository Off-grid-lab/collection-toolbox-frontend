<template>
  <div class="bg-neutral-100 py-20">
    <div class="rounded-lg bg-white border border-neutral-200 max-w-[448px] mx-auto p-6">
      <i18n-t
        keypath="auth.signup.contactUs"
        tag="p"
      >
        <template #email>
          <a
            class="underline"
            :href="`mailto:${emailAddress}`"
          >
            {{ emailAddress }}
          </a>
        </template>
      </i18n-t>
    </div>
  </div>
</template>

<script setup lang="ts">
import { emailAddress } from '@/misc/constants';
</script>
