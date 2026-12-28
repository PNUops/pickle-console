import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'
import { orgAdminUser, refreshSuccessHandler, regularUser } from '../test/msw/handlers/auth'
import { liveUsageFixture } from '../test/msw/handlers/live-usage'
import { server } from '../test/msw/server'
import { currentPath, renderApp } from '../test/render'
import { agoLabel, uptimeLabel, usageTone } from '../components/live-usage/live-format'

describe('실시간 현황', () => {
  test('기관 관리자는 메뉴에서 열고 상태와 많이 쓰는 사람, 바쁜 서버와 노는 서버를 봐요', async () => {
    server.use(refreshSuccessHandler('access-org-admin', orgAdminUser))
    renderApp('/admin/live-usage')
    const nav = (await screen.findAllByRole('navigation', { name: '관리자 메뉴' }))[0]
    expect(within(nav).getByRole('link', { name: '실시간 현황' })).toBeInTheDocument()

    expect(await screen.findByRole('heading', { name: '지금 쓰는 사람' })).toBeInTheDocument()
    expect(await screen.findByText('LIVE')).toBeInTheDocument()
    expect(screen.getAllByText('바쁜 서버 1대')).toHaveLength(2)
    expect(screen.getByText('LLM 지금 처리 중')).toBeInTheDocument()
    expect(screen.getByText('/ 14대')).toBeInTheDocument()

    const consumers = screen.getByRole('list', { name: '최근 15분 많이 쓴 사람' })
    const first = within(consumers).getAllByRole('listitem')[0]
    expect(within(first).getByText('김서윤')).toBeInTheDocument()
    expect(within(first).getByText(/^61회, 전체의/)).toBeInTheDocument()
    expect(within(first).getByText('한도 초과 3')).toBeInTheDocument()
    expect(within(first).getByText('방금')).toBeInTheDocument()

    const busy = screen.getByRole('list', { name: '바쁜 서버' })
    expect(within(busy).getByRole('button', { name: 'agent-lab-01 자세히 보기' })).toBeInTheDocument()
    expect(within(busy).getByText('91%')).toBeInTheDocument()
    expect(within(busy).getByText('지금 97%')).toBeInTheDocument()
    const idle = screen.getByRole('list', { name: '노는 서버' })
    expect(within(idle).getAllByRole('listitem')).toHaveLength(2)
    expect(within(idle).getByText('5일 20시간 켜짐')).toBeInTheDocument()
    expect(within(idle).getByText('0.4%')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: '보통 서버' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /보통 2/ }))
    const normal = screen.getByRole('list', { name: '보통 서버' })
    expect(within(normal).getByText('메모리 93%')).toBeInTheDocument()
    expect(screen.getByText('며칠째 거의 쓰지 않는 서버가', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('1대는 하이퍼바이저에서 실행 중인지 확인하지 못했어요.')).toBeInTheDocument()
    expect(screen.getByText('실행 확인')).toBeInTheDocument()
  })

  test('서버를 누르면 최근 1시간 그래프와 상세 화면 링크를 보여 줘요', async () => {
    server.use(refreshSuccessHandler('access-org-admin', orgAdminUser))
    renderApp('/admin/live-usage')
    await userEvent.click(await screen.findByRole('button', { name: 'agent-lab-01 자세히 보기' }))
    const panel = await screen.findByRole('dialog', { name: 'agent-lab-01' })
    expect(await within(panel).findByRole('img', { name: 'CPU' })).toBeInTheDocument()
    expect(within(panel).getByRole('img', { name: '디스크 I/O' })).toBeInTheDocument()
    expect(within(panel).getByText('이준호')).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: '서버 상세 화면' }).getAttribute('href')).toMatch(/^\/admin\/vms\//)
  })

  test('사람을 누르면 최근 요청을 최근 것부터 보여 줘요', async () => {
    server.use(refreshSuccessHandler('access-org-admin', orgAdminUser))
    renderApp('/admin/live-usage')
    await userEvent.click(await screen.findByRole('button', { name: '김서윤 자세히 보기' }))
    const panel = await screen.findByRole('dialog', { name: '김서윤' })
    const requests = await within(panel).findByRole('list', { name: '최근 요청' })
    expect(within(requests).getAllByRole('listitem')).toHaveLength(12)
    expect(within(panel).getByText('성공 58')).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: '사용자 지원 화면' }).getAttribute('href')).toMatch(/^\/admin\/users\//)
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
    expect(screen.getByText('게이트웨이 보고가 30초 넘게 없어요.')).toBeInTheDocument()
  })

  test('실행을 확인한 서버는 사용률이 비어도 경고하지 않고, 확인하지 못한 서버만 알려 줘요', async () => {
    const confirmed = liveUsageFixture()
    confirmed.vms = { ...confirmed.vms, running: 5, measured: 5, busy: 0, idle: 0, complete: true, top: confirmed.vms.top.map((vm) => ({ ...vm, busy: false, idle: false })) }
    server.use(
      refreshSuccessHandler('access-org-admin', orgAdminUser),
      http.get('*/api/v1/admin/live-usage', () => HttpResponse.json(confirmed)),
    )
    const view = renderApp('/admin/live-usage')
    expect(await screen.findByText('서버 정상')).toBeInTheDocument()
    expect(screen.queryByText(/실행 중인지 확인하지 못했어요/)).not.toBeInTheDocument()
    // data-lit-01 is confirmed running but has no CPU figure; it keeps the existing empty display
    await userEvent.click(screen.getByRole('button', { name: /보통 / }))
    const row = within(screen.getByRole('list', { name: '보통 서버' })).getByRole('button', { name: 'data-lit-01 자세히 보기' })
    expect(within(row).getByText('?')).toBeInTheDocument()
    view.unmount()

    const partial = liveUsageFixture()
    partial.vms = { ...partial.vms, running: 5, measured: 4, busy: 0, complete: false, top: partial.vms.top.map((vm) => ({ ...vm, busy: false })) }
    server.use(http.get('*/api/v1/admin/live-usage', () => HttpResponse.json(partial)))
    renderApp('/admin/live-usage')
    expect(await screen.findByText('일부 서버 실행 확인 안 됨')).toBeInTheDocument()
    expect(screen.getByText('1대는 하이퍼바이저에서 실행 중인지 확인하지 못했어요.')).toBeInTheDocument()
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
