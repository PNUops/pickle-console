import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'
import { orgAdminUser, refreshSuccessHandler, regularUser } from '../test/msw/handlers/auth'
import { liveUsageFixture } from '../test/msw/handlers/live-usage'
import { server } from '../test/msw/server'
import { currentPath, renderApp } from '../test/render'
import { agoLabel, uptimeLabel, usageTone } from '../components/live-usage/live-format'

describe('실시간 현황', () => {
  test('기관 관리자는 메뉴에서 열고 최근 요청과 바쁜 서버를 봐요', async () => {
    server.use(refreshSuccessHandler('access-org-admin', orgAdminUser))
    renderApp('/admin/live-usage')
    const nav = (await screen.findAllByRole('navigation', { name: '관리자 메뉴' }))[0]
    expect(within(nav).getByRole('link', { name: '실시간 현황' })).toBeInTheDocument()

    expect(await screen.findByRole('heading', { name: '지금 쓰는 사람' })).toBeInTheDocument()
    expect(screen.getByText('LLM 지금 처리 중')).toBeInTheDocument()
    expect(screen.getByText('5건')).toBeInTheDocument()
    expect(screen.getByText('9 / 14대')).toBeInTheDocument()

    const consumers = screen.getByRole('table', { name: '최근 15분 많이 쓴 사람' })
    const first = within(consumers).getAllByRole('row')[1]
    expect(within(first).getByText('김서윤')).toBeInTheDocument()
    expect(within(first).getByText('61회')).toBeInTheDocument()
    expect(within(first).getByText('한도 초과 3')).toBeInTheDocument()
    expect(within(first).getByText('방금')).toBeInTheDocument()

    const servers = screen.getByRole('table', { name: 'CPU를 많이 쓰는 서버' })
    expect(within(servers).getByRole('progressbar', { name: 'agent-lab-01 CPU 사용률' })).toHaveAttribute('aria-valuenow', '97')
    expect(within(servers).getAllByText('읽지 못함')).toHaveLength(2)
    expect(screen.getByText('켜진 서버 9대 중 1대의 사용률을 읽지 못했어요.')).toBeInTheDocument()
  })

  test('요청과 서버가 없으면 빈 상태를 말로 보여 줘요', async () => {
    const empty = liveUsageFixture()
    empty.llm.minutes = empty.llm.minutes.map((minute) => ({ ...minute, requests: 0, problems: 0, tokens: 0 }))
    empty.llm.windows = empty.llm.windows.map((window) => ({ ...window, requests: 0, succeeded: 0, rateLimited: 0, failed: 0, activeKeys: 0, avgLatencyMs: null }))
    empty.llm.topConsumers = []
    empty.llm.lastRequestAt = null
    empty.llm.gateway = null
    empty.vms = { ...empty.vms, running: 0, measured: 0, busy: 0, complete: true, top: [] }
    server.use(
      refreshSuccessHandler('access-org-admin', orgAdminUser),
      http.get('*/api/v1/admin/live-usage', () => HttpResponse.json(empty)),
    )
    renderApp('/admin/live-usage')
    expect(await screen.findByText('최근 15분 동안 AI 요청이 없어요.')).toBeInTheDocument()
    expect(screen.getByText('최근 1시간 동안 AI 요청이 없어요.')).toBeInTheDocument()
    expect(screen.getByText('켜져 있는 서버가 없어요.')).toBeInTheDocument()
    expect(screen.getByText('보고 없음')).toBeInTheDocument()
  })

  test('일반 사용자는 들어올 수 없어요', async () => {
    server.use(refreshSuccessHandler('access-regular', regularUser))
    renderApp('/admin/live-usage')
    await waitFor(() => expect(currentPath()).not.toContain('/admin/live-usage'))
  })

  test('시간과 사용률을 쉬운 말로 바꿔요', () => {
    const now = '2026-12-04T03:00:00Z'
    expect(agoLabel('2026-12-04T02:59:55Z', now)).toBe('방금')
    expect(agoLabel('2026-12-04T02:59:20Z', now)).toBe('40초 전')
    expect(agoLabel('2026-12-04T02:57:00Z', now)).toBe('3분 전')
    expect(agoLabel(null, now)).toBe('기록 없음')
    expect(uptimeLabel(1_800)).toBe('30분')
    expect(uptimeLabel(7_200)).toBe('2시간')
    expect(uptimeLabel(200_000)).toBe('2일')
    expect(usageTone(96)).toBe('danger')
    expect(usageTone(85)).toBe('warning')
    expect(usageTone(null)).toBe('normal')
  })
})
