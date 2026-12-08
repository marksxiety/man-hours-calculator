<template>
  <div>
    <div class="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-28 w-full">
      <div class="mb-8">
        <Badge
          variant="outline"
          class="mb-5 font-mono text-xs tracking-widest uppercase"
        >
          Projects
        </Badge>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              class="-ml-2"
              @click="goToHome()"
            >
              <ChevronLeft class="w-4 h-4" />
            </Button>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight">
              Project Vault
            </h1>
          </div>
          <div class="flex items-center gap-2">
            <div
              v-if="projectListStore.projects.length > 0"
              class="flex items-center gap-1 p-1 rounded-lg border border-border bg-muted/40"
            >
              <button
                class="h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors"
                :class="view === 'grid' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'"
                title="Grid view"
                @click="setView('grid')"
              >
                <LayoutGrid class="w-3.5 h-3.5" />
              </button>
              <button
                class="h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors"
                :class="view === 'table' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'"
                title="Table view"
                @click="setView('table')"
              >
                <Table class="w-3.5 h-3.5" />
              </button>
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger as-child>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Import projects from a JSON backup"
                    @click="openImportDialog()"
                  >
                    <Upload class="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Import projects
                </TooltipContent>
              </Tooltip>
              <Tooltip v-if="projectListStore.projects.length > 0">
                <TooltipTrigger as-child>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Export all projects as a JSON backup"
                    @click="exportAllProjects()"
                  >
                    <Download class="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Export all projects
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Button
              v-if="projectListStore.projects.length > 0"
              class="gap-2 font-mono"
              @click="createNewProject()"
            >
              <Plus class="w-4 h-4" />
              New Project
            </Button>
          </div>
        </div>
      </div>

      <div
        v-if="projectListStore.projects.length > 0"
        class="flex flex-wrap items-center gap-3 mb-6"
      >
        <div class="relative flex-1 min-w-50">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            :model-value="filters.query.value"
            type="text"
            placeholder="Search projects..."
            class="pl-9"
            @update:model-value="handleQueryChange"
          />
        </div>
        <Select
          :model-value="filters.sortKey.value"
          @update:model-value="handleSortChange"
        >
          <SelectTrigger class="w-42.5">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="updated">
              Recently updated
            </SelectItem>
            <SelectItem value="created">
              Oldest
            </SelectItem>
            <SelectItem value="name">
              Name (A–Z)
            </SelectItem>
            <SelectItem value="hours">
              Total hours
            </SelectItem>
            <SelectItem value="tasks">
              Task count
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div
        v-if="projectListStore.projects.length === 0"
        class="flex flex-col items-center justify-center py-24 text-center"
      >
        <div class="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-5">
          <FolderOpen class="w-7 h-7 text-muted-foreground" />
        </div>
        <h2 class="text-lg font-semibold tracking-tight mb-2">
          No projects yet
        </h2>
        <p class="text-sm text-muted-foreground max-w-sm mb-6">
          Create your first man hours estimate to get started.
        </p>
        <div class="flex flex-wrap items-center justify-center gap-2">
          <Button
            class="gap-2 font-mono"
            @click="createNewProject()"
          >
            <Plus class="w-4 h-4" />
            Create Project
          </Button>
          <Button
            variant="outline"
            class="gap-2 font-mono"
            @click="openImportDialog()"
          >
            <Upload class="w-4 h-4" />
            Import Backup
          </Button>
        </div>
      </div>

      <template v-else>
        <template v-if="view === 'grid'">
          <div v-if="pinnedProjects.length > 0">
            <div class="flex items-center justify-between mb-4">
              <p class="font-mono text-xs tracking-widest uppercase text-muted-foreground">
                Pinned
              </p>
            </div>

            <VueDraggable
              v-model="pinnedProjects"
              class="grid grid-cols-1 sm:grid-cols-2 gap-4"
              handle=".drag-handle"
              chosen-class="project-chosen"
              drag-class="project-dragging"
              ghost-class="project-ghost"
              @update:model-value="onPinnedReorder"
            >
              <ProjectCard
                v-for="project in pinnedProjects"
                :key="project.id"
                :project="project"
                :is-pinned="true"
                @open="openProject"
                @toggle-pin="handleTogglePin"
                @rename="openRenameDialog"
                @duplicate="handleDuplicate"
                @delete="openDeleteDialog"
              />
            </VueDraggable>
          </div>

          <div
            v-if="filteredAndSorted.length > 0"
            class="mt-4"
          >
            <div
              v-if="pinnedProjects.length > 0"
              class="flex items-center justify-between mb-4"
            >
              <p class="font-mono text-xs tracking-widest uppercase text-muted-foreground">
                Other Projects
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ProjectCard
                v-for="project in filteredAndSorted"
                :key="project.id"
                :project="project"
                :is-pinned="false"
                @open="openProject"
                @toggle-pin="handleTogglePin"
                @rename="openRenameDialog"
                @duplicate="handleDuplicate"
                @delete="openDeleteDialog"
              />
            </div>
          </div>
        </template>

        <template v-else>
          <div v-if="pinnedProjects.length > 0">
            <div class="flex items-center justify-between mb-4">
              <p class="font-mono text-xs tracking-widest uppercase text-muted-foreground">
                Pinned
              </p>
            </div>

            <ProjectTable
              :projects="pinnedProjects"
              draggable
              @open="openProject"
              @toggle-pin="handleTogglePin"
              @rename="openRenameDialog"
              @duplicate="handleDuplicate"
              @delete="openDeleteDialog"
              @reorder="onPinnedReorder"
            />
          </div>

          <div
            v-if="filteredAndSorted.length > 0"
            class="mt-4"
          >
            <div
              v-if="pinnedProjects.length > 0"
              class="flex items-center justify-between mb-4"
            >
              <p class="font-mono text-xs tracking-widest uppercase text-muted-foreground">
                Other Projects
              </p>
            </div>

            <ProjectTable
              :projects="filteredAndSorted"
              @open="openProject"
              @toggle-pin="handleTogglePin"
              @rename="openRenameDialog"
              @duplicate="handleDuplicate"
              @delete="openDeleteDialog"
            />
          </div>
        </template>
      </template>

      <Dialog v-model:open="showRenameDialog">
        <DialogContent class="flex flex-col gap-0 p-0 max-w-md w-[calc(100vw-2rem)] rounded-xl overflow-hidden">
          <DialogHeader class="px-5 pt-5 pb-4 border-b border-border shrink-0">
            <DialogTitle class="flex items-center gap-2 text-sm">
              <div class="w-7 h-7 rounded-md bg-muted text-primary flex items-center justify-center shrink-0">
                <Pencil class="w-3.5 h-3.5" />
              </div>
              Rename Project
            </DialogTitle>
            <DialogDescription class="text-xs mt-1">
              Enter a new name for this project.
            </DialogDescription>
          </DialogHeader>
          <div class="px-5 py-4">
            <Input
              v-model="renameForm.name"
              type="text"
              placeholder="Project name"
              @keyup.enter="confirmRename()"
            />
          </div>
          <div class="px-5 py-4 border-t border-border shrink-0 flex gap-2">
            <Button
              variant="outline"
              class="flex-1 font-mono text-xs"
              @click="showRenameDialog = false"
            >
              Cancel
            </Button>
            <Button
              class="flex-1 font-mono text-xs"
              :disabled="!renameForm.name.trim()"
              @click="confirmRename()"
            >
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog v-model:open="showDeleteDialog">
        <DialogContent class="flex flex-col gap-0 p-0 max-w-md w-[calc(100vw-2rem)] rounded-xl overflow-hidden">
          <DialogHeader class="px-5 pt-5 pb-4 border-b border-border shrink-0">
            <DialogTitle class="flex items-center gap-2 text-sm text-destructive">
              <div
                class="w-7 h-7 rounded-md bg-destructive/10 text-destructive flex items-center justify-center shrink-0"
              >
                <AlertTriangle class="w-3.5 h-3.5" />
              </div>
              Delete Project
            </DialogTitle>
            <DialogDescription class="text-xs mt-1">
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div class="px-5 py-4">
            <p class="text-sm">
              Are you sure you want to delete <strong class="text-foreground">{{ deleteTarget?.name }}</strong>? All
              tasks and estimates will be lost.
            </p>
          </div>
          <div class="px-5 py-4 border-t border-border shrink-0 flex gap-2">
            <Button
              variant="outline"
              class="flex-1 font-mono text-xs"
              @click="showDeleteDialog = false"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              class="flex-1 font-mono text-xs"
              @click="confirmDelete()"
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ImportProjectsDialog
        ref="importDialogRef"
        :open="importOpen"
        @update:open="importOpen = $event"
        @import="handleImport"
      />

      <Teleport to="body">
        <div
          v-if="dragActive"
          class="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-primary/10 p-4"
        >
          <div class="absolute inset-3 rounded-2xl border-2 border-dashed border-primary/50" />
          <div class="relative rounded-2xl border border-primary/30 bg-card px-10 py-9 text-center shadow-xl">
            <Upload class="w-8 h-8 mx-auto mb-3 text-primary" />
            <p class="text-sm font-semibold">
              Drop your JSON backup anywhere
            </p>
            <p class="text-xs text-muted-foreground mt-1">
              Release to import into your project vault
            </p>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import type { Project } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { ChevronLeft, Plus, FolderOpen, Pencil, AlertTriangle, LayoutGrid, Table, Search, Upload, Download } from 'lucide-vue-next'
import { VueDraggable } from 'vue-draggable-plus'
import ProjectCard from '@/components/ProjectCard.vue'
import ProjectTable from '@/components/ProjectTable.vue'
import ImportProjectsDialog from '@/components/ImportProjectsDialog.vue'
import { useProjectListStore } from '@/stores/projectListStore'
import { useProjectsView } from '@/composables/useProjectsView'
import { useProjectListFilters, type ProjectSortKey } from '@/composables/useProjectListFilters'
import { downloadProjectArchive, type ProjectImportMode } from '@/utils/projectArchive'
import { toast } from 'vue-sonner'

const router = useRouter()
const projectListStore = useProjectListStore()
const { view, setView } = useProjectsView()

const unpinnedProjects = computed(() =>
  [...projectListStore.projects]
    .filter(p => !p.pinned)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
)

const filters = useProjectListFilters(unpinnedProjects)
const filteredAndSorted = filters.filteredAndSorted

function handleQueryChange(value: unknown): void {
  if (typeof value === 'string') {
    filters.setQuery(value)
  }
}

function handleSortChange(value: unknown): void {
  if (typeof value === 'string') {
    filters.setSortKey(value as ProjectSortKey)
  }
}

const showRenameDialog = ref(false)
const showDeleteDialog = ref(false)
const renameTarget = ref<Project | null>(null)
const deleteTarget = ref<Project | null>(null)

const renameForm = ref({ name: '' })

const pinnedProjects = computed(() =>
  [...projectListStore.projects].filter(p => p.pinned)
)

function onPinnedReorder(newOrder: Project[]): void {
  projectListStore.reorderPinnedProjects(newOrder)
}

function handleTogglePin(id: string): void {
  const result = projectListStore.togglePin(id)
  if (!result) {
    toast.error('Maximum of 6 pinned projects reached')
  }
}

function goToHome(): void {
  router.push('/')
}

function createNewProject(): void {
  const id = crypto.randomUUID()
  router.push(`/demo/${id}`)
}

const importOpen = ref(false)
const importDialogRef = ref<InstanceType<typeof ImportProjectsDialog> | null>(null)
const dragActive = ref(false)
let dragDepth = 0

function openImportDialog(): void {
  importOpen.value = true
}

function exportAllProjects(): void {
  if (projectListStore.projects.length === 0) return

  try {
    downloadProjectArchive(projectListStore.projects)
    toast.success(`Exported ${countLabel(projectListStore.projects.length)}`)
  } catch {
    toast.error('Could not export your projects.')
  }
}

function countLabel(count: number): string {
  return `${count} project${count === 1 ? '' : 's'}`
}

function handleImport(payload: { projects: Project[]; mode: ProjectImportMode }): void {
  dragActive.value = false
  dragDepth = 0

  try {
    const { added, skipped } = projectListStore.importProjects(payload.projects, payload.mode)
    importOpen.value = false

    if (payload.mode === 'replace') {
      toast.success(`Vault replaced with ${countLabel(added)}`)
    } else if (skipped > 0) {
      toast.success(`Imported ${countLabel(added)}; skipped ${skipped} already in your vault`)
    } else {
      toast.success(`Imported ${countLabel(added)}`)
    }
  } catch (error) {
    const quotaReached = error instanceof DOMException
      && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
    toast.error(
      quotaReached
        ? 'Not enough browser storage to import. Your vault was not changed.'
        : 'Import failed. Your vault was not changed.',
    )
  }
}

function hasDraggedFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files')
}

function onWindowDragEnter(event: DragEvent): void {
  if (!hasDraggedFiles(event)) return
  event.preventDefault()
  dragDepth += 1
  dragActive.value = true
}

function onWindowDragOver(event: DragEvent): void {
  if (!hasDraggedFiles(event)) return
  event.preventDefault()
  dragActive.value = true
}

function onWindowDragLeave(event: DragEvent): void {
  if (!hasDraggedFiles(event)) return
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) dragActive.value = false
}

function onWindowDrop(event: DragEvent): void {
  if (!hasDraggedFiles(event)) return
  event.preventDefault()
  dragDepth = 0
  dragActive.value = false

  const file = event.dataTransfer?.files?.[0]
  if (!file) return

  importOpen.value = true
  nextTick(() => {
    void importDialogRef.value?.loadFile(file)
  })
}

function onWindowDragEnd(): void {
  dragDepth = 0
  dragActive.value = false
}

function handleDuplicate(project: Project): void {
  const newId = projectListStore.duplicateProject(project.id)
  if (newId) {
    toast.success('Project duplicated successfully!')
  }
}

function openProject(id: string): void {
  router.push(`/demo/${id}`)
}

function openRenameDialog(project: Project): void {
  renameTarget.value = project
  renameForm.value.name = project.name
  showRenameDialog.value = true
}

function confirmRename(): void {
  if (renameTarget.value && renameForm.value.name.trim()) {
    projectListStore.updateProject(renameTarget.value.id, { name: renameForm.value.name.trim() })
    showRenameDialog.value = false
    renameTarget.value = null
    toast.success('Project renamed successfully!')
  }
}

function openDeleteDialog(project: Project): void {
  deleteTarget.value = project
  showDeleteDialog.value = true
}

function confirmDelete(): void {
  if (deleteTarget.value) {
    projectListStore.deleteProject(deleteTarget.value.id)
    showDeleteDialog.value = false
    toast.success('Project deleted successfully!')
    deleteTarget.value = null
  }
}

onMounted(() => {
  projectListStore.loadProjects()
  window.addEventListener('dragenter', onWindowDragEnter)
  window.addEventListener('dragover', onWindowDragOver)
  window.addEventListener('dragleave', onWindowDragLeave)
  window.addEventListener('drop', onWindowDrop)
  window.addEventListener('dragend', onWindowDragEnd)
})

onUnmounted(() => {
  window.removeEventListener('dragenter', onWindowDragEnter)
  window.removeEventListener('dragover', onWindowDragOver)
  window.removeEventListener('dragleave', onWindowDragLeave)
  window.removeEventListener('drop', onWindowDrop)
  window.removeEventListener('dragend', onWindowDragEnd)
})
</script>

<style>
.project-chosen {
  outline: 2px solid hsl(var(--primary)) !important;
  outline-offset: -2px !important;
  background-color: hsl(var(--primary) / 0.08) !important;
}

.project-dragging {
  box-shadow: 0 8px 24px hsl(var(--primary) / 0.2) !important;
  opacity: 1 !important;
  transform: scale(1.01) !important;
}

.project-ghost {
  opacity: 0.3 !important;
  background-color: transparent !important;
}

.project-row-chosen {
  outline: 2px solid hsl(var(--primary)) !important;
  outline-offset: -2px !important;
  background-color: hsl(var(--primary) / 0.08) !important;
}

.project-row-dragging {
  box-shadow: 0 8px 24px hsl(var(--primary) / 0.2) !important;
  opacity: 1 !important;
}

.project-row-ghost {
  opacity: 0.3 !important;
  background-color: transparent !important;
}
</style>