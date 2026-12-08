import { describe, it, expect } from 'vitest'
import type { Project } from '@/types'
import {
  PROJECT_ARCHIVE_FORMAT,
  PROJECT_ARCHIVE_VERSION,
  ProjectArchiveError,
  buildProjectArchive,
  parseProjectArchive,
} from '../projectArchive'

function project(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
    name: 'Example Project',
    pinned: false,
    createdAt: '2026-12-08T12:00:00.000Z',
    updatedAt: '2026-12-08T12:00:00.000Z',
    state: {
      tasks: [
        {
          taskName: 'API integration',
          milestone: 'Build',
          description: '',
          optimistic: 2,
          mostLikely: 4,
          pessimistic: 8,
          expectedTime: 4.333333333333333,
          standardDeviation: 1,
          variance: 1,
        },
      ],
      targetDuration: 56,
      targetDurationEdited: true,
      retainMilestone: false,
      deleteWarning: true,
      resetWarning: true,
    },
    ...overrides,
  }
}

describe('projectArchive', () => {
  it('builds a versioned archive with the exported projects', () => {
    const archive = buildProjectArchive([project()])

    expect(archive.format).toBe(PROJECT_ARCHIVE_FORMAT)
    expect(archive.version).toBe(PROJECT_ARCHIVE_VERSION)
    expect(archive.projects).toHaveLength(1)
    expect(typeof archive.exportedAt).toBe('string')
  })

  it('round-trips a built archive through JSON', () => {
    const original = project()
    const parsed = parseProjectArchive(JSON.stringify(buildProjectArchive([original])))

    expect(parsed.projects).toHaveLength(1)
    expect(parsed.projects[0]).toEqual(original)
  })

  it('rejects invalid JSON', () => {
    expect(() => parseProjectArchive('{nope')).toThrow(ProjectArchiveError)
    expect(() => parseProjectArchive('{nope')).toThrow(/not valid JSON/i)
  })

  it('rejects files that are not project backups', () => {
    expect(() => parseProjectArchive('{}')).toThrow(/not a Man-Hours Calculator project backup/i)
  })

  it('rejects unsupported format versions', () => {
    const archive = { ...buildProjectArchive([project()]), version: 99 }
    expect(() => parseProjectArchive(JSON.stringify(archive))).toThrow(/unsupported format version/i)
  })

  it('rejects an empty project list', () => {
    expect(() => parseProjectArchive(JSON.stringify(buildProjectArchive([])))).toThrow(/does not contain any projects/i)
  })

  it('rejects duplicate project IDs', () => {
    const archive = buildProjectArchive([project(), project()])
    expect(() => parseProjectArchive(JSON.stringify(archive))).toThrow(/duplicate project IDs/i)
  })

  it('rejects projects with malformed state', () => {
    const archive = buildProjectArchive([project()])
    const raw = JSON.parse(JSON.stringify(archive))
    raw.projects[0].state.targetDurationEdited = 'yes'

    expect(() => parseProjectArchive(JSON.stringify(raw))).toThrow(/must be true or false/i)
  })

  it('rejects tasks with missing derived values', () => {
    const archive = buildProjectArchive([project()])
    const raw = JSON.parse(JSON.stringify(archive))
    delete raw.projects[0].state.tasks[0].variance

    expect(() => parseProjectArchive(JSON.stringify(raw))).toThrow(/variance must be a number/i)
  })
})
