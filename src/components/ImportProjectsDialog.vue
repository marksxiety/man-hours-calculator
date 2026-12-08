<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="flex flex-col gap-0 p-0 max-w-lg w-[calc(100vw-2rem)] rounded-xl overflow-hidden">
      <DialogHeader class="px-5 pt-5 pb-4 border-b border-border shrink-0">
        <DialogTitle class="flex items-center gap-2 text-sm">
          <div class="w-7 h-7 rounded-md bg-muted text-primary flex items-center justify-center shrink-0">
            <Upload class="w-3.5 h-3.5" />
          </div>
          Import Projects
        </DialogTitle>
        <DialogDescription class="text-xs mt-1">
          Restore projects from a Man-Hours Calculator JSON backup.
        </DialogDescription>
      </DialogHeader>

      <div class="px-5 py-4 space-y-4">
        <div
          v-if="!archive"
          class="rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors"
          :class="isDragging ? 'border-primary bg-primary/5' : 'border-border bg-muted/20'"
          @dragenter.prevent="isDragging = true"
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop="onDrop($event)"
        >
          <Upload class="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
          <p class="text-sm font-medium">
            Drop your backup here
          </p>
          <p class="text-xs text-muted-foreground mt-1">
            or
          </p>
          <Button
            variant="outline"
            size="sm"
            class="mt-2 font-mono text-xs"
            :disabled="isReading"
            @click="chooseFile()"
          >
            <Loader2
              v-if="isReading"
              class="w-3.5 h-3.5 animate-spin"
            />
            <FileJson
              v-else
              class="w-3.5 h-3.5"
            />
            Choose file
          </Button>
          <p class="text-[10px] text-muted-foreground mt-3">
            You can also drop the file anywhere on this page.
          </p>
        </div>

        <div
          v-else
          class="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2"
        >
          <FileJson class="w-4 h-4 text-primary shrink-0" />
          <div class="min-w-0 flex-1">
            <p class="text-xs font-medium truncate">
              {{ fileName }}
            </p>
            <p class="text-[10px] text-muted-foreground">
              {{ projectCountLabel(archive.projects.length) }} · format version {{ archive.version }}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Choose another file"
            :disabled="isReading"
            @click="chooseFile()"
          >
            <RotateCcw class="w-3.5 h-3.5" />
          </Button>
        </div>

        <input
          ref="fileInput"
          type="file"
          accept=".json,application/json"
          class="hidden"
          @change="onFileChange"
        >

        <p
          v-if="error"
          class="text-xs text-destructive"
        >
          {{ error }}
        </p>

        <template v-if="archive">
          <div class="grid gap-2">
            <p class="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
              Import mode
            </p>

            <label
              class="flex cursor-pointer items-start gap-2 rounded-lg border p-3 transition-colors"
              :class="mode === 'merge' ? 'border-primary/50 bg-primary/5' : 'border-border hover:bg-muted/40'"
            >
              <input
                v-model="mode"
                type="radio"
                value="merge"
                class="mt-0.5 accent-primary"
              >
              <span class="space-y-0.5">
                <span class="block text-xs font-medium">Add / Merge</span>
                <span class="block text-[10px] text-muted-foreground leading-relaxed">
                  Add new projects. Projects whose IDs already exist in this vault are skipped.
                </span>
              </span>
            </label>

            <label
              class="flex cursor-pointer items-start gap-2 rounded-lg border p-3 transition-colors"
              :class="mode === 'replace' ? 'border-destructive/50 bg-destructive/5' : 'border-border hover:bg-muted/40'"
            >
              <input
                v-model="mode"
                type="radio"
                value="replace"
                class="mt-0.5 accent-primary"
              >
              <span class="space-y-0.5">
                <span class="block text-xs font-medium">Replace all</span>
                <span class="block text-[10px] text-muted-foreground leading-relaxed">
                  Remove the {{ existingCount }} project{{ existingCount === 1 ? '' : 's' }} currently in this vault
                  and import only this file.
                </span>
              </span>
            </label>
          </div>

          <div
            v-if="mode === 'replace' && existingCount > 0"
            class="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
          >
            <p class="text-xs font-medium text-destructive">
              This permanently removes your current vault.
            </p>
            <div class="flex items-center gap-2">
              <Checkbox
                id="confirmReplace"
                :model-value="confirmReplace"
                @update:model-value="confirmReplace = !!$event"
              />
              <Label
                for="confirmReplace"
                class="cursor-pointer text-[11px] text-muted-foreground"
              >
                Replace my current vault with this file
              </Label>
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <p class="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
                Projects in this file
              </p>
              <p class="text-[10px] text-muted-foreground">
                {{ archiveSummary }}
              </p>
            </div>

            <ScrollArea class="max-h-52 rounded-lg border border-border">
              <div class="divide-y divide-border">
                <div
                  v-for="project in archive.projects"
                  :key="project.id"
                  class="flex items-center gap-2 px-3 py-2"
                >
                  <div class="min-w-0 flex-1">
                    <p class="text-xs font-medium truncate">
                      {{ project.name }}
                    </p>
                    <p class="text-[10px] text-muted-foreground">
                      {{ taskCountLabel(project.state.tasks.length) }}
                    </p>
                  </div>
                  <span :class="badgeClass(project)">{{ badgeLabel(project) }}</span>
                </div>
              </div>
            </ScrollArea>

            <p
              v-if="mode === 'merge' && willImportCount === 0"
              class="text-[11px] text-muted-foreground"
            >
              Every project in this file is already in your vault.
            </p>
          </div>
        </template>
      </div>

      <div class="px-5 py-4 border-t border-border shrink-0 flex gap-2">
        <Button
          variant="outline"
          class="flex-1 font-mono text-xs"
          @click="emit('update:open', false)"
        >
          Cancel
        </Button>
        <Button
          class="flex-1 font-mono text-xs"
          :variant="mode === 'replace' && existingCount > 0 ? 'destructive' : 'default'"
          :disabled="!canImport"
          @click="confirmImport()"
        >
          {{ confirmLabel }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Project } from '@/types'
import {
  ProjectArchiveError,
  parseProjectArchive,
  type ProjectArchive,
  type ProjectImportMode,
} from '@/utils/projectArchive'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FileJson, Loader2, RotateCcw, Upload } from 'lucide-vue-next'
import { useProjectListStore } from '@/stores/projectListStore'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  import: [payload: { projects: Project[]; mode: ProjectImportMode }]
  'update:open': [value: boolean]
}>()

const projectListStore = useProjectListStore()

const mode = ref<ProjectImportMode>('merge')
const archive = ref<ProjectArchive | null>(null)
const fileName = ref('')
const error = ref('')
const isReading = ref(false)
const isDragging = ref(false)
const confirmReplace = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const existingIds = computed(() => new Set(projectListStore.projects.map(p => p.id)))
const existingCount = computed(() => projectListStore.projects.length)
const newProjects = computed(() => (archive.value?.projects ?? []).filter(p => !existingIds.value.has(p.id)))
const willImportCount = computed(() =>
  mode.value === 'replace' ? (archive.value?.projects.length ?? 0) : newProjects.value.length,
)
const skippedCount = computed(() => (archive.value?.projects.length ?? 0) - newProjects.value.length)

const canImport = computed(() => {
  if (!archive.value || willImportCount.value === 0) return false
  if (mode.value === 'replace' && existingCount.value > 0 && !confirmReplace.value) return false
  return true
})

const confirmLabel = computed(() => {
  if (mode.value === 'replace' && existingCount.value > 0) {
    return `Replace ${projectCountLabel(willImportCount.value)}`
  }
  return `Import ${projectCountLabel(willImportCount.value)}`
})

const archiveSummary = computed(() => {
  if (mode.value === 'replace') {
    return `${willImportCount.value} imported · ${existingCount.value} removed`
  }
  return `${willImportCount.value} added · ${skippedCount.value} skipped`
})

function projectCountLabel(count: number): string {
  return `${count} project${count === 1 ? '' : 's'}`
}

function taskCountLabel(count: number): string {
  return `${count} task${count === 1 ? '' : 's'}`
}

function badgeLabel(project: Project): string {
  if (mode.value === 'replace') return 'Replace'
  return existingIds.value.has(project.id) ? 'Skipped' : 'New'
}

function badgeClass(project: Project): string {
  const base = 'rounded-full border px-2 py-0.5 text-[10px] font-medium'
  if (mode.value === 'replace') {
    return `${base} border-destructive/30 bg-destructive/10 text-destructive`
  }
  return existingIds.value.has(project.id)
    ? `${base} border-border bg-muted text-muted-foreground`
    : `${base} border-primary/30 bg-primary/10 text-primary`
}

function reset(): void {
  mode.value = 'merge'
  archive.value = null
  fileName.value = ''
  error.value = ''
  isReading.value = false
  isDragging.value = false
  confirmReplace.value = false
}

function chooseFile(): void {
  fileInput.value?.click()
}

function onFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void loadFile(file)
  input.value = ''
}

function onDrop(event: DragEvent): void {
  event.preventDefault()
  isDragging.value = false
  // The page-level drop handler in ProjectsList loads the file and clears the
  // full-page drag overlay, so the drop is intentionally not stopped here.
}

async function loadFile(file: File): Promise<void> {
  error.value = ''
  isReading.value = true
  confirmReplace.value = false

  try {
    if (!/\.json$/i.test(file.name) && file.type !== 'application/json') {
      archive.value = null
      fileName.value = file.name
      error.value = 'Choose a .json backup file.'
      return
    }

    archive.value = parseProjectArchive(await file.text())
    fileName.value = file.name
    mode.value = 'merge'
  } catch (err) {
    archive.value = null
    fileName.value = file.name
    error.value = err instanceof ProjectArchiveError ? err.message : 'Could not read that file.'
  } finally {
    isReading.value = false
  }
}

function confirmImport(): void {
  if (!canImport.value || !archive.value) return
  emit('import', { projects: archive.value.projects, mode: mode.value })
}

watch(
  () => props.open,
  (open) => {
    if (!open) reset()
  },
)

defineExpose({ loadFile })
</script>
