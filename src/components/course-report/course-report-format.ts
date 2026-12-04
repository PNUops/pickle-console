import type { BadgeVariant } from '../ui'
import type { AdminCourseReportStudent, AdminLlmUsageDays } from '../../api/queries'

/**
 * 원화 환산에 쓰는 어림 환율. 교수님과 비전공자가 달러 소수점보다 원화를 바로
 * 읽기 때문에 화면에는 원화를 크게, 실제 보고 금액(USD)은 작게 함께 보여 준다.
 */
export const KRW_PER_USD = 1_400

export const DAY_OPTIONS: readonly AdminLlmUsageDays[] = [7, 30, 90]

export function parseReportDays(raw: string | null): AdminLlmUsageDays {
  const value = Number(raw)
  return value === 30 || value === 90 ? value : 7
}

export function periodLabel(days: number): string {
  return `최근 ${days}일`
}

export function formatCount(value: number): string {
  return value.toLocaleString('ko-KR')
}

/** 0원은 0원, 10원 미만은 "10원 미만", 그 밖은 10원 단위로 반올림한 원화. */
export function formatWon(usd: number | null | undefined): string {
  if (usd == null) return '권한 없음'
  if (usd === 0) return '0원'
  const won = usd * KRW_PER_USD
  if (won < 10) return '10원 미만'
  return `약 ${(Math.round(won / 10) * 10).toLocaleString('ko-KR')}원`
}

export function formatUsd(usd: number | null | undefined): string {
  if (usd == null) return ''
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** 토큰은 비전공자에게 낯설어 "글자량"으로 풀고 만 단위로 줄인다. */
export function formatTokens(value: number): string {
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(1)}억`
  if (value >= 10_000) return `${(value / 10_000).toFixed(value >= 1_000_000 ? 0 : 1)}만`
  return formatCount(value)
}

export function formatMemoryGb(memoryMb: number): string {
  const gb = memoryMb / 1024
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)}GB`
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

/** 마지막 사용일을 기준일(보고서의 마지막 날)에서 센 말로. */
export function lastUsedLabel(lastUsedDay: string | null | undefined, today: string): string {
  if (!lastUsedDay) return '사용 기록 없음'
  const gap = daysBetween(lastUsedDay, today)
  if (gap <= 0) return '오늘'
  if (gap === 1) return '어제'
  return `${gap}일 전`
}

export function creditRatio(student: Pick<AdminCourseReportStudent, 'creditLimit' | 'creditUsage'>): number | null {
  if (student.creditLimit == null || student.creditLimit <= 0) return null
  return Math.min(1, Math.max(0, (student.creditUsage ?? 0) / student.creditLimit))
}

export type AttentionKey = 'quota' | 'budget' | 'idle' | 'unowned'

export interface StudentStatus {
  label: string
  variant: BadgeVariant
  /** 관리자가 손봐야 하는 상태면 그 묶음. 정상이면 null. */
  attention: AttentionKey | null
}

/** 학생 한 줄의 상태. 가장 급한 것 하나만 고른다. */
export function studentStatus(student: AdminCourseReportStudent): StudentStatus {
  if (student.userId == null) return { label: '소유자 없음', variant: 'neutral', attention: 'unowned' }
  if (student.quotaExhausted) return { label: '오늘 한도 도달', variant: 'danger', attention: 'quota' }
  const ratio = creditRatio(student)
  if (ratio != null && ratio >= 0.8) return { label: '예산 거의 소진', variant: 'warning', attention: 'budget' }
  if (student.activeKeyCount > 0 && student.requests === 0) return { label: '이번 기간 미사용', variant: 'neutral', attention: 'idle' }
  if (student.keyCount === 0 && student.vmCount > 0) return { label: '서버만 사용', variant: 'info', attention: null }
  return { label: '정상', variant: 'success', attention: null }
}

export interface AttentionGroup {
  key: AttentionKey
  title: string
  /** 관리자가 할 일. 짧게. */
  action: string
  tone: 'danger' | 'warning' | 'neutral'
  names: string[]
}

const ATTENTION_ORDER: readonly Omit<AttentionGroup, 'names'>[] = [
  { key: 'quota', title: '오늘 한도 도달', action: '한도 늘리기 검토', tone: 'danger' },
  { key: 'budget', title: '예산 80% 이상', action: '예산 추가 검토', tone: 'warning' },
  { key: 'idle', title: '이번 기간 미사용', action: '키 회수 검토', tone: 'neutral' },
  { key: 'unowned', title: '소유자 없음', action: '소유자 지정', tone: 'neutral' },
]

/** 확인이 필요한 학생을 상태별로 묶는다. 비어 있는 묶음은 빠진다. */
export function attentionGroups(students: AdminCourseReportStudent[]): AttentionGroup[] {
  const names = new Map<AttentionKey, string[]>()
  for (const student of students) {
    const key = studentStatus(student).attention
    if (key == null) continue
    names.set(key, [...(names.get(key) ?? []), student.name ?? '이름 없음'])
  }
  return ATTENTION_ORDER.filter((group) => names.has(group.key)).map((group) => ({ ...group, names: names.get(group.key)! }))
}
