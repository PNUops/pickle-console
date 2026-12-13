import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'
import {
  orgAdminUser,
  orgViewerUser,
  refreshSuccessHandler,
  sysAdminUser,
} from '../test/msw/handlers/auth'
import { server } from '../test/msw/server'
import { currentPath, renderApp } from '../test/render'
import { uuid } from '../test/msw/ids'

describe('감사 로그', () => {
  test('커서로 다음 쪽과 이전 쪽을 오가고 필터를 바꾸면 최신 기록부터 다시 읽는다', async () => {
    const user = userEvent.setup()
    const seen: (string | null)[] = []
    const row = (id: number, email: string) => ({
      id: uuid(id), actorId: uuid(5), actorEmail: email, actorName: `행위자 ${id}`, actorRole: 'SYS_ADMIN',
      action: 'setting.update', targetType: 'setting', targetId: String(id), detail: null, ip: null,
      createdAt: '2026-07-13T10:00:00+09:00',
    })
    server.use(
      refreshSuccessHandler('access-sys-admin', sysAdminUser),
      http.get('*/api/v1/admin/audit/cursor', ({ request }) => {
        const url = new URL(request.url)
        const cursor = url.searchParams.get('cursor')
        seen.push(cursor)
        return cursor === 'next-1'
          ? HttpResponse.json({ content: [row(902, 'second@pusan.ac.kr')], size: 20, hasNext: false, nextCursor: null })
          : HttpResponse.json({ content: [row(901, 'first@pusan.ac.kr')], size: 20, hasNext: true, nextCursor: 'next-1' })
      }),
    )
    renderApp('/admin/audit')

    expect(await screen.findByText('first@pusan.ac.kr')).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: '감사 로그 쪽 이동' })
    expect(within(nav).getByText('1쪽')).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: '이전' })).toBeDisabled()
    await user.click(within(nav).getByRole('button', { name: '다음' }))
    expect(await screen.findByText('second@pusan.ac.kr')).toBeInTheDocument()
    expect(within(nav).getByText('2쪽')).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: '다음' })).toBeDisabled()
    await user.click(within(nav).getByRole('button', { name: '이전' }))
    expect(await screen.findByText('first@pusan.ac.kr')).toBeInTheDocument()
    await user.click(within(nav).getByRole('button', { name: '다음' }))
    await screen.findByText('second@pusan.ac.kr')
    await user.selectOptions(screen.getByLabelText('동작 필터'), 'setting.update')
    expect(await screen.findByText('first@pusan.ac.kr')).toBeInTheDocument()
    expect(seen.at(-1)).toBeNull()
    expect(seen).toContain('next-1')
    // returning to the earlier filters starts from the newest record too, not from page 2
    await user.selectOptions(screen.getByLabelText('동작 필터'), '')
    await waitFor(() => expect(within(nav).queryByText('2쪽')).not.toBeInTheDocument())
    expect(await screen.findByText('first@pusan.ac.kr')).toBeInTheDocument()
    expect(screen.queryByText('second@pusan.ac.kr')).not.toBeInTheDocument()
    expect(seen.at(-1)).toBeNull()
  })

  test('다음 쪽을 읽지 못해도 쪽 이동이 남아 이전 쪽으로 돌아간다', async () => {
    const user = userEvent.setup()
    server.use(
      refreshSuccessHandler('access-sys-admin', sysAdminUser),
      http.get('*/api/v1/admin/audit/cursor', ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')
        if (cursor === 'next-1') return HttpResponse.json({ status: 503, title: '잠시 뒤 다시 시도해 주세요' }, { status: 503 })
        return HttpResponse.json({
          content: [{
            id: uuid(911), actorId: uuid(5), actorEmail: 'first@pusan.ac.kr', actorName: '행위자', actorRole: 'SYS_ADMIN',
            action: 'setting.update', targetType: 'setting', targetId: '911', detail: null, ip: null,
            createdAt: '2026-07-13T10:00:00+09:00',
          }],
          size: 20, hasNext: true, nextCursor: 'next-1',
        })
      }),
    )
    renderApp('/admin/audit')

    expect(await screen.findByText('first@pusan.ac.kr')).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: '감사 로그 쪽 이동' })
    await user.click(within(nav).getByRole('button', { name: '다음' }))
    await waitFor(() => expect(screen.queryByText('first@pusan.ac.kr')).not.toBeInTheDocument())
    const after = screen.getByRole('navigation', { name: '감사 로그 쪽 이동' })
    expect(within(after).getByText('2쪽')).toBeInTheDocument()
    await user.click(within(after).getByRole('button', { name: '이전' }))
    expect(await screen.findByText('first@pusan.ac.kr')).toBeInTheDocument()
  })

  test('SYS_ADMIN은 전체 기록과 행위자 역할 배지를 본다', async () => {
    server.use(refreshSuccessHandler('access-sys-admin', sysAdminUser))
    renderApp('/admin/audit')

    await screen.findByRole('heading', { name: '감사 로그' })
    // 시스템 관리자 설정 변경 행 (이름은 상단 사용자 메뉴에도 있어 이메일로 특정)
    const row = (await screen.findByText('sysadmin.lee@pusan.ac.kr')).closest('tr')!
    expect(within(row).getByText('설정 변경')).toBeInTheDocument()
    expect(within(row).getByText('setting:ssh_gateway_enabled')).toBeInTheDocument()
    expect(within(row).getByText('시스템 관리자')).toBeInTheDocument()
    // 타 기관(org 2) 행도 보인다.
    expect(screen.getByText('박영희')).toBeInTheDocument()
    // SYS_ADMIN은 전역 관리 범위에서 기관을 좁힌다.
    expect(screen.getByLabelText('관리 기관 선택')).toHaveValue('')
  })

  test('UserRole 밖의 열린 actorRole(sshgw 등)은 원문 그대로 배지로 보여준다', async () => {
    server.use(refreshSuccessHandler('access-sys-admin', sysAdminUser))
    renderApp('/admin/audit')

    await screen.findByRole('heading', { name: '감사 로그' })
    const row = (await screen.findByText('ssh-gateway')).closest('tr')!
    expect(within(row).getByText('SSHGW')).toBeInTheDocument()
    // 게이트웨이 감사 동작도 카탈로그 라벨로 노출된다
    expect(within(row).getByText('SSH 접속 라우팅')).toBeInTheDocument()
  })

  test('동작 필터를 고르면 해당 동작만 남는다', async () => {
    const user = userEvent.setup()
    server.use(refreshSuccessHandler('access-sys-admin', sysAdminUser))
    renderApp('/admin/audit')

    await screen.findByRole('heading', { name: '감사 로그' })
    await screen.findByText('sysadmin.lee@pusan.ac.kr')
    await user.selectOptions(screen.getByLabelText('동작 필터'), 'auth.login')

    await waitFor(() =>
      expect(screen.queryByText('sysadmin.lee@pusan.ac.kr')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('홍길동')).toBeInTheDocument()
  })

  test('ORG_ADMIN은 자기 기관 행만 보고 기관 필터는 없다', async () => {
    server.use(refreshSuccessHandler('access-org-admin', orgAdminUser))
    renderApp('/admin/audit')

    await screen.findByRole('heading', { name: '감사 로그' })
    await screen.findByText('김관리')
    // org 2 행위자·시스템 관리자 행은 보이지 않는다.
    expect(screen.queryByText('박영희')).not.toBeInTheDocument()
    expect(screen.queryByText('sysadmin.lee@pusan.ac.kr')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('기관 필터')).not.toBeInTheDocument()
  })
})

describe('내 활동', () => {
  test('사용자는 로그인 기록과 IP, 보안 안내 문구를 본다', async () => {
    server.use(refreshSuccessHandler('access-user'))
    renderApp('/console/activity')

    await screen.findByRole('heading', { name: '내 활동' })
    expect(
      screen.getByText(/낯선 IP가 보이면 비밀번호를 변경해 주세요/),
    ).toBeInTheDocument()
    const loginRows = await screen.findAllByText('로그인')
    expect(loginRows.length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('127.0.0.1').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('127.0.0.2')).toBeInTheDocument()
    // 대상은 종류와 공개 식별자로 적힌다. 서버가 대상 이름을 함께 주지 않는 한
    // 여기서 이름으로 바꿔 적을 방법은 없다.
    expect(screen.getByText(`vm:${uuid(60)}`)).toBeInTheDocument()
  })
})

describe('열람 역할과 감사 로그', () => {
  test('ORG_VIEWER는 감사 로그 메뉴가 없고 라우트는 홈으로 돌려보낸다', async () => {
    server.use(refreshSuccessHandler('access-org-viewer', orgViewerUser))
    renderApp('/admin/audit')

    // 감사 로그는 기관에서 행위할 수 있는 역할만 — 열람 역할은 홈으로.
    await waitFor(() => expect(currentPath()).toBe('/admin'))
    expect(screen.queryByRole('link', { name: '감사 로그' })).not.toBeInTheDocument()
  })
})
