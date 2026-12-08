import type { PERTTaskResult, Project, StoredState } from '@/types'
import { buildExportFilename } from '@/utils/buildFilename'

export const PROJECT_ARCHIVE_FORMAT = 'man-hours-calculator-projects'
export const PROJECT_ARCHIVE_VERSION = 1

export interface ProjectArchive {
  format: typeof PROJECT_ARCHIVE_FORMAT
  version: number
  exportedAt: string
  projects: Project[]
}

export type ProjectImportMode = 'merge' | 'replace'

export class ProjectArchiveError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProjectArchiveError'
  }
}

function fail(message: string): never {
  throw new ProjectArchiveError(message)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseString(value: unknown, label: string): string {
  if (typeof value !== 'string') fail(`${label} must be text.`)
  return value
}

function parseBoolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') fail(`${label} must be true or false.`)
  return value
}

function parseNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(`${label} must be a number.`)
  return value
}

function parseNullableNumber(value: unknown, label: string): number | null {
  if (value === null) return null
  return parseNumber(value, label)
}

function parseTask(raw: unknown, where: string): PERTTaskResult {
  if (!isRecord(raw)) fail(`${where} is not a valid task.`)

  return {
    taskName: parseString(raw.taskName, `${where} task name`),
    milestone: parseString(raw.milestone, `${where} milestone`),
    description: parseString(raw.description, `${where} description`),
    optimistic: parseNullableNumber(raw.optimistic, `${where} optimistic estimate`),
    mostLikely: parseNullableNumber(raw.mostLikely, `${where} most likely estimate`),
    pessimistic: parseNullableNumber(raw.pessimistic, `${where} pessimistic estimate`),
    expectedTime: parseNumber(raw.expectedTime, `${where} expected time`),
    standardDeviation: parseNumber(raw.standardDeviation, `${where} standard deviation`),
    variance: parseNumber(raw.variance, `${where} variance`),
  }
}

function parseState(raw: unknown, where: string): StoredState {
  if (!isRecord(raw)) fail(`${where} has no valid state.`)
  if (!Array.isArray(raw.tasks)) fail(`${where} has no valid task list.`)

  return {
    tasks: raw.tasks.map((task, index) => parseTask(task, `${where} task ${index + 1}`)),
    targetDuration: parseNullableNumber(raw.targetDuration, `${where} desired completion time`),
    targetDurationEdited: parseBoolean(raw.targetDurationEdited, `${where} "target duration edited" flag`),
    retainMilestone: parseBoolean(raw.retainMilestone, `${where} "retain milestone" flag`),
    deleteWarning: parseBoolean(raw.deleteWarning, `${where} "delete warning" flag`),
    resetWarning: parseBoolean(raw.resetWarning, `${where} "reset warning" flag`),
  }
}

function parseProject(raw: unknown, index: number): Project {
  const where = `Project ${index + 1}`
  if (!isRecord(raw)) fail(`${where} is not a valid project.`)

  const id = parseString(raw.id, `${where} ID`).trim()
  if (!id) fail(`${where} has an empty ID.`)

  return {
    id,
    name: parseString(raw.name, `${where} name`),
    pinned: parseBoolean(raw.pinned, `${where} pinned flag`),
    createdAt: parseString(raw.createdAt, `${where} created date`),
    updatedAt: parseString(raw.updatedAt, `${where} updated date`),
    state: parseState(raw.state, where),
  }
}

export function buildProjectArchive(projects: Project[]): ProjectArchive {
  return {
    format: PROJECT_ARCHIVE_FORMAT,
    version: PROJECT_ARCHIVE_VERSION,
    exportedAt: new Date().toISOString(),
    projects,
  }
}

export function parseProjectArchive(text: string): ProjectArchive {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    fail('That file is not valid JSON.')
  }

  if (!isRecord(raw)) fail('This file is not a project backup.')
  if (raw.format !== PROJECT_ARCHIVE_FORMAT) {
    fail('This file is not a Man-Hours Calculator project backup.')
  }
  if (raw.version !== PROJECT_ARCHIVE_VERSION) {
    fail(`This backup uses an unsupported format version. Use a version ${PROJECT_ARCHIVE_VERSION} backup.`)
  }
  if (!Array.isArray(raw.projects)) fail('The backup does not contain a project list.')
  if (raw.projects.length === 0) fail('The backup does not contain any projects.')

  const projects = raw.projects.map((project, index) => parseProject(project, index))
  const ids = new Set<string>()
  for (const project of projects) {
    if (ids.has(project.id)) fail('The backup contains duplicate project IDs.')
    ids.add(project.id)
  }

  return {
    format: PROJECT_ARCHIVE_FORMAT,
    version: PROJECT_ARCHIVE_VERSION,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    projects,
  }
}

export function downloadProjectArchive(projects: Project[]): void {
  const archive = buildProjectArchive(projects)
  const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  try {
    link.href = url
    link.download = buildExportFilename('man-hours-projects', 'json')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } finally {
    URL.revokeObjectURL(url)
  }
}
