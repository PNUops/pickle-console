import { http, HttpResponse, type RequestHandler } from 'msw'
import type { AdminLiveUsage } from '../../../api/queries'
import { canQueryWork, SYS_READERS } from '../../../auth/institution-authority'
import { mockAuthorityActor } from '../institution-authority'
import { uuid } from '../ids'
import { ACCESS_TOKENS, problemResponse } from './auth'
import { AGENTIC_COURSE_ID, COURSE_REPORT_ORG_ID, GRAPHICS_COURSE_ID } from './course-reports'

/** 실시간 현황 예시. 시각은 호출한 순간을 기준으로 만든다. */
export function liveUsageFixture(nowMs = Date.now()): AdminLiveUsage {
  const now = new Date(nowMs)
  const ago = (seconds: number) => new Date(nowMs - seconds * 1000).toISOString()
  const firstMinute = Math.floor(nowMs / 60_000) * 60_000 - 59 * 60_000
  const minutes = Array.from({ length: 60 }, (_value, index) => {
    const requests = index < 20 ? (index * 3) % 5 : 4 + ((index * 7) % 9) + (index > 50 ? 6 : 0)
    return {
      minute: new Date(firstMinute + index * 60_000).toISOString(),
      requests,
      problems: index === 55 ? 3 : index === 41 ? 1 : 0,
      tokens: requests * 1_050,
    }
  })
  const sum = (from: number) => minutes.slice(60 - from).reduce((total, minute) => total + minute.requests, 0)
  const window = (length: number, rateLimited: number, failed: number, activeKeys: number) => {
    const requests = sum(length)
    return {
      minutes: length, requests, succeeded: requests - rateLimited - failed, rateLimited, failed,
      inputTokens: requests * 920, outputTokens: requests * 130, activeKeys, avgLatencyMs: 2_300,
    }
  }
  return {
    generatedAt: now.toISOString(),
    llm: {
      windows: [window(5, 3, 0, 4), window(15, 3, 1, 6), window(60, 3, 1, 9)],
      minutes,
      topConsumers: [
        { userId: uuid(9201), name: '김서윤', workspaceId: AGENTIC_COURSE_ID, workspaceName: '에이전틱AI프로젝트', requests: 61, tokens: 84_200, rateLimited: 3, failed: 0, lastRequestAt: ago(4) },
        { userId: uuid(9202), name: '이준호', workspaceId: AGENTIC_COURSE_ID, workspaceName: '에이전틱AI프로젝트', requests: 38, tokens: 51_900, rateLimited: 0, failed: 1, lastRequestAt: ago(25) },
        { userId: uuid(9203), name: '박지민', workspaceId: AGENTIC_COURSE_ID, workspaceName: '에이전틱AI프로젝트', requests: 22, tokens: 20_400, rateLimited: 0, failed: 0, lastRequestAt: ago(140) },
        { userId: uuid(9210), name: '오하늘', workspaceId: GRAPHICS_COURSE_ID, workspaceName: '컴퓨터그래픽스', requests: 9, tokens: 7_800, rateLimited: 0, failed: 0, lastRequestAt: ago(410) },
      ],
      lastRequestAt: ago(4),
      gateway: { inFlight: 5, maxInFlight: 64, reportedAt: ago(3) },
    },
    vms: {
      total: 14, running: 9, runningVcpu: 22, runningMemoryMb: 49_152, measured: 8, busy: 2, complete: false,
      top: [
        { vmId: uuid(9301), name: 'agent-lab-01', ownerName: '이준호', workspaceName: '에이전틱AI프로젝트', vcpu: 2, memoryMb: 4096, cpuPercent: 97.4, memoryPercent: 71.2, uptimeSeconds: 5_400 },
        { vmId: uuid(9302), name: 'render-node', ownerName: '오하늘', workspaceName: '컴퓨터그래픽스', vcpu: 4, memoryMb: 8192, cpuPercent: 83.1, memoryPercent: 88.5, uptimeSeconds: 190_000 },
        { vmId: uuid(9303), name: 'capstone-web', ownerName: '정민재', workspaceName: '캡스톤디자인', vcpu: 2, memoryMb: 4096, cpuPercent: 12.6, memoryPercent: 43.0, uptimeSeconds: 12_000 },
        { vmId: uuid(9304), name: 'seo-practice', ownerName: '서예린', workspaceName: '에이전틱AI프로젝트', vcpu: 1, memoryMb: 2048, cpuPercent: 0.8, memoryPercent: 22.4, uptimeSeconds: 900 },
        { vmId: uuid(9305), name: 'data-lit-01', ownerName: null, workspaceName: '데이터 리터러시의 이해', vcpu: 2, memoryMb: 4096, cpuPercent: null, memoryPercent: null, uptimeSeconds: null },
      ],
    },
  }
}

export const liveUsageHandlers: RequestHandler[] = [
  http.get('*/api/v1/admin/live-usage', ({ request }) => {
    const url = new URL(request.url)
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    const profile = ACCESS_TOKENS[token]
    const actor = profile ? mockAuthorityActor(profile) : null
    const orgId = url.searchParams.get('orgId')
    if (!actor || !canQueryWork(actor, ['llm.observe'], { orgId }, SYS_READERS)) {
      return problemResponse({ status: 403, title: '접근 권한이 없어요', code: 'ACCESS_DENIED' })
    }
    const live = liveUsageFixture()
    if (orgId && orgId !== COURSE_REPORT_ORG_ID) {
      live.llm.topConsumers = []
      live.vms = { ...live.vms, total: 0, running: 0, runningVcpu: 0, runningMemoryMb: 0, measured: 0, busy: 0, complete: true, top: [] }
    }
    return HttpResponse.json(live)
  }),
]
