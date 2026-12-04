import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'
import { orgAdminUser, refreshSuccessHandler, regularUser } from '../test/msw/handlers/auth'
import { AGENTIC_COURSE_ID, courseReportFixture, courseReportListFixture } from '../test/msw/handlers/course-reports'
import { server } from '../test/msw/server'
import { currentPath, renderApp } from '../test/render'
import { attentionGroups, formatWon, lastUsedLabel, studentStatus } from '../components/course-report/course-report-format'

describe('수업 리포트', () => {
  test('기관 관리자는 메뉴에서 수업 목록을 열고 카드로 상세에 들어가요', async () => {
    server.use(refreshSuccessHandler('access-org-admin', orgAdminUser))
    renderApp('/admin/course-reports')
    const nav = (await screen.findAllByRole('navigation', { name: '관리자 메뉴' }))[0]
    expect(within(nav).getByRole('link', { name: '수업 리포트' })).toBeInTheDocument()

    const card = await screen.findByRole('link', { name: /에이전틱AI프로젝트/ })
    expect(within(card).getByText('8명 중 6명')).toBeInTheDocument()
    expect(within(card).getByText('담당 김교수')).toBeInTheDocument()

    await userEvent.click(card)
    expect(currentPath()).toContain(`/admin/course-reports/${AGENTIC_COURSE_ID}`)
    expect(await screen.findByRole('heading', { name: '에이전틱AI프로젝트' })).toBeInTheDocument()
    expect(screen.getByText(/확인이 필요한 학생이/)).toBeInTheDocument()

    const cards = screen.getByRole('region', { name: '확인이 필요한 학생' })
    expect(within(within(cards).getByRole('list', { name: '오늘 한도 도달 학생' })).getByText('최유나')).toBeInTheDocument()
    expect(within(within(cards).getByRole('list', { name: '예산 80% 이상 학생' })).getByText('김서윤')).toBeInTheDocument()
    expect(within(within(cards).getByRole('list', { name: '이번 기간 미사용 학생' })).getAllByRole('listitem')).toHaveLength(2)
    expect(within(cards).queryByRole('list', { name: '소유자 없음 학생' })).not.toBeInTheDocument()

    const table = screen.getByRole('columnheader', { name: '순위' }).closest('table')!
    const rows = within(table).getAllByRole('row')
    expect(within(rows[1]).getByText('김서윤')).toBeInTheDocument()
    expect(within(rows[1]).getByText('412회')).toBeInTheDocument()
  })

  test('기간을 바꾸면 그 기간으로 다시 불러와요', async () => {
    const seen: string[] = []
    server.use(
      refreshSuccessHandler('access-org-admin', orgAdminUser),
      http.get('*/api/v1/admin/course-reports/:workspaceId', ({ request, params }) => {
        const days = new URL(request.url).searchParams.get('days') ?? '7'
        seen.push(days)
        return HttpResponse.json(courseReportFixture(String(params.workspaceId), Number(days) as 7 | 30 | 90))
      }),
    )
    renderApp(`/admin/course-reports/${AGENTIC_COURSE_ID}`)
    await screen.findByRole('heading', { name: '에이전틱AI프로젝트' })
    await userEvent.click(screen.getByRole('button', { name: '최근 30일' }))
    expect(await screen.findByText(/최근 30일/, { selector: 'strong' })).toBeInTheDocument()
    expect(seen).toEqual(['7', '30'])
    expect(currentPath()).toContain('days=30')
  })

  test('금액 권한이 없으면 금액 대신 권한 없음을 보여 줘요', async () => {
    const list = courseReportListFixture()
    list.financeVisible = false
    list.courses = list.courses.map((course) => ({ ...course, costUsd: null }))
    server.use(
      refreshSuccessHandler('access-org-admin', orgAdminUser),
      http.get('*/api/v1/admin/course-reports', () => HttpResponse.json(list)),
    )
    renderApp('/admin/course-reports')
    const card = await screen.findByRole('link', { name: /에이전틱AI프로젝트/ })
    expect(within(card).getByText('권한 없음')).toBeInTheDocument()
  })

  test('일반 사용자는 관리자 화면에 들어올 수 없어요', async () => {
    server.use(refreshSuccessHandler('access-user', regularUser))
    renderApp('/admin/course-reports')
    await waitFor(() => expect(currentPath()).not.toContain('/admin/course-reports'))
    expect(screen.queryByRole('link', { name: /에이전틱AI프로젝트/ })).not.toBeInTheDocument()
  })
})

describe('수업 리포트 표기', () => {
  test('원화는 10원 단위로 어림하고 아주 작은 값은 미만으로 적어요', () => {
    expect(formatWon(0)).toBe('0원')
    expect(formatWon(0.001)).toBe('10원 미만')
    expect(formatWon(21.6)).toBe('약 30,240원')
    expect(formatWon(null)).toBe('권한 없음')
  })

  test('마지막 사용일은 오늘, 어제, 며칠 전으로 읽어요', () => {
    expect(lastUsedLabel('2026-12-03', '2026-12-03')).toBe('오늘')
    expect(lastUsedLabel('2026-12-02', '2026-12-03')).toBe('어제')
    expect(lastUsedLabel('2026-11-18', '2026-12-03')).toBe('15일 전')
    expect(lastUsedLabel(null, '2026-12-03')).toBe('사용 기록 없음')
  })

  test('상태는 가장 급한 것 하나만 골라요', () => {
    const base = courseReportFixture(AGENTIC_COURSE_ID)!.students[0]
    expect(studentStatus({ ...base, quotaExhausted: true, creditUsage: 19 }).label).toBe('오늘 한도 도달')
    expect(studentStatus({ ...base, quotaExhausted: false, creditLimit: 20, creditUsage: 17 }).label).toBe('예산 거의 소진')
    expect(studentStatus({ ...base, creditUsage: 1, requests: 0 }).label).toBe('이번 기간 미사용')
    expect(studentStatus({ ...base, creditUsage: 1, keyCount: 0, activeKeyCount: 0, vmCount: 1 }).label).toBe('서버만 사용')
    expect(studentStatus({ ...base, userId: null }).label).toBe('소유자 없음')
    expect(studentStatus({ ...base, creditUsage: 1 }).label).toBe('정상')
  })

  test('확인 카드는 비어 있는 묶음을 빼고 정해진 순서로 나와요', () => {
    const base = courseReportFixture(AGENTIC_COURSE_ID)!.students[0]
    const groups = attentionGroups([
      { ...base, name: '가', creditUsage: 1, requests: 0 },
      { ...base, name: '나', quotaExhausted: true },
      { ...base, name: '다', creditUsage: 1 },
    ])
    expect(groups.map((group) => [group.title, group.names])).toEqual([['오늘 한도 도달', ['나']], ['이번 기간 미사용', ['가']]])
  })
})
