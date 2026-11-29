import { http, HttpResponse, type RequestHandler } from 'msw'
import type { components } from '../../../api/schema'
import { problemResponse } from './auth'
import { vmStore } from './vms'

type Schemas = components['schemas']
type Policy = Schemas['VmNetworkPolicyView']
type Update = Schemas['UpdateVmNetworkPolicyRequest']

const SYSTEM_RULES: Policy['systemRules'] = [
  { key: 'SSH_GATEWAY', description: '플랫폼 SSH gateway에서 VM SSH 접속' },
  { key: 'WEB_TERMINAL', description: '웹 터미널 bridge에서 VM SSH 접속' },
]

let policies = new Map<string, Policy>()

/**
 * Browser-preview scenarios, selected with `?vmPolicyFixture=`. `conflict` makes
 * another editor save first, so the next save of each VM meets a 409. `poll-error`
 * fails the second read of each VM once, as a transient outage during polling would.
 */
type Scenario = 'conflict' | 'poll-error' | null
let scenario: Scenario = null
let conflicted = new Set<string>()
let reads = new Map<string, number>()

function initial(): Policy {
  return {
    revision: 1,
    rules: [{
      direction: 'IN', action: 'ACCEPT', protocol: 'TCP',
      peer: '192.0.2.0/24', portStart: 443, portEnd: 443,
    }],
    systemRules: SYSTEM_RULES,
    applyState: 'APPLIED',
    desiredGeneration: 4,
    appliedGeneration: 4,
    lastError: null,
    updatedAt: '2026-09-18T12:00:00+09:00',
  }
}

function policy(vmId: string): Policy {
  const found = policies.get(vmId)
  if (found) return found
  const created = initial()
  policies.set(vmId, created)
  return created
}

async function update(vmId: string, request: Request, surface: 'user' | 'admin'): Promise<Response> {
  const body = await request.json() as Update
  const vm = vmStore.find((item) => item.id === vmId)
  if (surface === 'user' && vm && !vm.settingsEditAllowed) {
    return problemResponse({
      type: 'about:blank', title: 'VM 통신 정책을 변경할 수 없어요', status: 403,
      detail: 'VM 편집자 이상의 접근 권한이 필요해요.', instance: `/api/v1/vms/${vmId}/network-policy`,
      code: 'WORKSPACE_ROLE_INSUFFICIENT',
    })
  }
  if (scenario === 'conflict' && !conflicted.has(vmId)) {
    conflicted.add(vmId)
    const other = policy(vmId)
    policies.set(vmId, {
      ...other,
      revision: other.revision + 1,
      rules: [...other.rules, {
        direction: 'IN', action: 'ACCEPT', protocol: 'TCP',
        peer: '203.0.113.0/24', portStart: 22, portEnd: 22,
      }],
    })
  }
  const current = policy(vmId)
  if (body.expectedRevision !== current.revision) {
    return problemResponse({
      type: 'about:blank', title: '정책 revision 충돌', status: 409,
      detail: '최신 정책을 다시 불러오세요.', instance: `/api/v1/vms/${vmId}/network-policy`,
      code: 'VM_NETWORK_POLICY_REVISION_CONFLICT',
    })
  }
  const saved: Policy = {
    revision: current.revision + 1,
    rules: body.rules,
    systemRules: current.systemRules,
    applyState: 'PENDING',
    desiredGeneration: (current.desiredGeneration ?? 0) + 1,
    appliedGeneration: current.appliedGeneration,
    lastError: null,
    updatedAt: '2026-09-18T12:01:00+09:00',
  }
  policies.set(vmId, saved)
  return HttpResponse.json(saved, { status: 202 })
}

function read(vmId: string): Response {
  const count = (reads.get(vmId) ?? 0) + 1
  reads.set(vmId, count)
  if (scenario === 'poll-error' && count === 2) {
    return problemResponse({
      type: 'about:blank', title: '일시적인 오류', status: 503,
      detail: '잠시 뒤 다시 시도해 주세요.', instance: `/api/v1/vms/${vmId}/network-policy`,
      code: 'SERVICE_UNAVAILABLE',
    })
  }
  const current = policy(vmId)
  // The preview has no apply worker; a pending policy settles on the next read.
  if (current.applyState === 'PENDING' && scenario !== 'poll-error') {
    policies.set(vmId, { ...current, applyState: 'APPLIED', appliedGeneration: current.desiredGeneration })
  }
  return HttpResponse.json(current)
}

export const vmNetworkPolicyHandlers: RequestHandler[] = [
  http.get('*/api/v1/vms/:vmId/network-policy', ({ params }) => read(String(params.vmId))),
  http.put('*/api/v1/vms/:vmId/network-policy', ({ params, request }) =>
    update(String(params.vmId), request, 'user')),
  http.get('*/api/v1/admin/vms/:vmId/network-policy', ({ params }) => read(String(params.vmId))),
  http.put('*/api/v1/admin/vms/:vmId/network-policy', ({ params, request }) =>
    update(String(params.vmId), request, 'admin')),
]

export function seedVmNetworkPolicyFixture(value: string | null) {
  scenario = value === 'conflict' || value === 'poll-error' ? value : null
}

export function resetVmNetworkPolicyFixtures() {
  policies = new Map()
  scenario = null
  conflicted = new Set()
  reads = new Map()
}
