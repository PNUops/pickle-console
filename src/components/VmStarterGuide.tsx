import { useState, type ReactNode } from 'react'
import type { VmDetail } from '../api/queries'
import { displaySshGatewayHost } from '../lib/hosts'
import { useOpenTerminalWindow } from '../terminal/useOpenTerminalWindow'
import { CodeBlock } from './CodeBlock'
import { Alert, Button, Card, CardContent, CardHeader, CardTitle } from './ui'

type Goal = 'website' | 'docker' | 'jupyter'

const GOALS: { id: Goal; label: string }[] = [
  { id: 'website', label: '웹사이트 올리기' },
  { id: 'docker', label: 'Docker 쓰기' },
  { id: 'jupyter', label: 'Jupyter 쓰기' },
]

/** 설치 명령은 OS마다 다르다. 로그인 계정이 곧 배포판 이름이다(OS 이미지의 기본 계정). */
function commandsFor(sshUsername?: string | null) {
  const rocky = sshUsername === 'rocky'
  const install = (pkg: string) =>
    rocky ? `sudo dnf install -y ${pkg}` : `sudo apt update && sudo apt install -y ${pkg}`
  return {
    // Without these packages Docker cannot start on Rocky. The kernel modules need the new kernel.
    dockerPrepare: rocky
      ? `${install('iptables-nft kernel-modules-extra')} && sudo reboot`
      : null,
    // Rocky does not start a service on install. Debian and Ubuntu do.
    nginx: rocky ? `${install('nginx')} && sudo systemctl enable --now nginx` : install('nginx'),
    page: `echo '<h1>Hello, Pickle!</h1>' | sudo tee ${
      rocky ? '/usr/share/nginx/html' : '/var/www/html'
    }/index.html`,
    jupyter: `${install(rocky ? 'python3' : 'python3-venv')} && python3 -m venv ~/jupyter && ~/jupyter/bin/pip install jupyterlab`,
  }
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="space-y-2">
      <p className="text-sm font-medium text-neutral-900">{title}</p>
      {children}
    </li>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-sm text-neutral-500">{children}</p>
}

/**
 * VM 시작 도우미. 빈 VM을 받은 사람이 하려는 일을 고르면 따라 할 단계를 보여준다.
 * 명령은 한 번에 붙여 넣어도 sudo 비밀번호 입력에 섞이지 않게 모두 한 줄이다.
 */
export function VmStarterGuide({ vm, onOpenPublish }: { vm: VmDetail; onOpenPublish: () => void }) {
  const openTerminal = useOpenTerminalWindow()
  const [goal, setGoal] = useState<Goal | null>(null)

  // 모든 단계가 켜진 VM에 접속하는 것으로 시작한다.
  if (!vm.accessAllowed || vm.status !== 'RUNNING') return null

  const commands = commandsFor(vm.sshUsername)
  const sshHost = displaySshGatewayHost(vm.sshHost)
  const dockerStep = commands.dockerPrepare ? 3 : 2

  const terminalStep = (
    <Step title="1. 웹 터미널 열기">
      <Button
        size="sm"
        variant="secondary"
        onClick={() => openTerminal({ vmId: vm.id, label: vm.displayName || vm.name, name: vm.name })}
      >
        터미널 열기
      </Button>
      <Note>
        명령을 실행하다 비밀번호를 물으면 아래 <strong>VM 비밀번호</strong>를 입력해 주세요. 입력하는
        글자는 화면에 보이지 않아요.
      </Note>
    </Step>
  )

  const domainStep = (step: number, port: number) => (
    <Step title={`${step}. 인터넷 주소 연결하기`}>
      {vm.settingsEditAllowed ? (
        <>
          <Note>
            플랫폼 서브도메인을 추가하고 공개 포트에 <strong>{port}</strong>을 입력해 주세요. 연결이
            끝나면 표시된 주소로 접속할 수 있어요.
          </Note>
          <Button size="sm" variant="secondary" onClick={onOpenPublish}>
            도메인 추가하러 가기
          </Button>
        </>
      ) : (
        <Note>
          도메인은 이 VM의 소유자나 편집자만 연결할 수 있어요. 소유자에게 공개 포트{' '}
          <strong>{port}</strong> 연결을 요청해 주세요.
        </Note>
      )}
    </Step>
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>무엇을 해볼까요?</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {GOALS.map(({ id, label }) => (
            <Button
              key={id}
              size="sm"
              variant={goal === id ? 'primary' : 'secondary'}
              aria-expanded={goal === id}
              onClick={() => setGoal(goal === id ? null : id)}
            >
              {label}
            </Button>
          ))}
        </div>

        {goal === 'website' && (
          <ol className="space-y-5">
            {terminalStep}
            <Step title="2. 웹 서버 설치하기">
              <CodeBlock label="웹 터미널" code={commands.nginx} />
            </Step>
            <Step title="3. 첫 페이지 만들기">
              <CodeBlock label="웹 터미널" code={commands.page} />
            </Step>
            {domainStep(4, 80)}
          </ol>
        )}

        {goal === 'docker' && (
          <ol className="space-y-5">
            {terminalStep}
            {commands.dockerPrepare && (
              <Step title="2. Docker에 필요한 패키지를 설치하고 재부팅하기">
                <CodeBlock label="웹 터미널" code={commands.dockerPrepare} />
                <Note>재부팅하면 터미널 연결이 끊겨요. 1분쯤 뒤에 터미널을 다시 열어 주세요.</Note>
              </Step>
            )}
            <Step title={`${dockerStep}. Docker 설치하기`}>
              <CodeBlock label="웹 터미널" code="curl -fsSL https://get.docker.com | sudo sh" />
            </Step>
            <Step title={`${dockerStep + 1}. 예제 컨테이너 실행하기`}>
              <CodeBlock
                label="웹 터미널"
                code="sudo docker run -d --name web --restart unless-stopped -p 8080:80 nginx"
              />
            </Step>
            {domainStep(dockerStep + 2, 8080)}
          </ol>
        )}

        {goal === 'jupyter' && (
          <ol className="space-y-5">
            {terminalStep}
            <Step title="2. Jupyter 설치하기">
              <CodeBlock label="웹 터미널" code={commands.jupyter} />
            </Step>
            <Step title="3. 내 컴퓨터에서 Jupyter 실행하기">
              {sshHost ? (
                <>
                  <Note>
                    SSH 키가 없다면 먼저 아래 <strong>접속</strong>에서 키를 발급받고{' '}
                    <strong>접속 방법 보기</strong>의 1번과 2번을 따라 해 주세요.
                  </Note>
                  <CodeBlock
                    label="내 컴퓨터의 터미널"
                    code={`ssh -t -i ~/.ssh/pickle-${vm.hostname}.pem -o IdentitiesOnly=yes -L 8888:localhost:8888 ${vm.hostname}@${sshHost} '~/jupyter/bin/jupyter lab --no-browser --port=8888'`}
                  />
                </>
              ) : (
                <Alert variant="warning">
                  SSH 게이트웨이 주소를 확인할 수 없어 실행 명령을 표시하지 못해요.
                </Alert>
              )}
            </Step>
            <Step title="4. 브라우저에서 열기">
              <Note>
                터미널에 나온 <span className="font-mono">http://localhost:8888/lab?token=…</span> 주소를
                브라우저에서 열어 주세요. 터미널을 닫으면 Jupyter도 꺼져요.
              </Note>
            </Step>
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
