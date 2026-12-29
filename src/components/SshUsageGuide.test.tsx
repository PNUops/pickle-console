import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { SshUsageGuide } from './SshUsageGuide'

const KEY = 'pickle-my-vm.pem'

function renderGuide() {
  return render(<SshUsageGuide hostname="my-vm" sshHost="ssh.example.test" keyFile={KEY} />)
}

test('Windows 탭은 PowerShell에서 그대로 실행되는 명령만 보여준다', async () => {
  const { container } = renderGuide()
  await userEvent.click(screen.getByRole('tab', { name: 'Windows' }))

  const commands = [...container.querySelectorAll('code')].map((el) => el.textContent)
  expect(commands[0]).toBe(
    `mkdir -Force ~\\.ssh\nMove-Item -Force ~\\Downloads\\${KEY} ~\\.ssh\\`,
  )
  expect(commands[1]).toBe(
    `icacls "$HOME\\.ssh\\${KEY}" /inheritance:r /grant:r "\${env:USERNAME}:R"`,
  )
  // ssh exits on a cmd variable in its config, and PowerShell never expands one.
  expect(commands.join('\n')).not.toContain('%')
  expect(commands[3]).toContain(`IdentityFile ~/.ssh/${KEY}`)
})

test('macOS 탭은 .ssh 폴더를 만든 뒤 키를 옮긴다', () => {
  const { container } = renderGuide()
  expect(container.querySelector('code')).toHaveTextContent(
    `mkdir -p -m 700 ~/.ssh mv ~/Downloads/${KEY} ~/.ssh/`,
  )
})
