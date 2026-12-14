import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { accountShortageAlertFixture } from '../test/account-shortage-alert-fixture'
import { refreshSuccessHandler, sysAdminUser } from '../test/msw/handlers/auth'
import { server } from '../test/msw/server'
import { currentPath, renderApp } from '../test/render'

async function openNotifications(surface: 'inbox' | 'bell') {
  server.use(refreshSuccessHandler('access-sys-admin', sysAdminUser))
  renderApp(surface === 'inbox' ? '/admin/notifications' : '/admin')
  if (surface === 'bell') {
    await userEvent.click(await screen.findByRole('button', { name: /알림/ }))
    return within(await screen.findByRole('dialog', { name: '알림' }))
  }
  return screen
}

const surfaces = ['inbox', 'bell'] as const

test.each(surfaces)('the %s waits for the current account permission and closes access after revocation', async (surface) => {
  const notification = { ...accountShortageAlertFixture(), readAt: '2026-11-02T00:00:00Z' }
  let release!: () => void
  const pending = new Promise<void>((resolve) => { release = resolve })
  let requested = false
  let revoked = false
  server.use(http.get('*/api/v1/notifications', ({ request }) => HttpResponse.json({
    content: revoked ? [] : [notification], page: 0, totalElements: revoked ? 0 : 1, totalPages: 1,
    size: Number(new URL(request.url).searchParams.get('size') ?? 20),
  })), http.get('*/api/v1/notifications/unread-count', () => HttpResponse.json({ unreadCount: 0 })),
  http.post('*/api/v1/notifications/:id/read', async () => {
    requested = true
    await pending
    revoked = true
    return HttpResponse.json({ type: 'about:blank', title: '찾을 수 없습니다', status: 404,
      code: 'RESOURCE_NOT_FOUND', detail: '현재 알림을 읽을 수 없어요.' }, { status: 404 })
  }))

  const notifications = await openNotifications(surface)
  const initialPath = currentPath()
  try {
    await userEvent.click(await notifications.findByText(notification.title))
    await waitFor(() => expect(requested).toBe(true))
    expect(currentPath()).toBe(initialPath)
  } finally { release() }

  await notifications.findByText('현재 알림을 읽을 수 없어요.')
  await waitFor(() => expect(notifications.queryByText(notification.title)).not.toBeInTheDocument())
  expect(currentPath()).toBe(initialPath)
})

test.each(surfaces)('the %s follows the fresh authorized account link and its institution', async (surface) => {
  const notification = accountShortageAlertFixture()
  server.use(http.get('*/api/v1/notifications', ({ request }) => HttpResponse.json({
    content: [notification], page: 0, totalElements: 1, totalPages: 1,
    size: Number(new URL(request.url).searchParams.get('size') ?? 20),
  })), http.post('*/api/v1/notifications/:id/read', () => HttpResponse.json({
    ...notification, readAt: '2026-11-02T00:00:00Z',
  })))

  const notifications = await openNotifications(surface)
  await userEvent.click(await notifications.findByText(notification.title))

  await screen.findByRole('heading', { name: 'AI 교육 사업 A' })
  expect(currentPath()).toBe(notification.linkPath)
})

test.each(surfaces)('the %s rejects a malformed account link in a successful read response', async (surface) => {
  const notification = accountShortageAlertFixture()
  server.use(http.get('*/api/v1/notifications', () => HttpResponse.json({
    content: [notification], page: 0, size: 20, totalElements: 1, totalPages: 1,
  })), http.post('*/api/v1/notifications/:id/read', () => HttpResponse.json({
    ...notification, linkPath: `${notification.linkPath}&returnTo=/admin`, readAt: '2026-11-02T00:00:00Z',
  })))

  const notifications = await openNotifications(surface)
  const initialPath = currentPath()
  await userEvent.click(await notifications.findByText(notification.title))

  await notifications.findByText('알림 연결 정보를 확인하지 못했어요. 다시 조회해 주세요.')
  expect(currentPath()).toBe(initialPath)
})
