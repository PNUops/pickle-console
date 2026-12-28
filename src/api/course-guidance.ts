import { fetchAuthedBytes } from './client'
import { ApiError, toApiError } from './problem'
import { guardNetwork } from './queries'
import { isUuid } from '../lib/validation'
import type { components, operations, paths } from './schema'

/** A missing collection endpoint is isolated to this optional account read. */
export class CourseGuidanceUnavailable extends ApiError {
  constructor() {
    super(null, '현재 서버에서는 수업 공간과 예약 결과 안내를 제공하지 않아요.')
    this.name = 'CourseGuidanceUnavailable'
  }
}

export function isCourseGuidanceUnavailable(error: unknown): error is CourseGuidanceUnavailable {
  return error instanceof CourseGuidanceUnavailable
}

export type CourseGuidanceCourse = components['schemas']['CourseGuidanceCourse']
export type CourseGuidanceReservation = components['schemas']['CourseGuidanceReservation']
export type CourseGuidanceResource = components['schemas']['CourseGuidanceResource']
export type CourseGuidance = components['schemas']['CourseGuidanceResponse']

type GuidanceQuery = NonNullable<operations['getMyCourseGuidance']['parameters']['query']>
const GUIDANCE_PATH = '/me/course-guidance' satisfies keyof paths

const REQUEST_STATUSES = ['SUBMITTED', 'APPROVED', 'REJECTED', 'CANCELED'] as const
const RECIPIENT_STATUSES = ['PENDING_JOIN', 'QUEUED', 'CREATING', 'CREATED', 'SKIPPED_EXPIRED', 'SKIPPED_INELIGIBLE', 'FAILED', 'CANCELED'] as const
const VM_STATUSES = ['CREATING', 'RUNNING', 'STOPPED', 'REBOOTING', 'DELETING', 'DELETED', 'ERROR', 'NEEDS_ADMIN'] as const
const LLM_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED', 'REVOKED'] as const

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function member<T extends string>(value: unknown, values: readonly T[]): value is T {
  return typeof value === 'string' && values.some((candidate) => candidate === value)
}

function uuid(value: unknown): value is string {
  return typeof value === 'string' && isUuid(value)
}

function invalid(): never {
  throw new ApiError(null, '수업 공간과 예약 결과 형식을 확인하지 못했어요. 다시 조회해 주세요.')
}

function course(value: unknown): CourseGuidanceCourse {
  if (!object(value) || !uuid(value.id) || typeof value.name !== 'string'
    || value.kind !== 'COURSE' || !member(value.myRole, ['OWNER', 'MEMBER'])) return invalid()
  return { id: value.id, name: value.name, kind: value.kind, myRole: value.myRole }
}

function resource(value: unknown): CourseGuidanceResource | null {
  if (value == null) return null
  if (!object(value)) return invalid()
  const vmStatus = value.vmStatus ?? null
  const llmStatus = value.llmStatus ?? null
  const paidProvisioningState = value.paidProvisioningState ?? null
  if (!uuid(value.id) || typeof value.name !== 'string'
    || !(vmStatus === null || member(vmStatus, VM_STATUSES))
    || !(llmStatus === null || member(llmStatus, LLM_STATUSES))
    || !(paidProvisioningState === null || member(paidProvisioningState, ['CONNECTED', 'NOT_CONNECTED']))) return invalid()
  return { id: value.id, name: value.name, vmStatus, llmStatus, paidProvisioningState }
}

function reservation(value: unknown): CourseGuidanceReservation {
  if (!object(value)) return invalid()
  const nextAction = value.nextAction ?? null
  if (!uuid(value.id) || !uuid(value.workspaceId)
    || !member(value.type, ['VM', 'LLM_API_KEY']) || typeof value.displayName !== 'string'
    || !member(value.requestStatus, REQUEST_STATUSES) || !member(value.recipientStatus, RECIPIENT_STATUSES)
    || typeof value.resourceAccessible !== 'boolean'
    || !(nextAction === null || member(nextAction, ['ISSUE_KEY', 'OPEN_RESOURCE']))) return invalid()
  const target = resource(value.resource)
  if ((!value.resourceAccessible && (target !== null || nextAction !== null))
    || (value.resourceAccessible && target === null)
    || (nextAction === 'ISSUE_KEY' && (value.type !== 'LLM_API_KEY' || target?.llmStatus !== 'PENDING'))
    || (value.type === 'VM' && (target?.llmStatus != null || target?.paidProvisioningState != null))
    || (value.type === 'LLM_API_KEY' && target?.vmStatus != null)) return invalid()
  return { id: value.id, workspaceId: value.workspaceId, type: value.type, displayName: value.displayName,
    requestStatus: value.requestStatus, recipientStatus: value.recipientStatus, resource: target,
    resourceAccessible: value.resourceAccessible, nextAction }
}

/** Decode only the self-projection; never retain an arbitrary server payload. */
export function readCourseGuidance(value: unknown): CourseGuidance {
  if (!object(value) || !Array.isArray(value.courses) || !object(value.reservations)
    || !Array.isArray(value.reservations.content)) return invalid()
  const courses = value.courses.map(course)
  const ids = new Set(courses.map((row) => row.id))
  const content = value.reservations.content.map(reservation)
  const { page, size, totalElements, totalPages } = value.reservations
  if (ids.size !== courses.length || new Set(content.map((row) => row.id)).size !== content.length
    || content.some((row) => !ids.has(row.workspaceId))
    || typeof page !== 'number' || !Number.isSafeInteger(page) || page < 0
    || typeof size !== 'number' || !Number.isSafeInteger(size) || size < 1 || size > 100
    || typeof totalElements !== 'number' || !Number.isSafeInteger(totalElements) || totalElements < content.length
    || typeof totalPages !== 'number' || !Number.isSafeInteger(totalPages) || totalPages < 0
    || content.length > size) return invalid()
  return { courses, reservations: { content, page, size, totalElements, totalPages } }
}

export function fetchCourseGuidance(page: number, size: number, signal?: AbortSignal): Promise<CourseGuidance> {
  return guardNetwork(async () => {
    const parameters = { page, size } satisfies GuidanceQuery
    const query = new URLSearchParams({ page: String(parameters.page), size: String(parameters.size) })
    const response = await fetchAuthedBytes(`/api/v1${GUIDANCE_PATH}?${query}`, signal)
    // Older servers may return an HTML404 body rather than an API problem.
    if (response.status === 404) throw new CourseGuidanceUnavailable()
    const body: unknown = await response.json()
    if (!response.ok) throw toApiError(body, '수업 공간과 예약 결과를 불러오지 못했어요.')
    const result = readCourseGuidance(body)
    if (result.reservations.page !== page || result.reservations.size !== size) return invalid()
    return result
  })
}
