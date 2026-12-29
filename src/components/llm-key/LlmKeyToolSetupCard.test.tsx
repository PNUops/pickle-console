import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { LlmKeyToolSetupCard } from './LlmKeyToolSetupCard'

function renderCard(creditLimit = 0) {
  return render(
    <MemoryRouter>
      <LlmKeyToolSetupCard creditLimit={creditLimit} />
    </MemoryRouter>,
  )
}

const script = (container: HTMLElement) => container.querySelector('details code')!.textContent!

afterEach(() => vi.restoreAllMocks())

test.each([
  ['Claude Code', 'Windows', ['$env:CLAUDE_CONFIG_DIR', "'anthropic/claude-haiku-5.5'", "'pickle-general'"]],
  ['Claude Code', 'Mac', ['CLAUDE_CONFIG_DIR', 'anthropic/claude-haiku-5.5', 'pickle-general']],
  ['Codex', 'Windows', ['$env:CODEX_HOME', "'openai/gpt-6-luna'", 'base_url = "https://llm.pcl.kr/v1"']],
  ['Codex', 'Mac', ['CODEX_HOME', 'openai/gpt-6-luna', 'base_url = "https://llm.pcl.kr/v1"']],
])('%s %s 명령은 주소와 모델이 채워져 있다', async (tool, os, parts) => {
  const { container } = renderCard(5)
  await userEvent.click(screen.getByRole('button', { name: tool }))
  await userEvent.click(screen.getByRole('tab', { name: os }))

  for (const part of parts) expect(script(container)).toContain(part)
  expect(script(container)).toContain('https://llm.pcl.kr/v1/models')
  expect(script(container)).not.toMatch(/__[A-Z]+__/)
})

test('금액 한도가 없는 키에는 Codex 명령 대신 이유를 보여준다', async () => {
  const { container } = renderCard(0)
  await userEvent.click(screen.getByRole('button', { name: 'Codex' }))

  expect(screen.getByText(/금액 한도가 있는 키로만 쓸 수 있어요/)).toBeInTheDocument()
  expect(container.querySelector('details')).toBeNull()

  await userEvent.click(screen.getByRole('button', { name: 'Claude Code' }))
  expect(container.querySelector('details')).not.toBeNull()
})

test('Windows에서 열면 Windows 탭이 먼저 선택된다', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')
  renderCard()
  await userEvent.click(screen.getByRole('button', { name: 'Claude Code' }))

  expect(screen.getByRole('tab', { name: 'Windows' })).toHaveAttribute('aria-selected', 'true')
})
