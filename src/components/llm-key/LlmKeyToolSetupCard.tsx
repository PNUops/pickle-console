import { useId, useState, type ReactNode } from 'react'
import { GuideLink } from '../../docs/links'
import {
  LLM_ANTHROPIC_BASE_URL,
  LLM_API_BASE_URL,
  LLM_DEFAULT_MODEL,
  LLM_MESSAGES_EXAMPLE_MODEL,
  LLM_RESPONSES_EXAMPLE_MODEL,
} from '../../lib/llm-api'
import { CodeBlock } from '../CodeBlock'
import { CopyButton } from '../CopyButton'
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, TabPanel, Tabs } from '../ui'
import claudeMac from './tool-setup/claude-mac.sh?raw'
import claudeWindows from './tool-setup/claude-windows.ps1?raw'
import codexMac from './tool-setup/codex-mac.sh?raw'
import codexWindows from './tool-setup/codex-windows.ps1?raw'

type Tool = 'claude' | 'codex'
type Os = 'windows' | 'mac'

const TOOLS: Record<Tool, { label: string; anchor: string; check: string; scripts: Record<Os, string> }> = {
  claude: {
    label: 'Claude Code',
    anchor: 'claude-code',
    check: 'claude -p "안녕하세요"',
    scripts: { windows: claudeWindows, mac: claudeMac },
  },
  codex: {
    label: 'Codex',
    anchor: 'codex',
    check: 'codex exec --skip-git-repo-check "안녕하세요"',
    scripts: { windows: codexWindows, mac: codexMac },
  },
}

const OS_TABS = [
  { id: 'windows', label: 'Windows' },
  { id: 'mac', label: 'Mac' },
]

/** 스크립트의 자리표시자를 이 빌드의 주소와 모델로 채운다. */
function fillScript(script: string): string {
  return script
    .replaceAll('__BASE__', LLM_ANTHROPIC_BASE_URL)
    .replaceAll('__FREE__', LLM_DEFAULT_MODEL)
    .replaceAll('__HAIKU__', LLM_MESSAGES_EXAMPLE_MODEL)
    .replaceAll('__GPT__', LLM_RESPONSES_EXAMPLE_MODEL)
    .trimEnd()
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
 * 내 컴퓨터의 코딩 도구에 이 키를 연결하는 카드. 설치와 설정을 한 블록으로 묶어
 * 터미널에 한 번 붙여 넣게 한다. 키 평문은 서버에 없으므로 블록이 실행 중에 묻는다.
 */
export function LlmKeyToolSetupCard({ creditLimit }: { creditLimit: number }) {
  const uid = useId()
  const [tool, setTool] = useState<Tool | null>(null)
  const [os, setOs] = useState<Os>(navigator.userAgent.includes('Windows') ? 'windows' : 'mac')

  if (!LLM_API_BASE_URL) return null

  const selected = tool && TOOLS[tool]
  // Codex는 Responses API만 쓰고, 그 경로는 유료 모델만 받는다.
  const blocked = tool === 'codex' && creditLimit === 0
  const script = selected ? fillScript(selected.scripts[os]) : ''

  return (
    <Card>
      <CardHeader>
        <CardTitle>내 컴퓨터에서 쓰기</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <Note>쓰고 싶은 도구를 고르면 설치부터 키 연결까지 한 번에 할 수 있어요.</Note>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TOOLS) as Tool[]).map((id) => (
            <Button
              key={id}
              size="sm"
              variant={tool === id ? 'primary' : 'secondary'}
              aria-expanded={tool === id}
              onClick={() => setTool(tool === id ? null : id)}
            >
              {TOOLS[id].label}
            </Button>
          ))}
        </div>

        {blocked && (
          <Alert variant="info">
            Codex는 금액 한도가 있는 키로만 쓸 수 있어요. 이 키로는 Claude Code를 써 주세요.
          </Alert>
        )}

        {selected && !blocked && (
          <>
            <Tabs
              aria-label="운영체제"
              tabs={OS_TABS}
              value={os}
              onChange={(id) => setOs(id as Os)}
              idPrefix={uid}
            />
            <TabPanel id={os} active idPrefix={uid}>
              <ol className="space-y-5">
                <Step title="1. 키 준비하기">
                  <Note>
                    발급할 때 복사한 키 값이 필요해요. 잃어버렸다면 아래에서 키를 재발급해 주세요.
                  </Note>
                </Step>
                <Step title="2. 터미널 열기">
                  <Note>
                    {os === 'windows'
                      ? '시작 메뉴에서 PowerShell을 열어 주세요. 줄 앞에 PS가 보이면 맞아요.'
                      : 'Spotlight(⌘ + Space)에서 터미널을 찾아 열어 주세요.'}
                  </Note>
                </Step>
                <Step title="3. 연결 명령 붙여 넣기">
                  <Note>
                    명령을 복사해 터미널에 붙여 넣고 Enter를 눌러 주세요. 키를 물으면 키 값을 붙여
                    넣어요. ‘연결했어요’가 나오면 끝나요.
                  </Note>
                  <CopyButton value={script} label="연결 명령 복사" size="md" />
                  <details>
                    <summary className="cursor-pointer text-sm font-medium text-primary-700 hover:underline">
                      명령 내용 보기
                    </summary>
                    <div className="mt-3">
                      <CodeBlock code={script} copyable={false} />
                    </div>
                  </details>
                </Step>
                <Step title="4. 확인하기">
                  <Note>
                    {os === 'mac' && '터미널을 닫았다 다시 연 뒤 실행해 주세요. '}답이 나오면
                    연결된 거예요.
                  </Note>
                  <CodeBlock code={selected.check} />
                </Step>
              </ol>
            </TabPanel>

            <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-500">
              <li>
                {tool === 'claude'
                  ? '유료 Claude 모델을 쓸 수 있는 키면 Claude Haiku로, 아니면 무료 학교 모델로 연결돼요. 유료 모델은 키의 금액 한도에서 차감돼요.'
                  : '유료 GPT 모델로 연결되고, 키의 금액 한도에서 차감돼요.'}
              </li>
              <li>
                본인 계정으로 쓰고 있었다면 이제부터 Pickle 키로 동작해요. 처음 설정 파일은 이름
                뒤에 <span className="font-mono">.before-pickle</span>을 붙여 남겨 둬요.
              </li>
              <li>키 값이 내 컴퓨터에 저장돼요. 공용 컴퓨터에서는 실행하지 마세요.</li>
              <li>
                직접 설정하려면{' '}
                <GuideLink slug="llm/connect" anchor={selected.anchor}>
                  {selected.label} 연결 가이드
                </GuideLink>
                를 확인해 주세요.
              </li>
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}
