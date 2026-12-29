import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { refreshSuccessHandler } from '../test/msw/handlers/auth'
import { vmDetailAs } from '../test/msw/handlers/vms'
import { server } from '../test/msw/server'
import { renderApp } from '../test/render'
import { uuid } from '../test/msw/ids'
import { closeTerminalWindows } from '../terminal/openTerminalWindow'

type Overrides = Parameters<typeof vmDetailAs>[2]

async function openVm(role: Parameters<typeof vmDetailAs>[1], overrides?: Overrides) {
  server.use(
    refreshSuccessHandler('access-user'),
    vmDetailAs(uuid(56), role, { status: 'RUNNING', sshHost: 'ssh.example.test', ...overrides }),
  )
  renderApp(`/console/vms/${uuid(56)}`)
  await screen.findByRole('heading', { name: 'algo-judge' })
}

describe('VM 시작 도우미', () => {
  afterEach(() => closeTerminalWindows())

  test('고르기 전에는 단계를 펼치지 않고, 같은 것을 다시 누르면 접는다', async () => {
    await openVm('OWNER')
    const website = screen.getByRole('button', { name: '웹사이트 올리기' })
    expect(screen.queryByText('1. 웹 터미널 열기')).not.toBeInTheDocument()

    await userEvent.click(website)
    expect(screen.getByText('1. 웹 터미널 열기')).toBeInTheDocument()
    await userEvent.click(website)
    expect(screen.queryByText('1. 웹 터미널 열기')).not.toBeInTheDocument()
  })

  test.each([
    ['ubuntu', 'sudo apt update && sudo apt install -y nginx', '/var/www/html/index.html'],
    ['debian', 'sudo apt update && sudo apt install -y nginx', '/var/www/html/index.html'],
    ['rocky', 'sudo dnf install -y nginx && sudo systemctl enable --now nginx', '/usr/share/nginx/html/index.html'],
  ])('%s VM에는 그 OS의 웹 서버 명령을 보여준다', async (sshUsername, install, page) => {
    await openVm('OWNER', { sshUsername })
    await userEvent.click(screen.getByRole('button', { name: '웹사이트 올리기' }))

    expect(screen.getByText(install)).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`sudo tee ${page}$`))).toBeInTheDocument()
  })

  test('Rocky VM에는 Docker 설치 앞에 준비와 재부팅 단계를 보여준다', async () => {
    await openVm('OWNER', { sshUsername: 'rocky' })
    await userEvent.click(screen.getByRole('button', { name: 'Docker 쓰기' }))

    expect(
      screen.getByText('sudo dnf install -y iptables-nft kernel-modules-extra && sudo reboot'),
    ).toBeInTheDocument()
    expect(screen.getByText('3. Docker 설치하기')).toBeInTheDocument()
    expect(screen.getByText('5. 인터넷 주소 연결하기')).toBeInTheDocument()
  })

  test('Ubuntu VM에는 Docker 준비 단계가 없다', async () => {
    await openVm('OWNER', { sshUsername: 'ubuntu' })
    await userEvent.click(screen.getByRole('button', { name: 'Docker 쓰기' }))

    expect(screen.queryByText(/sudo reboot/)).not.toBeInTheDocument()
    expect(screen.getByText('2. Docker 설치하기')).toBeInTheDocument()
    expect(screen.getByText('4. 인터넷 주소 연결하기')).toBeInTheDocument()
  })

  test('마지막 단계에서 도메인·포트 탭으로 넘어간다', async () => {
    await openVm('OWNER')
    await userEvent.click(screen.getByRole('button', { name: 'Docker 쓰기' }))
    await userEvent.click(screen.getByRole('button', { name: '도메인 추가하러 가기' }))

    expect(screen.getByRole('tab', { name: '도메인·포트' })).toHaveAttribute('aria-selected', 'true')
  })

  test('참여자에게는 도메인 추가 대신 요청 안내를 보여준다', async () => {
    await openVm('MEMBER')
    await userEvent.click(screen.getByRole('button', { name: '웹사이트 올리기' }))

    expect(screen.queryByRole('button', { name: '도메인 추가하러 가기' })).not.toBeInTheDocument()
    expect(screen.getByText(/소유자나 편집자만 연결할 수 있어요/)).toBeInTheDocument()
  })

  test('Jupyter는 이 VM의 키와 주소로 로컬 포워딩을 연다', async () => {
    await openVm('OWNER')
    await userEvent.click(screen.getByRole('button', { name: 'Jupyter 쓰기' }))

    expect(screen.getByText(
      "ssh -t -i ~/.ssh/pickle-algo-judge.pem -o IdentitiesOnly=yes -L 8888:localhost:8888 algo-judge@ssh.example.test '~/jupyter/bin/jupyter lab --no-browser --port=8888'",
    )).toBeInTheDocument()
  })

  test('터미널 열기는 이 VM의 웹 터미널 창을 연다', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue({
      closed: false,
      focus: vi.fn(),
      postMessage: vi.fn(),
    } as unknown as Window)
    try {
      await openVm('OWNER')
      await userEvent.click(screen.getByRole('button', { name: '웹사이트 올리기' }))
      await userEvent.click(screen.getByRole('button', { name: '터미널 열기' }))
      expect(open.mock.calls[0][0]).toBe(`/terminal/${uuid(56)}`)
    } finally {
      open.mockRestore()
    }
  })

  test.each([
    ['꺼진 VM', 'OWNER', { status: 'STOPPED' }],
    ['접속 권한이 없는 사람', 'VIEWER', {}],
  ] as const)('%s에게는 카드를 보여주지 않는다', async (_, role, overrides) => {
    await openVm(role, overrides)
    expect(screen.queryByText('무엇을 해볼까요?')).not.toBeInTheDocument()
  })
})
