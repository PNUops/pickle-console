import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { refreshSuccessHandler } from '../test/msw/handlers/auth'
import { server } from '../test/msw/server'
import { renderApp } from '../test/render'
import { uuid } from '../test/msw/ids'

function renderConsole() {
  server.use(refreshSuccessHandler('access-user'))
  renderApp('/console')
}

describe('모바일 드로어 내비게이션', () => {
  test('햄버거 버튼으로 드로어를 열고, 항목 클릭 시 닫히며 해당 페이지로 이동한다', async () => {
    renderConsole()
    const user = userEvent.setup()

    const openButton = await screen.findByRole('button', { name: '메뉴 열기' })
    const openIcon = openButton.querySelector('svg')?.innerHTML
    expect(openButton).toHaveAttribute('aria-expanded', 'false')
    expect(openButton).not.toHaveAttribute('aria-controls')
    expect(screen.queryByRole('dialog', { name: '콘솔 메뉴' })).not.toBeInTheDocument()

    await user.click(openButton)
    const drawer = screen.getByRole('dialog', { name: '콘솔 메뉴' })
    const closeButton = within(drawer).getByRole('button', { name: '메뉴 닫기' })
    expect(openButton).toHaveAttribute('aria-controls', drawer.id)
    const panel = within(drawer).getByTestId('mobile-navigation-panel')
    const backdrop = within(drawer).getByTestId('mobile-navigation-backdrop')
    expect(closeButton.querySelector('svg')?.innerHTML).toBe(openIcon)
    expect(document.activeElement).toBe(closeButton)
    expect(closeButton).toHaveAttribute('aria-expanded', 'true')
    expect(panel).toHaveClass(
      'top-14',
      'translate-x-0',
      'transition-transform',
      'duration-[var(--duration-normal)]',
      'ease-decelerate',
      'motion-reduce:transition-none',
    )
    expect(backdrop).toHaveClass('opacity-100', 'transition-opacity')

    await user.click(within(drawer).getByRole('link', { name: '가상머신' }))
    expect(screen.queryByRole('dialog', { name: '콘솔 메뉴' })).not.toBeInTheDocument()
    expect(document.getElementById(drawer.id)).toBeInTheDocument()
    expect(panel).toHaveClass('-translate-x-full')
    expect(backdrop).toHaveClass('opacity-0')
    expect(document.activeElement).toBe(openButton)
    expect(await screen.findByRole('heading', { name: '가상머신' })).toBeInTheDocument()
    await waitFor(() => expect(document.getElementById(drawer.id)).not.toBeInTheDocument())
  })

  test('ESC와 닫기 버튼으로 드로어를 닫을 수 있다', async () => {
    renderConsole()
    const user = userEvent.setup()

    const openButton = await screen.findByRole('button', { name: '메뉴 열기' })
    await user.click(openButton)
    const firstDrawer = screen.getByRole('dialog', { name: '콘솔 메뉴' })
    const drawerId = firstDrawer.id

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: '콘솔 메뉴' })).not.toBeInTheDocument()
    expect(document.activeElement).toBe(openButton)

    await user.click(openButton)
    const drawer = screen.getByRole('dialog', { name: '콘솔 메뉴' })
    await user.click(within(drawer).getByRole('button', { name: '메뉴 닫기' }))
    expect(screen.queryByRole('dialog', { name: '콘솔 메뉴' })).not.toBeInTheDocument()
    expect(document.activeElement).toBe(openButton)
    await waitFor(() => expect(document.getElementById(drawerId!)).not.toBeInTheDocument())
    expect(openButton).not.toHaveAttribute('aria-controls')
  })

  test('관리자 기관 scope처럼 search만 바뀌어도 전환 후 닫힌다', async () => {
    server.use(refreshSuccessHandler('access-sys-admin'))
    renderApp('/admin')
    const user = userEvent.setup()

    const openButton = await screen.findByRole('button', { name: '메뉴 열기' })
    await user.click(openButton)
    const drawer = screen.getByRole('dialog', { name: '관리자 메뉴' })

    await user.selectOptions(within(drawer).getByLabelText('관리 기관 선택'), uuid(2))

    expect(screen.queryByRole('dialog', { name: '관리자 메뉴' })).not.toBeInTheDocument()
    expect(document.getElementById(drawer.id)).toBeInTheDocument()
    await waitFor(() => expect(document.getElementById(drawer.id)).not.toBeInTheDocument())
    expect(document.activeElement).toBe(openButton)
  })
})

describe('사이드바 리소스 목록', () => {
  test('아직 없는 종류는 링크가 아니라 준비 중 항목으로 선다', async () => {
    renderConsole()
    const nav = await screen.findByRole('navigation', { name: '콘솔 메뉴' })

    expect(within(nav).getByRole('link', { name: '가상머신' })).toHaveAttribute(
      'href',
      '/console/vms',
    )
    // The domain became a link once it had screens. Leaving the coming-soon
    // list is what "this kind has landed" means, and this assertion pins it.
    expect(within(nav).getByRole('link', { name: '도메인' })).toHaveAttribute(
      'href',
      '/console/domains',
    )
    const planned = [
      '컨테이너',
      '컨테이너 레지스트리',
      '데이터베이스',
      '오브젝트 스토리지',
      'GPU',
      '단축 링크',
    ]
    for (const label of planned) {
      expect(within(nav).queryByRole('link', { name: label })).not.toBeInTheDocument()
      const text = within(nav).getByText(label)
      const item = text.closest('[aria-disabled="true"]')
      expect(item).not.toBeNull()
      expect(item).not.toHaveClass('whitespace-nowrap')
      expect(text).toHaveClass('min-w-0', 'flex-1')
      expect(within(item as HTMLElement).getByText('준비 중')).toHaveClass('shrink-0')
    }
    expect(within(nav).getAllByText('준비 중')).toHaveLength(6)
  })

  test('LLM API는 배지 없이 열려 있다', async () => {
    renderConsole()
    const nav = await screen.findByRole('navigation', { name: '콘솔 메뉴' })

    const llm = within(nav).getByRole('link', { name: /LLM API/ })
    expect(llm).toHaveAttribute('href', '/console/llm-keys')
    expect(within(llm).queryByText('Beta')).toBeNull()
  })

  test('범위를 좁혀 두면 워크스페이스 항목이 그 워크스페이스 관리로 바뀐다', async () => {
    server.use(refreshSuccessHandler('access-user'))
    renderApp(`/console/${uuid(15)}`)

    const nav = await screen.findByRole('navigation', { name: '콘솔 메뉴' })
    expect(await within(nav).findByRole('link', { name: '워크스페이스 관리' })).toHaveAttribute(
      'href',
      `/console/workspaces/${uuid(15)}`,
    )
    expect(within(nav).queryByRole('link', { name: '내 워크스페이스' })).not.toBeInTheDocument()
  })
})

describe('셸 정보 밀도', () => {
  test('사용자 console은 comfortable, 관리자 console은 compact density를 쓴다', async () => {
    renderConsole()
    const consoleNav = await screen.findByRole('navigation', { name: '콘솔 메뉴' })
    expect(consoleNav.closest('[data-density]')).toHaveAttribute('data-density', 'comfortable')

    server.use(refreshSuccessHandler('access-sys-admin'))
    renderApp('/admin')
    const adminNav = await screen.findByRole('navigation', { name: '관리자 메뉴' })
    expect(adminNav.closest('[data-density]')).toHaveAttribute('data-density', 'compact')
  })

  test('데스크톱 사이드바를 접고 다시 펼칠 수 있다', async () => {
    renderConsole()
    const user = userEvent.setup()

    const toggle = await screen.findByRole('button', { name: '사이드바 접기' })
    const header = toggle.closest('header')
    expect(header).not.toBeNull()
    expect(
      within(header as HTMLElement).getByRole('link', { name: 'Pickle' }),
    ).toBeInTheDocument()
    expect(
      within(header as HTMLElement).getByRole('button', { name: /계정 메뉴/ }),
    ).toBeInTheDocument()

    const sidebarId = toggle.getAttribute('aria-controls')
    expect(sidebarId).not.toBeNull()
    const sidebar = document.getElementById(sidebarId as string)
    expect(sidebar).not.toBeNull()
    expect(sidebar).toHaveClass(
      'w-60',
      'transition-[width,border-color]',
      'duration-[var(--duration-normal)]',
      'ease-standard',
      'motion-reduce:transition-none',
    )
    expect(
      within(sidebar as HTMLElement).queryByRole('link', { name: 'Pickle' }),
    ).not.toBeInTheDocument()

    await user.click(toggle)
    expect(document.activeElement).toBe(toggle)
    expect(screen.queryByRole('navigation', { name: '콘솔 메뉴' })).not.toBeInTheDocument()
    expect(toggle).toHaveAccessibleName('사이드바 펼치기')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(sidebar).toHaveClass('w-0', 'border-transparent')
    expect(sidebar).toHaveAttribute('aria-hidden', 'true')
    expect(sidebar).toHaveAttribute('inert')

    await user.click(toggle)
    expect(document.activeElement).toBe(toggle)
    expect(await screen.findByRole('navigation', { name: '콘솔 메뉴' })).toBeInTheDocument()
    expect(toggle).toHaveAccessibleName('사이드바 접기')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(sidebar).toHaveClass('w-60', 'border-neutral-200')
    expect(sidebar).not.toHaveAttribute('aria-hidden')
    expect(sidebar).not.toHaveAttribute('inert')
  })

  test('상단바는 이름만 한 줄로 보이고 역할은 계정 메뉴 안에서 확인한다', async () => {
    renderConsole()
    const user = userEvent.setup()

    const accountButton = await screen.findByRole('button', { name: /계정 메뉴/ })
    expect(within(accountButton).queryByText('사용자')).not.toBeInTheDocument()

    await user.click(accountButton)
    expect(
      within(screen.getByRole('dialog', { name: '내 계정' })).getByText('사용자'),
    ).toBeInTheDocument()
  })

  test('Web Storage가 차단돼도 기본 펼침 상태로 console을 렌더한다', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new DOMException('blocked', 'SecurityError')
      },
      setItem: () => {
        throw new DOMException('blocked', 'SecurityError')
      },
    })

    try {
      renderConsole()
      expect(await screen.findByRole('navigation', { name: '콘솔 메뉴' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '사이드바 접기' })).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('사이드바 하단 참고 링크', () => {
  test('가이드는 콘솔 내부 경로로, 문의·의견은 새 탭 외부 링크로 걸린다', async () => {
    renderConsole()

    const guide = await screen.findByRole('link', { name: '사용 가이드' })
    expect(guide).toHaveAttribute('href', '/console/docs')
    expect(guide).not.toHaveAttribute('target')

    for (const name of ['1:1 문의하기', '개선 의견 남기기']) {
      const link = screen.getByRole('link', { name: new RegExp(name) })
      expect(link).toHaveAttribute('target', '_blank')
      expect(link.getAttribute('href')).toMatch(/^https:\/\//)
    }
  })

  test('모바일 드로어에도 같은 링크가 실린다', async () => {
    renderConsole()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: '메뉴 열기' }))
    const drawer = screen.getByRole('dialog', { name: '콘솔 메뉴' })
    expect(within(drawer).getByRole('link', { name: '사용 가이드' })).toBeInTheDocument()
    expect(
      within(drawer).getByRole('link', { name: /개선 의견 남기기/ }),
    ).toBeInTheDocument()
  })
})

describe('화면 테마', () => {
  test('상단 버튼으로 어두운 화면과 밝은 화면을 오가고 선택을 기억한다', async () => {
    localStorage.removeItem('pickle_theme')
    renderConsole()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: '어두운 화면으로 전환' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('pickle_theme')).toBe('dark')

    await user.click(screen.getByRole('button', { name: '밝은 화면으로 전환' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
    expect(localStorage.getItem('pickle_theme')).toBe('light')
    localStorage.removeItem('pickle_theme')
  })
})
