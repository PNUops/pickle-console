import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { exportPeriodError } from '../lib/usage-export'
import { refreshSuccessHandler, sysAdminUser } from '../test/msw/handlers/auth'
import { server } from '../test/msw/server'
import { renderApp } from '../test/render'

describe('LLM 사용량 CSV 내보내기', () => {
  const created: Blob[] = []
  const clicked: string[] = []

  beforeEach(() => {
    created.length = 0
    clicked.length = 0
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      created.push(blob as Blob)
      return 'blob:usage-export'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('화면의 기간과 범위로 CSV를 받아 파일로 저장한다', async () => {
    const queries: string[] = []
    server.use(
      refreshSuccessHandler('access-sys-admin', sysAdminUser),
      http.get('*/api/v1/admin/llm/usage/export', ({ request }) => {
        queries.push(new URL(request.url).search)
        return new HttpResponse('﻿day,org_id\r\n', {
          headers: { 'Content-Type': 'text/csv;charset=UTF-8' },
        })
      }),
    )
    const user = userEvent.setup()
    renderApp('/admin/llm/usage')

    const button = await screen.findByRole('button', { name: 'CSV 내려받기' })
    expect(screen.getByLabelText('내보내기 시작일')).toHaveValue('2026-08-25')
    expect(screen.getByLabelText('내보내기 종료일')).toHaveValue('2026-08-31')
    await user.click(button)

    await waitFor(() => expect(clicked).toEqual(['llm-usage-2026-08-25-2026-08-31.csv']))
    expect(queries).toEqual(['?from=2026-08-25&to=2026-08-31'])
    expect(created).toHaveLength(1)
  })

  test('서버 거절은 화면에 남기고 파일을 만들지 않는다', async () => {
    server.use(
      refreshSuccessHandler('access-sys-admin', sysAdminUser),
      http.get('*/api/v1/admin/llm/usage/export', () => HttpResponse.json(
        { title: '입력값을 확인해 주세요', status: 422, code: 'VALIDATION_FAILED', detail: '요청 값을 확인해 주세요.' },
        { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
      )),
    )
    const user = userEvent.setup()
    renderApp('/admin/llm/usage')

    await user.click(await screen.findByRole('button', { name: 'CSV 내려받기' }))
    expect(await screen.findByText(/입력값을 확인해 주세요|요청 값을 확인해 주세요/)).toBeInTheDocument()
    expect(clicked).toEqual([])
  })

  test('잘못된 기간이면 요청 전에 버튼을 막는다', async () => {
    server.use(refreshSuccessHandler('access-sys-admin', sysAdminUser))
    renderApp('/admin/llm/usage')

    const from = await screen.findByLabelText('내보내기 시작일')
    fireEvent.change(from, { target: { value: '2026-09-01' } })
    expect(screen.getByText('시작일은 종료일보다 늦을 수 없어요.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'CSV 내려받기' })).toBeDisabled()
  })

  test('기간 검사는 서버와 같은 경계를 쓴다', () => {
    expect(exportPeriodError('2025-08-31', '2026-08-31', '2026-08-31')).toBeNull()
    expect(exportPeriodError('2025-08-30', '2026-08-31', '2026-08-31')).toBe('내보내기 기간은 최대 366일이에요.')
    expect(exportPeriodError('2026-08-31', '2026-09-01', '2026-08-31')).toBe('종료일은 오늘(KST)까지 선택할 수 있어요.')
    expect(exportPeriodError('', '2026-08-31', '2026-08-31')).toBe('시작일과 종료일을 입력해 주세요.')
  })
})
