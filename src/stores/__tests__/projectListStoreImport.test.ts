import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import type { Project, StoredState } from '@/types'
import { useProjectListStore } from '../projectListStore'

function emptyState(): StoredState {
  return {
    tasks: [],
    targetDuration: null,
    targetDurationEdited: false,
    retainMilestone: false,
    deleteWarning: true,
    resetWarning: true,
  }
}

function project(id: string, name = id): Project {
  return {
    id,
    name,
    pinned: false,
    createdAt: '2026-12-08T12:00:00.000Z',
    updatedAt: '2026-12-08T12:00:00.000Z',
    state: emptyState(),
  }
}

describe('projectListStore.importProjects', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('adds new projects and skips imported IDs that already exist', () => {
    const store = useProjectListStore()
    store.createProjectWithId('existing', 'Existing')

    const result = store.importProjects(
      [project('existing', 'Imported Existing'), project('new', 'Imported New')],
      'merge',
    )

    expect(result).toEqual({ added: 1, skipped: 1 })
    expect(store.projects.map(p => p.id)).toEqual(['existing', 'new'])
    expect(store.getProjectById('existing')!.name).toBe('Existing')
  })

  it('replaces the vault contents', () => {
    const store = useProjectListStore()
    store.createProjectWithId('old-1', 'Old 1')
    store.createProjectWithId('old-2', 'Old 2')

    const result = store.importProjects([project('new', 'New')], 'replace')

    expect(result).toEqual({ added: 1, skipped: 0 })
    expect(store.projects.map(p => p.id)).toEqual(['new'])
    expect(store.getProjectById('old-1')).toBeUndefined()
  })

  it('leaves the vault unchanged when storage rejects the write', () => {
    const store = useProjectListStore()
    store.createProjectWithId('existing', 'Existing')

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })

    expect(() => store.importProjects([project('new', 'New')], 'merge')).toThrow()
    expect(store.projects.map(p => p.id)).toEqual(['existing'])
  })
})
