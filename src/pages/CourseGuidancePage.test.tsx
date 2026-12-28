import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import fixture from '../test/fixtures/course-guidance.json'
import { renderApp, currentPath } from '../test/render'
import { refreshSuccessHandler, orgViewerUser } from '../test/msw/handlers/auth'
import { server } from '../test/msw/server'
import { uuid } from '../test/msw/ids'

function legacyResponse(format: 'JSON' | 'HTML') {
  return format === 'JSON'
    ? HttpResponse.json({ code: 'NOT_FOUND', status: 404, title: '찾을 수 없어요.' }, { status: 404 })
    : HttpResponse.html('<html><body>Not Found</body></html>', { status: 404 })
}

test.each(['JSON', 'HTML'] as const)('a legacy %s endpoint leaves the home intact without a summary or popup', async (format) => {
  let requests = 0
  server.use(refreshSuccessHandler('access-user'), http.get('*/api/v1/me/course-guidance', () => {
    requests += 1
    return legacyResponse(format)
  }))
  renderApp('/console')
  await screen.findByRole('heading', { name: '대시보드' })
  await waitFor(() => expect(requests).toBe(1))
  await waitFor(() => expect(screen.queryByRole('region', { name: '수업 공간과 받은 리소스' })).not.toBeInTheDocument())
  expect(screen.getByRole('link', { name: '대기 중 신청' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '읽지 않은 알림' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.queryByText(/찾을 수 없어요|요청을 처리하지 못했어요/)).not.toBeInTheDocument()
  expect(currentPath()).toBe('/console')
})

test.each(['JSON', 'HTML'] as const)('a legacy %s endpoint offers inline workspace fallback and manual retry', async (format) => {
  let requests = 0
  server.use(refreshSuccessHandler('access-user'), http.get('*/api/v1/me/course-guidance', () => {
    requests += 1
    return requests === 1 ? legacyResponse(format) : HttpResponse.json(fixture)
  }))
  renderApp('/console/course-guidance')
  expect(await screen.findByRole('link', { name: '내 워크스페이스에서 확인' })).toHaveAttribute('href', '/console/workspaces')
  expect(screen.getByText('현재 서버에서는 수업 공간과 예약 결과 안내를 제공하지 않아요.')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: '키 발급하러 가기' })).not.toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: '새로고침' }))
  expect(await screen.findByRole('link', { name: '키 발급하러 가기' })).toBeInTheDocument()
  expect(screen.queryByText('현재 서버에서는 수업 공간과 예약 결과 안내를 제공하지 않아요.')).not.toBeInTheDocument()
  expect(requests).toBe(2)
})

test('the personal workspace home reads every current course and reopens the persistent list', async () => {
  const calls: URL[] = []
  server.use(refreshSuccessHandler('access-user'), http.get('*/api/v1/me/course-guidance', ({ request }) => {
    calls.push(new URL(request.url))
    return HttpResponse.json(fixture)
  }))
  renderApp(`/console/${uuid(7)}`)
  const card = await screen.findByRole('region', { name: '수업 공간과 받은 리소스' })
  expect(await within(card).findByRole('link', { name: '인공지능 실습 수업' })).toBeInTheDocument()
  expect(within(card).getByRole('link', { name: '클라우드 실습 수업' })).toBeInTheDocument()
  expect(calls.length).toBeGreaterThan(0)
  expect(calls.every((url) => [...url.searchParams.keys()].sort().join(',') === 'page,size')).toBe(true)
  await userEvent.click(within(card).getByRole('link', { name: '전체 보기' }))
  expect(await screen.findByRole('heading', { level: 1, name: '수업 공간과 받은 리소스' })).toBeInTheDocument()
  expect(currentPath()).toBe('/console/course-guidance')
  expect(screen.getAllByRole('link', { name: '내 워크스페이스' }).every((link) => link.getAttribute('href') === '/console/workspaces')).toBe(true)
  expect(screen.getByRole('link', { name: '← 대시보드' })).toHaveAttribute('href', '/console')
  expect(document.title).toBe('수업 공간과 받은 리소스 · Pickle')
})

test('an institution viewer uses only personal guidance and existing personal resource routes', async () => {
  const requested: string[] = []
  server.use(refreshSuccessHandler('access-org-viewer', orgViewerUser), http.get('*/api/v1/me/course-guidance', ({ request }) => {
    requested.push(new URL(request.url).pathname)
    return HttpResponse.json(fixture)
  }))
  renderApp('/console/course-guidance')
  const link = await screen.findByRole('link', { name: '키 발급하러 가기' })
  expect(link).toHaveAttribute('href', `/console/llm-keys/${fixture.reservations.content[0].resource?.id}`)
  expect(requested).toEqual(['/api/v1/me/course-guidance'])
  expect(screen.queryByRole('link', { name: /신청 상세/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('reopening the dedicated route reads current data instead of a stored seen snapshot', async () => {
  let name = '첫 조회 수업'
  let calls = 0
  server.use(refreshSuccessHandler('access-user'), http.get('*/api/v1/me/course-guidance', () => {
    calls += 1
    return HttpResponse.json({ ...fixture, courses: fixture.courses.map((row, i) => i ? row : { ...row, name }) })
  }))
  const first = renderApp('/console/course-guidance')
  await screen.findByRole('link', { name })
  first.unmount()
  name = '재접속 뒤 현재 수업'
  renderApp('/console/course-guidance')
  await screen.findByRole('link', { name })
  await waitFor(() => expect(calls).toBe(2))
  expect(screen.queryByRole('link', { name: '첫 조회 수업' })).not.toBeInTheDocument()
})
