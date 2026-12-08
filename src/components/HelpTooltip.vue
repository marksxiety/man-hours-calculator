<template>
  <HoverCard
    :open-delay="100"
    :close-delay="50"
  >
    <HoverCardTrigger as-child>
      <button
        class="inline-flex items-center justify-center w-4 h-4 rounded-full border border-border text-muted-foreground hover:border-foreground/40 hover:bg-muted transition-colors"
        :aria-label="title"
      >
        <HelpCircle class="w-2.5 h-2.5" />
      </button>
    </HoverCardTrigger>
    <HoverCardContent
      :class="contentClass"
      side="top"
      align="start"
    >
      <div class="flex flex-col gap-2">
        <div class="w-7 h-7 rounded-md bg-muted flex items-center justify-center">
          <component
            :is="icon"
            class="w-3.5 h-3.5 text-muted-foreground"
          />
        </div>
        <p class="text-xs font-medium leading-none">
          {{ title }}
        </p>
        <p class="text-xs text-muted-foreground leading-relaxed">
          {{ description }}
        </p>

        <span
          v-if="unit"
          class="self-start rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
        >
          {{ unit }}
        </span>

        <div
          v-if="table"
          class="overflow-hidden rounded-md border border-border"
        >
          <table class="w-full border-collapse text-[10px]">
            <thead class="bg-muted/60 text-muted-foreground">
              <tr>
                <th
                  v-for="(column, index) in table.columns"
                  :key="column"
                  :class="['px-2 py-1 font-medium', index === 0 ? 'text-left' : 'text-right']"
                >
                  {{ column }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, rowIndex) in table.rows"
                :key="rowIndex"
                class="border-t border-border"
              >
                <td
                  v-for="(cell, cellIndex) in row"
                  :key="cellIndex"
                  :class="['px-2 py-1', cellIndex === 0 ? 'text-left' : 'text-right font-mono tabular-nums']"
                >
                  {{ cell }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          v-if="steps && steps.length > 0"
          class="overflow-hidden rounded-md border border-border"
        >
          <div
            v-for="(step, index) in steps"
            :key="step.label"
            :class="['flex flex-col gap-0.5 px-2 py-1.5', index > 0 ? 'border-t border-border' : '']"
          >
            <span class="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
              {{ step.label }}
            </span>
            <span class="font-mono text-[10px] tabular-nums leading-snug">
              {{ step.expression }}
            </span>
          </div>
        </div>

        <p
          v-if="footnote"
          class="text-[10px] leading-snug text-muted-foreground"
        >
          {{ footnote }}
        </p>
      </div>
    </HoverCardContent>
  </HoverCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import { HelpCircle } from 'lucide-vue-next'
import type { HelpTable, HelpStep } from '@/types'
import { HoverCard, HoverCardTrigger, HoverCardContent } from '@/components/ui/hover-card'

const props = defineProps<{
  icon: Component
  title: string
  description: string
  unit?: string
  table?: HelpTable
  steps?: HelpStep[]
  footnote?: string
  size?: 'sm' | 'md'
}>()

const contentClass = computed(() =>
  props.size === 'md'
    ? 'w-72 max-w-[calc(100vw-2rem)] max-h-[var(--reka-popper-available-height,70dvh)] overflow-y-auto p-4'
    : 'w-56 p-4',
)
</script>
