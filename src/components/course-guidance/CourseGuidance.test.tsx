import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { CourseGuidance } from './CourseGuidance'
import { AuthContext, type AuthContextValue, type UserProfile } from '../../auth/auth-context'
import { setAccessToken } from '../../api/token'
import { type CourseGuidance as GuidanceResponse, readCourseGuidance } from '../../api/course-guidance'
import { COURSE_GUIDANCE_POLL_MS, COURSE_GUIDANCE_POLL_WINDOW_MS } from '../../lib/use-course-guidance'
import fixture from '../../test/fixtures/course-guidance.json'
import { regularProfile, regularProfileB } from '../../test/msw/handlers/auth'
import { mockAuthorityActor } from '../../test/msw/institution-authority'
import { server } from '../../test/msw/server'

const endpoint = '*/api/v1/me/course-guidance'
const fresh = () => readCourseGuidance(structuredClone(fixture))
const empty: GuidanceResponse = { courses: [], reservations: { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 } }

function Harness({ profile = mockAuthorityActor(regularProfile), client, summary = false }: { profile?: UserProfile; client: QueryClient; summary?: boolean }) {
  const auth: AuthContextValue = { user: profile, status: 'authenticated',
    login: async () => ({ kind: 'authenticated', user: profile }), completeMfa: async () => profile,
    refreshProfile: async () => {}, beginCredentialExchange: () => ({ generation: 0, settle: () => {} }), logout: async () => {} }
  return <MemoryRouter><QueryClientProvider client={client}><AuthContext.Provider value={auth}><CourseGuidance summary={summary} /></AuthContext.Provider></QueryClientProvider></MemoryRouter>
}

function mount() {
  setAccessToken('access-user')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return { client, ...render(<Harness client={client} />) }
}

afterEach(() => {
  vi.useRealTimers()
  focusManager.setFocused(undefined)
})

describe('current personal course guidance', () => {
  test('an unsupported reader does not disable guidance for another account', async () => {
    server.use(http.get(endpoint, ({ request }) => request.headers.get('Authorization') === 'Bearer access-user'
      ? HttpResponse.html('<html><body>Not Found</body></html>', { status: 404 }) : HttpResponse.json(fresh())))
    const view = mount()
    await screen.findByRole('link', { name: '내 워크스페이스에서 확인' })
    setAccessToken('access-user-b')
    view.rerender(<Harness client={view.client} profile={mockAuthorityActor(regularProfileB)} />)
    expect(await screen.findByRole('link', { name: '키 발급하러 가기' })).toBeInTheDocument()
    expect(screen.queryByText('현재 서버에서는 수업 공간과 예약 결과 안내를 제공하지 않아요.')).not.toBeInTheDocument()
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
  })

  test('a legacy 404 closes a previously readable snapshot', async () => {
    let supported = true
    server.use(http.get(endpoint, () => supported ? HttpResponse.json(fresh()) : HttpResponse.json({ code: 'NOT_FOUND', status: 404 }, { status: 404 })))
    mount()
    await screen.findByRole('link', { name: '키 발급하러 가기' })
    supported = false
    await userEvent.click(screen.getByRole('button', { name: '새로고침' }))
    await screen.findByRole('link', { name: '내 워크스페이스에서 확인' })
    expect(screen.queryByText('수업용 모델 키')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '키 발급하러 가기' })).not.toBeInTheDocument()
  })

  test('an empty summary stays hidden while the dedicated list explains its empty result', async () => {
    let answered = false
    server.use(http.get(endpoint, () => { answered = true; return HttpResponse.json(empty) }))
    setAccessToken('access-user')
    const view = render(<Harness summary client={new QueryClient({ defaultOptions: { queries: { retry: false } } })} />)
    await waitFor(() => expect(answered).toBe(true))
    await waitFor(() => expect(screen.queryByRole('region', { name: '수업 공간과 받은 리소스' })).not.toBeInTheDocument())
    view.unmount()
    mount()
    expect(await screen.findByText('현재 참여 중인 수업 공간과 지급 예약이 없어요.')).toBeInTheDocument()
  })

  test('a collapsed course-only summary explains its omitted courses', async () => {
    const data: GuidanceResponse = { ...empty, courses: [
      ...fresh().courses,
      { id: '00000000-0000-4000-8000-000000000014', name: '세 번째 수업', kind: 'COURSE', myRole: 'MEMBER' },
      { id: '00000000-0000-4000-8000-000000000015', name: '네 번째 수업', kind: 'COURSE', myRole: 'MEMBER' },
    ] }
    server.use(http.get(endpoint, () => HttpResponse.json(data)))
    setAccessToken('access-user')
    render(<Harness summary client={new QueryClient({ defaultOptions: { queries: { retry: false } } })} />)
    await screen.findByText('수업 공간 4개 · 예약 결과 0건')
    expect(screen.getByText('일부 항목을 보여주고 있어요. 전체 보기에서 나머지 결과를 확인할 수 있어요.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '전체 보기' })).toHaveAttribute('href', '/console/course-guidance')
    expect(screen.queryByRole('link', { name: '네 번째 수업' })).not.toBeInTheDocument()
  })

  test('keeps courses with no reservation and shows their current roles', async () => {
    server.use(http.get(endpoint, () => HttpResponse.json({ ...empty, courses: fresh().courses })))
    mount()
    expect(await screen.findByRole('link', { name: '인공지능 실습 수업' })).toHaveAttribute('href', `/console/workspaces/${fixture.courses[0].id}`)
    expect(screen.getByText('소유자')).toBeInTheDocument()
    expect(screen.getByText('이 수업 공간들에 나에게 지정된 리소스 예약은 없어요.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('distinguishes key registration from issue and actual VM creation', async () => {
    server.use(http.get(endpoint, () => HttpResponse.json(fresh())))
    mount()
    expect(await screen.findByRole('link', { name: '키 발급하러 가기' })).toHaveAttribute('href', `/console/llm-keys/${fixture.reservations.content[0].resource?.id}`)
    expect(screen.getByText('키 상태: 발급 전')).toBeInTheDocument()
    expect(screen.getByText('유료 모델 연결: 연결되지 않음')).toBeInTheDocument()
    expect(screen.getByText('VM 상태: 생성 중')).toBeInTheDocument()
    expect(screen.getByText('신청: 승인 대기 · 대상자: 승인 대기')).toBeInTheDocument()
    expect(screen.queryByText(/사용 준비 완료/)).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /신청 상세/ })).not.toBeInTheDocument()
  })

  test('shows cancellation, rejection, expiry and failure without inventing commands', async () => {
    const data = fresh()
    data.reservations.content = [
      { ...data.reservations.content[2], id: fixture.reservations.content[0].id, requestStatus: 'CANCELED', recipientStatus: 'CANCELED' },
      { ...data.reservations.content[2], id: fixture.reservations.content[1].id, requestStatus: 'REJECTED' },
      { ...data.reservations.content[2], requestStatus: 'APPROVED', recipientStatus: 'SKIPPED_EXPIRED' },
      { ...data.reservations.content[2], id: '00000000-0000-4000-8000-000000000600', requestStatus: 'APPROVED', recipientStatus: 'FAILED' },
    ]
    data.reservations.totalElements = 4
    server.use(http.get(endpoint, () => HttpResponse.json(data)))
    mount()
    expect(await screen.findByText('신청: 취소됨 · 대상자: 취소됨')).toBeInTheDocument()
    expect(screen.getByText('신청: 반려됨 · 대상자: 생성 미접수')).toBeInTheDocument()
    expect(screen.getByText('신청: 승인됨 · 대상자: 기간 지나 생성 안 함')).toBeInTheDocument()
    expect(screen.getByText('신청: 승인됨 · 대상자: 실패')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /재발송|다시 시도|생성 대기 취소/ })).not.toBeInTheDocument()
  })

  test('retains permitted expired resource details while hiding inaccessible resource data', async () => {
    const data = fresh()
    data.reservations.content[0].nextAction = 'OPEN_RESOURCE'
    data.reservations.content[0].resource!.llmStatus = 'EXPIRED'
    data.reservations.content[1] = { ...data.reservations.content[1], recipientStatus: 'CREATED', resource: null, resourceAccessible: false, nextAction: null }
    server.use(http.get(endpoint, () => HttpResponse.json(data)))
    mount()
    expect(await screen.findByText('키 상태: 만료됨')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: '리소스 상세 보기' })).toHaveLength(1)
    expect(screen.queryByText('개인 실습 서버')).not.toBeInTheDocument()
    expect(screen.getByText('현재 열 수 있는 리소스 상세가 없어요.')).toBeInTheDocument()
  })

  test('does not impose an age cutoff or seen storage on current results', async () => {
    const data = fresh()
    data.reservations.content = [data.reservations.content[0]]
    data.reservations.totalElements = 1
    server.use(http.get(endpoint, () => HttpResponse.json(data)))
    mount()
    await screen.findByText('수업용 모델 키')
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
    expect(screen.queryByText(/새로 가입|환영|확인했어요/)).not.toBeInTheDocument()
  })

  test('an error is distinct from an empty successful result and can be retried', async () => {
    let calls = 0
    server.use(http.get(endpoint, () => ++calls === 1 ? HttpResponse.json({ code: 'READ_FAILED', status: 500, title: '결과를 확인하지 못했어요.' }, { status: 500 }) : HttpResponse.json(empty)))
    mount()
    expect(await screen.findByRole('alert')).toHaveTextContent('결과를 확인하지 못했어요.')
    expect(screen.queryByText('현재 참여 중인 수업 공간과 지급 예약이 없어요.')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '새로고침' }))
    expect(await screen.findByText('현재 참여 중인 수업 공간과 지급 예약이 없어요.')).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  test('a current reader refusal closes old names and links until a successful retry', async () => {
    let allowed = true
    server.use(http.get(endpoint, () => allowed ? HttpResponse.json(fresh()) : HttpResponse.json({ code: 'FORBIDDEN', status: 403, title: '현재 결과를 조회할 수 없어요.' }, { status: 403 })))
    mount()
    await screen.findByRole('link', { name: '키 발급하러 가기' })
    allowed = false
    await userEvent.click(screen.getByRole('button', { name: '새로고침' }))
    await screen.findByRole('alert')
    expect(screen.queryByRole('link', { name: '내 워크스페이스에서 확인' })).not.toBeInTheDocument()
    expect(screen.queryByText('수업용 모델 키')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '키 발급하러 가기' })).not.toBeInTheDocument()
    allowed = true
    await userEvent.click(screen.getByRole('button', { name: '새로고침' }))
    expect(await screen.findByRole('link', { name: '키 발급하러 가기' })).toBeInTheDocument()
  })

  test('an old account response cannot populate the new account snapshot', async () => {
    let finish: (() => void) | undefined
    let started = false
    server.use(http.get(endpoint, async ({ request }) => {
      if (request.headers.get('Authorization') === 'Bearer access-user') {
        started = true
        await new Promise<void>((resolve) => { finish = resolve })
        return HttpResponse.json(fresh())
      }
      return HttpResponse.json(empty)
    }))
    const view = mount()
    await waitFor(() => expect(started).toBe(true))
    setAccessToken('access-user-b')
    view.rerender(<Harness client={view.client} profile={mockAuthorityActor(regularProfileB)} />)
    await screen.findByText('현재 참여 중인 수업 공간과 지급 예약이 없어요.')
    await act(async () => { finish?.(); await new Promise((resolve) => setTimeout(resolve, 0)) })
    expect(screen.queryByText('수업용 모델 키')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '인공지능 실습 수업' })).not.toBeInTheDocument()
  })

  test('replaces the previous page rather than borrowing its links while loading', async () => {
    let secondRequested = false
    let finish: (() => void) | undefined
    server.use(http.get(endpoint, async ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page'))
      const data = fresh()
      data.reservations.totalElements = 21
      data.reservations.totalPages = 2
      data.reservations.page = page
      if (page === 1) {
        secondRequested = true
        await new Promise<void>((resolve) => { finish = resolve })
        data.reservations.content = [{ ...data.reservations.content[2], displayName: '다음 페이지 예약' }]
      }
      return HttpResponse.json(data)
    }))
    mount()
    await screen.findByText('수업용 모델 키')
    await userEvent.click(screen.getByRole('button', { name: '다음' }))
    await waitFor(() => expect(secondRequested).toBe(true))
    expect(screen.queryByRole('link', { name: '키 발급하러 가기' })).not.toBeInTheDocument()
    await act(async () => { finish?.() })
    expect(await screen.findByText('다음 페이지 예약')).toBeInTheDocument()
    expect(screen.queryByText('수업용 모델 키')).not.toBeInTheDocument()
  })

  test('a narrow viewport keeps long names, actions and status text in wrapping rows', async () => {
    const data = fresh()
    data.courses[0].name = '아주긴수업이름'.repeat(30)
    server.use(http.get(endpoint, () => HttpResponse.json(data)))
    const width = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 320 })
    try {
      mount()
      const link = await screen.findByRole('link', { name: data.courses[0].name })
      expect(link.closest('li')).toHaveClass('flex-wrap', 'min-w-0')
      expect(screen.getByRole('link', { name: '키 발급하러 가기' }).parentElement).toHaveClass('flex-wrap')
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
    } finally { Object.defineProperty(window, 'innerWidth', { configurable: true, value: width }) }
  })

  test('moving rows poll only for a bounded foreground window and manual refresh restarts it', async () => {
    let calls = 0
    server.use(http.get(endpoint, () => { calls += 1; return HttpResponse.json(fresh()) }))
    mount()
    await screen.findByText('수업용 서버')
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
    await act(async () => { screen.getByRole('button', { name: '새로고침' }).click(); await vi.advanceTimersByTimeAsync(100) })
    const refreshed = calls
    await act(async () => { await vi.advanceTimersByTimeAsync(COURSE_GUIDANCE_POLL_MS + 100) })
    expect(calls).toBeGreaterThan(refreshed)
    await act(async () => { await vi.advanceTimersByTimeAsync(COURSE_GUIDANCE_POLL_WINDOW_MS + COURSE_GUIDANCE_POLL_MS) })
    const stopped = calls
    await act(async () => { await vi.advanceTimersByTimeAsync(COURSE_GUIDANCE_POLL_WINDOW_MS) })
    expect(calls).toBe(stopped)
    expect(stopped).toBeGreaterThan(1)
    await act(async () => { screen.getByRole('button', { name: '새로고침' }).click(); await vi.advanceTimersByTimeAsync(50) })
    expect(calls).toBeGreaterThan(stopped)
  })

  test('background tabs and settled reservations do not start repeated reads', async () => {
    let calls = 0
    const data = fresh()
    data.reservations.content = [data.reservations.content[2]]
    data.reservations.totalElements = 1
    server.use(http.get(endpoint, () => { calls += 1; return HttpResponse.json(data) }))
    mount()
    await screen.findByText('추가 실습 서버')
    vi.useFakeTimers()
    focusManager.setFocused(false)
    await act(async () => { await vi.advanceTimersByTimeAsync(COURSE_GUIDANCE_POLL_WINDOW_MS * 2) })
    expect(calls).toBe(1)
    expect(within(screen.getByRole('region', { name: '내 예약 결과' })).queryByRole('link')).not.toBeInTheDocument()
  })

  test('a moving VM does not poll in a background tab', async () => {
    let calls = 0
    focusManager.setFocused(false)
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    server.use(http.get(endpoint, () => { calls += 1; return HttpResponse.json(fresh()) }))
    mount()
    await screen.findByText('VM 상태: 생성 중')
    await act(async () => { await vi.advanceTimersByTimeAsync(COURSE_GUIDANCE_POLL_MS * 4) })
    expect(calls).toBe(1)
  })
})
