import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { UpdateVmNetworkPolicyRequest, VmNetworkPolicyView } from '../../api/queries'
import { uuid } from '../../test/msw/ids'
import { VmNetworkPolicyPanel } from './VmNetworkPolicyPanel'

const vmOne = uuid(56)
const vmTwo = uuid(57)

const base: VmNetworkPolicyView = {
  revision: 3,
  rules: [{
    direction: 'IN', action: 'ACCEPT', protocol: 'TCP',
    peer: '192.0.2.0/24', portStart: 443, portEnd: 443,
  }],
  systemRules: [{ key: 'SSH_GATEWAY', description: '플랫폼 SSH 접속' }],
  applyState: 'APPLIED',
  desiredGeneration: 8,
  appliedGeneration: 8,
  lastError: null,
  updatedAt: '2026-09-18T12:00:00+09:00',
}

interface MountOptions {
  vmId?: string
  canEdit?: boolean
  surface?: 'user' | 'admin'
  strictMode?: boolean
  loadPolicy?: (vmId: string) => Promise<VmNetworkPolicyView>
  savePolicy?: (vmId: string, body: UpdateVmNetworkPolicyRequest) => Promise<VmNetworkPolicyView>
}

function mount(options: MountOptions = {}) {
  const { vmId = vmOne, canEdit = true, surface = 'user' } = options
  const loadPolicy = options.loadPolicy ?? vi.fn().mockResolvedValue(base)
  const savePolicy = options.savePolicy ?? vi.fn().mockResolvedValue({
    ...base, revision: base.revision + 1, applyState: 'PENDING',
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const panel = (id: string) => (
    <QueryClientProvider client={client}>
      <VmNetworkPolicyPanel
        vmId={id}
        canEdit={canEdit}
        surface={surface}
        loadPolicy={() => loadPolicy(id)}
        savePolicy={(body) => savePolicy(id, body)}
      />
    </QueryClientProvider>
  )
  const view = (id: string) => options.strictMode
    ? <StrictMode>{panel(id)}</StrictMode>
    : panel(id)
  const rendered = render(view(vmId))
  return { client, loadPolicy, savePolicy, rerenderVm: (id: string) => rendered.rerender(view(id)) }
}

afterEach(() => vi.unstubAllEnvs())

function deferred() {
  let resolve!: (value: VmNetworkPolicyView) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<VmNetworkPolicyView>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

describe('VM network policy panel', () => {
  test('does not query or render while the consumer flag is off', async () => {
    const loadPolicy = vi.fn().mockResolvedValue(base)
    mount({ loadPolicy })
    await act(async () => {})
    expect(screen.queryByLabelText('VM 통신 정책')).not.toBeInTheDocument()
    expect(loadPolicy).not.toHaveBeenCalled()
  })

  test('saves the frozen revision with normalized IPv4 and ordered rules', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    let finishSave: ((value: VmNetworkPolicyView) => void) | undefined
    const savePolicy = vi.fn(() => new Promise<VmNetworkPolicyView>((resolve) => { finishSave = resolve }))
    const user = userEvent.setup()
    mount({ savePolicy, strictMode: true })
    const peer = await screen.findByLabelText('출발지 IP/CIDR')
    await waitFor(() => expect(peer).toHaveValue(base.rules[0].peer))
    await user.clear(peer)
    await waitFor(() => expect(peer).toHaveValue(''))
    await user.type(peer, '198.51.100.7')
    await user.click(screen.getByRole('button', { name: '규칙 추가' }))
    const peers = screen.getAllByLabelText('출발지 IP/CIDR')
    await user.type(peers[1], '203.0.113.0/24')
    await user.click(screen.getByRole('button', { name: '통신 정책 저장' }))
    await waitFor(() => expect(savePolicy).toHaveBeenCalledWith(vmOne, {
      expectedRevision: 3, rules: [
        { direction: 'IN', action: 'ACCEPT', protocol: 'TCP', peer: '198.51.100.7/32', portStart: 443, portEnd: 443 },
        { direction: 'IN', action: 'ACCEPT', protocol: 'TCP', peer: '203.0.113.0/24', portStart: null, portEnd: null },
      ],
    }))
    await act(async () => finishSave?.({ ...base, revision: 4, applyState: 'PENDING' }))
    expect(await screen.findByText('반영 대기')).toBeInTheDocument()
  })

  test('preserves a dirty draft on 409 until explicit reload', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const latest = { ...base, revision: 4, rules: [{ ...base.rules[0], peer: '203.0.113.0/24' }] }
    let finishReload: ((value: VmNetworkPolicyView) => void) | undefined
    const loadPolicy = vi.fn().mockResolvedValueOnce(base).mockImplementation(
      () => new Promise<VmNetworkPolicyView>((resolve) => { finishReload = resolve }),
    )
    const conflict = {
      status: 409, title: '충돌', detail: '최신 정책을 다시 불러오세요.',
      code: 'VM_NETWORK_POLICY_REVISION_CONFLICT',
    }
    let rejectSave: ((reason: unknown) => void) | undefined
    const savePolicy = vi.fn(() => new Promise<VmNetworkPolicyView>((_resolve, reject) => { rejectSave = reject }))
    const user = userEvent.setup()
    mount({ loadPolicy, savePolicy, strictMode: true })
    const peer = await screen.findByLabelText('출발지 IP/CIDR')
    await waitFor(() => expect(peer).toHaveValue(base.rules[0].peer))
    await user.clear(peer)
    await waitFor(() => expect(peer).toHaveValue(''))
    await user.type(peer, '198.51.100.0/24')
    expect(peer).toHaveValue('198.51.100.0/24')
    const initialLoads = loadPolicy.mock.calls.length
    const submit = screen.getByRole('button', { name: '통신 정책 저장' })
    await user.click(submit)
    await waitFor(() => expect(savePolicy).toHaveBeenCalledWith(vmOne, {
      expectedRevision: 3,
      rules: [{ direction: 'IN', action: 'ACCEPT', protocol: 'TCP', peer: '198.51.100.0/24', portStart: 443, portEnd: 443 }],
    }))
    expect(savePolicy).toHaveBeenCalledTimes(1)
    expect(peer).toHaveValue('198.51.100.0/24')
    expect(screen.queryByText(/작성 중인 규칙은 보존했어요/)).not.toBeInTheDocument()
    expect(submit).toBeDisabled()
    await act(async () => rejectSave?.(conflict))
    expect(await screen.findByText(/작성 중인 규칙은 보존했어요/)).toBeInTheDocument()
    expect(peer).toHaveValue('198.51.100.0/24')
    expect(loadPolicy).toHaveBeenCalledTimes(initialLoads)
    expect(screen.getByRole('button', { name: '통신 정책 저장' })).toBeDisabled()
    await user.clear(peer)
    await user.type(peer, '198.51.100.128/25')
    fireEvent.submit(screen.getByRole('form', { name: 'VM 통신 정책 규칙' }))
    expect(savePolicy).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: '최신 정책 불러오기' }))
    expect(loadPolicy).toHaveBeenCalledTimes(initialLoads + 1)
    await waitFor(() => expect(finishReload).toBeTypeOf('function'))
    await act(async () => finishReload?.(latest))
    await waitFor(() => expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('203.0.113.0/24'))
  })

  test('does not let a poll started before a save roll the saved revision back', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const pending = { ...base, applyState: 'PENDING' as const }
    let finishStalePoll: ((value: VmNetworkPolicyView) => void) | undefined
    let loads = 0
    const loadPolicy = vi.fn(() => {
      loads += 1
      if (loads === 1) return Promise.resolve(pending)
      if (loads === 2) return new Promise<VmNetworkPolicyView>((resolve) => { finishStalePoll = resolve })
      return Promise.resolve({ ...base, revision: 4, applyState: 'APPLIED' as const,
        rules: [{ ...base.rules[0], peer: '198.51.100.0/24' }] })
    })
    const savePolicy = vi.fn().mockResolvedValue({
      ...base, revision: 4, applyState: 'PENDING', rules: [{ ...base.rules[0], peer: '198.51.100.0/24' }],
    })
    const user = userEvent.setup()
    const { client } = mount({ loadPolicy, savePolicy })
    const peer = await screen.findByLabelText('출발지 IP/CIDR')
    await waitFor(() => expect(finishStalePoll).toBeTypeOf('function'))
    await user.clear(peer)
    await user.type(peer, '198.51.100.0/24')
    await user.click(screen.getByRole('button', { name: '통신 정책 저장' }))
    await waitFor(() => expect(savePolicy).toHaveBeenCalledTimes(1))
    await act(async () => finishStalePoll?.(pending))
    await waitFor(() => expect(client.getQueryData<VmNetworkPolicyView>(['vm-network-policy', 'user', vmOne])?.revision).toBe(4))
    expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('198.51.100.0/24')
    expect(screen.queryByText(/작성 중인 규칙은 보존했어요/)).not.toBeInTheDocument()
  })

  test('ignores a stale response that resolves after the saved revision', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const savePolicy = vi.fn().mockResolvedValue({
      ...base, revision: 4, applyState: 'PENDING', rules: [{ ...base.rules[0], peer: '198.51.100.0/24' }],
    })
    const user = userEvent.setup()
    const { client } = mount({ savePolicy })
    const peer = await screen.findByLabelText('출발지 IP/CIDR')
    await waitFor(() => expect(peer).toHaveValue(base.rules[0].peer))
    await user.clear(peer)
    await user.type(peer, '198.51.100.0/24')
    await user.click(screen.getByRole('button', { name: '통신 정책 저장' }))
    expect(await screen.findByText('반영 대기')).toBeInTheDocument()
    await act(async () => {
      client.setQueryData(['vm-network-policy', 'user', vmOne], base)
      // Query observers are notified on a later tick; let that delivery happen.
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('198.51.100.0/24')
  })

  test('keeps the saved status when a poll that started during the save returns the older revision', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const polls: ReturnType<typeof deferred>[] = []
    const loadPolicy = vi.fn()
      .mockResolvedValueOnce({ ...base, applyState: 'PENDING' })
      .mockImplementation(() => { const next = deferred(); polls.push(next); return next.promise })
    const save = deferred()
    const savePolicy = vi.fn(() => save.promise)
    const user = userEvent.setup()
    const { client } = mount({ loadPolicy, savePolicy })
    await screen.findByDisplayValue('192.0.2.0/24')
    await user.click(screen.getByRole('button', { name: '통신 정책 저장' }))
    await waitFor(() => expect(savePolicy).toHaveBeenCalledTimes(1))
    // A live (not cancelled) poll is in flight while the save is still out.
    await waitFor(() => expect(client.isFetching({ queryKey: ['vm-network-policy', 'user', vmOne] })).toBe(1))
    await act(async () => save.resolve({ ...base, revision: 4, applyState: 'PENDING' }))
    expect(await screen.findByText('반영 대기')).toBeInTheDocument()
    // Every poll started so far answers with the revision from before the save.
    await act(async () => { for (const poll of polls) poll.resolve({ ...base, applyState: 'APPLIED' }) })
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)) })
    expect(client.getQueryData<VmNetworkPolicyView>(['vm-network-policy', 'user', vmOne])?.revision).toBe(4)
    expect(screen.getByText('반영 대기')).toBeInTheDocument()
    expect(screen.queryByText('설정 확인됨')).not.toBeInTheDocument()
  })

  test('keeps administrator reads under the admin prefix so an authority change drops them', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const { client } = mount({ surface: 'admin', canEdit: false })
    await screen.findByText('설정 확인됨')
    expect(client.getQueryData(['admin', 'vm-network-policy', vmOne])).toBeDefined()
    expect(client.getQueryData(['vm-network-policy', 'admin', vmOne])).toBeUndefined()
  })

  test('keeps an edit made at the moment the editor appears', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    let edited = false
    const observer = new MutationObserver(() => {
      const peer = screen.queryByLabelText('출발지 IP/CIDR')
      if (!peer || edited) return
      edited = true
      fireEvent.change(peer, { target: { value: '198.51.100.0/24' } })
    })
    observer.observe(document.body, { childList: true, subtree: true })
    try {
      mount()
      await waitFor(() => expect(edited).toBe(true))
      expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('198.51.100.0/24')
    } finally {
      observer.disconnect()
    }
  })

  test('keeps the editor and the draft when a background refresh fails', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const failingPoll = deferred()
    const nextPoll = deferred()
    const loadPolicy = vi.fn()
      .mockResolvedValueOnce({ ...base, applyState: 'PENDING' })
      .mockImplementationOnce(() => failingPoll.promise)
      .mockImplementation(() => nextPoll.promise)
    const user = userEvent.setup()
    mount({ loadPolicy })
    const peer = await screen.findByLabelText('출발지 IP/CIDR')
    await user.clear(peer)
    await user.type(peer, '198.51.100.0/24')
    await waitFor(() => expect(loadPolicy).toHaveBeenCalledTimes(2))
    await act(async () => failingPoll.reject({ status: 503, code: 'SERVICE_UNAVAILABLE', title: '일시 오류', detail: '잠시 뒤 다시 시도해 주세요.' }))
    expect(await screen.findByText('최신 상태를 확인하지 못했어요')).toBeInTheDocument()
    expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('198.51.100.0/24')
    expect(screen.getByRole('button', { name: '통신 정책 저장' })).toBeEnabled()
    // A transient failure keeps polling; the next answer clears the warning and keeps the draft.
    await waitFor(() => expect(loadPolicy).toHaveBeenCalledTimes(3))
    await act(async () => nextPoll.resolve({ ...base, applyState: 'APPLIED' }))
    await waitFor(() => expect(screen.queryByText('최신 상태를 확인하지 못했어요')).not.toBeInTheDocument())
    expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('198.51.100.0/24')
  })

  test.each([
    ['revoked grant', { status: 403, code: 'WORKSPACE_ROLE_INSUFFICIENT', title: 'VM 통신 정책을 조회할 수 없어요', detail: 'VM 열람자 이상의 접근 권한이 필요해요.' }],
    ['masked target', { status: 404, code: 'RESOURCE_NOT_FOUND', title: '리소스를 찾을 수 없어요', detail: 'VM을 찾을 수 없어요.' }],
    ['expired session', { status: 401, code: 'UNAUTHORIZED', title: '로그인이 필요해요', detail: '다시 로그인해 주세요.' }],
  ])('hides the earlier rules and drops the draft when a refresh reports a %s', async (_name, problem) => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const failingPoll = deferred()
    const loadPolicy = vi.fn()
      .mockResolvedValueOnce({ ...base, applyState: 'PENDING' })
      .mockImplementationOnce(() => failingPoll.promise)
      .mockResolvedValue({ ...base, applyState: 'APPLIED' })
    const user = userEvent.setup()
    mount({ loadPolicy })
    const peer = await screen.findByLabelText('출발지 IP/CIDR')
    await user.clear(peer)
    await user.type(peer, '198.51.100.0/24')
    await waitFor(() => expect(loadPolicy).toHaveBeenCalledTimes(2))
    await act(async () => failingPoll.reject(problem))
    expect(await screen.findByText('VM 통신 정책을 불러오지 못했어요')).toBeInTheDocument()
    expect(screen.getByText(problem.detail)).toBeInTheDocument()
    expect(screen.queryByLabelText('출발지 IP/CIDR')).not.toBeInTheDocument()
    expect(screen.queryByText('플랫폼 SSH 접속')).not.toBeInTheDocument()
    expect(screen.queryByDisplayValue('198.51.100.0/24')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '통신 정책 저장' })).not.toBeInTheDocument()
    // Polling stops once access is lost instead of asking again every interval.
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(loadPolicy).toHaveBeenCalledTimes(2)
    // Access restored: the editor starts again from the server, not from the old draft.
    await user.click(screen.getByRole('button', { name: '다시 시도' }))
    await waitFor(() => expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue(base.rules[0].peer))
  })

  test('re-reads the policy after a refused save and hides the rules once read access is gone', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const forbidden = { status: 403, code: 'WORKSPACE_ROLE_INSUFFICIENT', title: 'VM 통신 정책을 변경할 수 없어요', detail: 'VM 편집자 이상의 접근 권한이 필요해요.' }
    const masked = { status: 404, code: 'RESOURCE_NOT_FOUND', title: '리소스를 찾을 수 없어요', detail: 'VM을 찾을 수 없어요.' }
    const loadPolicy = vi.fn().mockResolvedValueOnce(base).mockRejectedValue(masked)
    const savePolicy = vi.fn().mockRejectedValue(forbidden)
    const user = userEvent.setup()
    mount({ loadPolicy, savePolicy })
    await screen.findByDisplayValue('192.0.2.0/24')
    await user.click(screen.getByRole('button', { name: '통신 정책 저장' }))
    expect(await screen.findByText('VM을 찾을 수 없어요.')).toBeInTheDocument()
    expect(loadPolicy).toHaveBeenCalledTimes(2)
    expect(screen.queryByDisplayValue('192.0.2.0/24')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '통신 정책 저장' })).not.toBeInTheDocument()
  })

  test('keeps the rules when a save is refused but read access remains', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const forbidden = { status: 403, code: 'WORKSPACE_ROLE_INSUFFICIENT', title: 'VM 통신 정책을 변경할 수 없어요', detail: 'VM 편집자 이상의 접근 권한이 필요해요.' }
    const loadPolicy = vi.fn().mockResolvedValue(base)
    const savePolicy = vi.fn().mockRejectedValue(forbidden)
    const user = userEvent.setup()
    mount({ loadPolicy, savePolicy })
    const peer = await screen.findByLabelText('출발지 IP/CIDR')
    await waitFor(() => expect(peer).toHaveValue(base.rules[0].peer))
    await user.clear(peer)
    await user.type(peer, '198.51.100.0/24')
    await user.click(screen.getByRole('button', { name: '통신 정책 저장' }))
    expect(await screen.findByText(forbidden.detail)).toBeInTheDocument()
    await waitFor(() => expect(loadPolicy).toHaveBeenCalledTimes(2))
    expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('198.51.100.0/24')
  })

  test('does not apply a deferred save response after switching VMs', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    let finish: ((value: VmNetworkPolicyView) => void) | undefined
    const loadPolicy = vi.fn((id: string) => Promise.resolve(id === vmOne
      ? base
      : { ...base, revision: 9, rules: [{ ...base.rules[0], peer: '198.51.100.0/24' }] }))
    const savePolicy = vi.fn(() => new Promise<VmNetworkPolicyView>((resolve) => { finish = resolve }))
    const user = userEvent.setup()
    const { rerenderVm } = mount({ loadPolicy, savePolicy })
    await screen.findByDisplayValue('192.0.2.0/24')
    await user.click(screen.getByRole('button', { name: '통신 정책 저장' }))
    await waitFor(() => expect(finish).toBeTypeOf('function'))
    rerenderVm(vmTwo)
    await screen.findByDisplayValue('198.51.100.0/24')
    await act(async () => finish?.({ ...base, revision: 4 }))
    expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('198.51.100.0/24')
  })

  test('does not let an old A response overwrite a newer A revision after A-B-A navigation', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    let finish: ((value: VmNetworkPolicyView) => void) | undefined
    let vmOneLoads = 0
    const latest = {
      ...base, revision: 9,
      rules: [{ ...base.rules[0], peer: '203.0.113.0/24' }],
    }
    const loadPolicy = vi.fn((id: string) => {
      if (id !== vmOne) return Promise.resolve({ ...base, revision: 6 })
      vmOneLoads += 1
      return Promise.resolve(vmOneLoads === 1 ? base : latest)
    })
    const savePolicy = vi.fn(() => new Promise<VmNetworkPolicyView>((resolve) => { finish = resolve }))
    const user = userEvent.setup()
    const { client, rerenderVm } = mount({ loadPolicy, savePolicy, strictMode: true })
    await screen.findByDisplayValue('192.0.2.0/24')
    await user.click(screen.getByRole('button', { name: '통신 정책 저장' }))
    await waitFor(() => expect(finish).toBeTypeOf('function'))
    rerenderVm(vmTwo)
    await screen.findByDisplayValue('192.0.2.0/24')
    rerenderVm(vmOne)
    await waitFor(() => expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('203.0.113.0/24'))
    await act(async () => finish?.({ ...base, revision: 4 }))
    expect(client.getQueryData<VmNetworkPolicyView>(['vm-network-policy', 'user', vmOne])?.revision).toBe(9)
    expect(screen.getByLabelText('출발지 IP/CIDR')).toHaveValue('203.0.113.0/24')
  })

  test('hides inactive and unavailable policies instead of preparing an editor', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const loadPolicy = vi.fn((id: string) => id === vmTwo
      ? Promise.resolve({
        ...base, revision: 0, rules: [], applyState: 'INACTIVE' as const,
        desiredGeneration: null, appliedGeneration: null, updatedAt: null,
      })
      : Promise.reject({ status: 409, code: 'VM_NETWORK_POLICY_UNAVAILABLE', detail: '사용할 수 없습니다.' }))
    const { rerenderVm } = mount({ loadPolicy })
    rerenderVm(vmTwo)
    await waitFor(() => expect(screen.queryByLabelText('VM 통신 정책')).not.toBeInTheDocument())
    rerenderVm(uuid(58))
    await waitFor(() => expect(screen.queryByText('VM 통신 정책을 불러오지 못했어요')).not.toBeInTheDocument())
  })

  test('shows read-only rules and distinguishes failed-closed readback from packet success', async () => {
    vi.stubEnv('VITE_VM_NETWORK_POLICY_ENABLED', '1')
    const loadPolicy = vi.fn().mockResolvedValue({
      ...base, applyState: 'FAILED_CLOSED', lastError: 'mutable rule 적용 실패',
    })
    mount({ canEdit: false, surface: 'admin', loadPolicy })
    expect(await screen.findByText('실패(차단 설정 확인)')).toBeInTheDocument()
    expect(screen.queryByText(/차단 설정 반영을 확인했습니다. 실제 연결은 별도로 확인해 주세요/)).not.toBeInTheDocument()
    expect(screen.getByText('mutable rule 적용 실패')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '통신 정책 저장' })).not.toBeInTheDocument()
    expect(screen.getByText('플랫폼 SSH 접속')).toBeInTheDocument()
  })
})
