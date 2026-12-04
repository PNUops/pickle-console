import { http, HttpResponse, type RequestHandler } from 'msw'
import type { AdminCourseReport, AdminCourseReportList, AdminCourseReportStudent, AdminLlmUsageDays } from '../../../api/queries'
import { canQueryWork, SYS_READERS } from '../../../auth/institution-authority'
import { mockAuthorityActor } from '../institution-authority'
import { uuid } from '../ids'
import { ACCESS_TOKENS, problemResponse } from './auth'

const TO = '2026-12-03'
export const COURSE_REPORT_ORG_ID = uuid(1)
export const AGENTIC_COURSE_ID = uuid(9101)
export const GRAPHICS_COURSE_ID = uuid(9102)

function student(index: number, name: string, requests: number, extra: Partial<AdminCourseReportStudent> = {}): AdminCourseReportStudent {
  return {
    userId: uuid(9200 + index), name, keyCount: 1, activeKeyCount: 1, requests,
    inputTokens: requests * 900, outputTokens: requests * 120, costUsd: requests * 0.0094,
    dailyTokens: 1_000_000, quotaExhausted: false, creditLimit: 20, creditUsage: requests * 0.0094 * 4,
    lastUsedDay: requests > 0 ? TO : null, vmCount: 0, runningVmCount: 0, vcpu: 0, memoryMb: 0, diskGb: 0,
    ...extra,
  }
}

const AGENTIC_STUDENTS: AdminCourseReportStudent[] = [
  student(1, '김서윤', 412, { creditUsage: 16.4, quotaExhausted: false }),
  student(2, '이준호', 356, { vmCount: 1, runningVmCount: 1, vcpu: 2, memoryMb: 4096, diskGb: 32 }),
  student(3, '박지민', 301),
  student(4, '최유나', 248, { quotaExhausted: true }),
  student(5, '정민재', 215, { lastUsedDay: '2026-12-01' }),
  student(6, '한소희', 190),
  student(7, '강도윤', 0, { lastUsedDay: '2026-11-18' }),
  student(8, '서예린', 0, { lastUsedDay: null, vmCount: 1, runningVmCount: 1, vcpu: 1, memoryMb: 2048, diskGb: 32 }),
]

function sum(rows: AdminCourseReportStudent[], field: 'requests' | 'inputTokens' | 'outputTokens'): number {
  return rows.reduce((total, row) => total + row[field], 0)
}

function money(rows: AdminCourseReportStudent[], field: 'costUsd' | 'creditLimit' | 'creditUsage'): number {
  return Math.round(rows.reduce((total, row) => total + (row[field] ?? 0), 0) * 100) / 100
}

function from(days: number): string {
  const date = new Date(`${TO}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - days + 1)
  return date.toISOString().slice(0, 10)
}

function daily(days: number, total: number) {
  const weights = Array.from({ length: days }, (_value, index) => 1 + ((index * 7) % 5) + (index >= days - 3 ? 4 : 0))
  const weightSum = weights.reduce((a, b) => a + b, 0)
  return weights.map((weight, index) => {
    const date = new Date(`${from(days)}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)
    const requests = Math.round((total * weight) / weightSum)
    return { day: date.toISOString().slice(0, 10), requests, inputTokens: requests * 900, outputTokens: requests * 120, costUsd: Math.round(requests * 0.0094 * 100) / 100 }
  })
}

export function courseReportFixture(workspaceId: string, days: AdminLlmUsageDays = 7): AdminCourseReport | null {
  if (workspaceId !== AGENTIC_COURSE_ID && workspaceId !== GRAPHICS_COURSE_ID) return null
  const agentic = workspaceId === AGENTIC_COURSE_ID
  const scale = days / 7
  const students = (agentic ? AGENTIC_STUDENTS : AGENTIC_STUDENTS.slice(2, 5).map((row) => ({ ...row, requests: Math.round(row.requests / 6), creditLimit: 0, creditUsage: null })))
    .map((row) => {
      const requests = Math.round(row.requests * scale)
      return { ...row, requests, inputTokens: requests * 900, outputTokens: requests * 120, costUsd: Math.round(requests * 0.0094 * 100) / 100 }
    })
  const people = students.filter((row) => row.userId != null)
  return {
    generatedAt: `${TO}T12:00:00+09:00`, timezone: 'Asia/Seoul', from: from(days), to: TO, days, financeVisible: true,
    workspaceId, name: agentic ? '에이전틱AI프로젝트' : '컴퓨터그래픽스', ownerNames: [agentic ? '김교수' : '이교수'],
    totals: {
      students: people.length, activeStudents: people.filter((row) => row.requests > 0).length,
      requests: sum(students, 'requests'), inputTokens: sum(students, 'inputTokens'), outputTokens: sum(students, 'outputTokens'),
      costUsd: money(students, 'costUsd'), creditLimit: money(students, 'creditLimit') || null, creditUsage: money(students, 'creditUsage') || null,
      vmCount: students.reduce((a, row) => a + row.vmCount, 0), runningVmCount: students.reduce((a, row) => a + row.runningVmCount, 0),
      vcpu: students.reduce((a, row) => a + row.vcpu, 0), memoryMb: students.reduce((a, row) => a + row.memoryMb, 0),
    },
    daily: daily(days, sum(students, 'requests')),
    students: [...students].sort((a, b) => b.requests - a.requests),
  }
}

export function courseReportListFixture(days: AdminLlmUsageDays = 7): AdminCourseReportList {
  const courses = [AGENTIC_COURSE_ID, GRAPHICS_COURSE_ID].map((id) => courseReportFixture(id, days)!).map((report) => ({
    workspaceId: report.workspaceId, name: report.name, ownerNames: report.ownerNames,
    students: report.totals.students, activeStudents: report.totals.activeStudents, requests: report.totals.requests,
    inputTokens: report.totals.inputTokens, outputTokens: report.totals.outputTokens, costUsd: report.totals.costUsd,
    vmCount: report.totals.vmCount, runningVmCount: report.totals.runningVmCount, vcpu: report.totals.vcpu,
    memoryMb: report.totals.memoryMb, lastUsedDay: TO,
  }))
  return { generatedAt: `${TO}T12:00:00+09:00`, timezone: 'Asia/Seoul', from: from(days), to: TO, days, financeVisible: true, courses }
}

function guard(request: Request): { days: AdminLlmUsageDays; orgId: string | null } | Response {
  const url = new URL(request.url)
  const rawDays = url.searchParams.get('days') ?? '7'
  if (!['7', '30', '90'].includes(rawDays)) return problemResponse({ status: 422, title: '기간을 확인해 주세요.', code: 'VALIDATION_FAILED' })
  const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const profile = ACCESS_TOKENS[token]
  const actor = profile ? mockAuthorityActor(profile) : null
  const orgId = url.searchParams.get('orgId')
  if (!actor || !canQueryWork(actor, ['llm.observe'], { orgId }, SYS_READERS)) {
    return problemResponse({ status: 403, title: '접근 권한이 없어요', code: 'ACCESS_DENIED' })
  }
  return { days: Number(rawDays) as AdminLlmUsageDays, orgId }
}

export const courseReportHandlers: RequestHandler[] = [
  http.get('*/api/v1/admin/course-reports', ({ request }) => {
    const checked = guard(request)
    if (checked instanceof Response) return checked
    const list = courseReportListFixture(checked.days)
    if (checked.orgId && checked.orgId !== COURSE_REPORT_ORG_ID) list.courses = []
    return HttpResponse.json(list)
  }),
  http.get('*/api/v1/admin/course-reports/:workspaceId', ({ request, params }) => {
    const checked = guard(request)
    if (checked instanceof Response) return checked
    const report = courseReportFixture(String(params.workspaceId), checked.days)
    if (!report || (checked.orgId && checked.orgId !== COURSE_REPORT_ORG_ID)) {
      return problemResponse({ status: 404, title: '리소스를 찾을 수 없어요', code: 'RESOURCE_NOT_FOUND' })
    }
    return HttpResponse.json(report)
  }),
]
