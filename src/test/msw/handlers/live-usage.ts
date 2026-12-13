import { http, HttpResponse, type RequestHandler } from 'msw'
import type { AdminLiveRequests, AdminLiveUsage } from '../../../api/queries'
import type { components } from '../../../api/schema'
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
      total: 14, running: 9, runningVcpu: 22, runningMemoryMb: 49_152, measured: 8, busy: 1, idle: 2, complete: false,
      top: [
        { vmId: uuid(9301), name: 'agent-lab-01', ownerName: '이준호', workspaceName: '에이전틱AI프로젝트', vcpu: 2, memoryMb: 4096, cpuPercent: 97.4, memoryPercent: 71.2, uptimeSeconds: 5_400, cpuAvg1h: 91.3, cpuAvg7d: 44.2, observedHours7d: 30, busy: true, idle: false },
        { vmId: uuid(9302), name: 'render-node', ownerName: '오하늘', workspaceName: '컴퓨터그래픽스', vcpu: 4, memoryMb: 8192, cpuPercent: 83.1, memoryPercent: 92.5, uptimeSeconds: 190_000, cpuAvg1h: 62.4, cpuAvg7d: 35.1, observedHours7d: 52.5, busy: false, idle: false },
        { vmId: uuid(9303), name: 'capstone-web', ownerName: '정민재', workspaceName: '캡스톤디자인', vcpu: 2, memoryMb: 4096, cpuPercent: 12.6, memoryPercent: 43.0, uptimeSeconds: 12_000, cpuAvg1h: 9.8, cpuAvg7d: 11.4, observedHours7d: 3.3, busy: false, idle: false },
        { vmId: uuid(9304), name: 'seo-practice', ownerName: '서예린', workspaceName: '에이전틱AI프로젝트', vcpu: 1, memoryMb: 2048, cpuPercent: 0.8, memoryPercent: 22.4, uptimeSeconds: 900, cpuAvg1h: 0.6, cpuAvg7d: 0.4, observedHours7d: 140.5, busy: false, idle: true },
        { vmId: uuid(9305), name: 'data-lit-01', ownerName: null, workspaceName: '데이터 리터러시의 이해', vcpu: 2, memoryMb: 4096, cpuPercent: null, memoryPercent: null, uptimeSeconds: null, cpuAvg1h: null, cpuAvg7d: 0.9, observedHours7d: 96, busy: false, idle: true },
      ],
    },
  }
}

/** 브라우저 목업용. 같은 분에는 같은 값을 주고, 서버 CPU와 처리 중 건수는 10초마다 조금씩 움직인다. */
export function liveUsageDemo(nowMs = Date.now()): AdminLiveUsage {
  const live = liveUsageFixture(nowMs)
  const wave = (seed: number, period: number) => Math.sin(nowMs / 1000 / period + seed)
  const noise = (seed: number) => {
    const value = Math.sin(seed * 12.9898) * 43758.5453
    return value - Math.floor(value)
  }
  const secondsIntoMinute = (nowMs % 60_000) / 60_000
  live.llm.minutes = live.llm.minutes.map((minute, index) => {
    const key = Date.parse(minute.minute) / 60_000
    const base = 6 + 5 * Math.sin(key / 9) + 4 * Math.sin(key / 3.7) + noise(key) * 6 + (index > 45 ? 4 : 0)
    let requests = Math.max(0, Math.round(base))
    if (index === 59) requests = Math.round(requests * Math.max(0.15, secondsIntoMinute))
    const problems = noise(key + 0.5) > 0.9 ? 1 + Math.floor(noise(key + 0.7) * 3) : 0
    return { ...minute, requests, problems: Math.min(problems, requests), tokens: requests * (900 + Math.round(noise(key + 0.3) * 600)) }
  })
  const sum = (from: number, pick: (minute: AdminLiveUsage['llm']['minutes'][number]) => number) =>
    live.llm.minutes.slice(60 - from).reduce((total, minute) => total + pick(minute), 0)
  live.llm.windows = live.llm.windows.map((window) => {
    const requests = sum(window.minutes, (minute) => minute.requests)
    const problems = sum(window.minutes, (minute) => minute.problems)
    const rateLimited = Math.ceil(problems * 0.7)
    return { ...window, requests, rateLimited, failed: problems - rateLimited, succeeded: requests - problems }
  })
  const extraVms = [
    ['ml-train-02', '한도윤', '에이전틱AI프로젝트', 4, 8192, 68],
    ['ui-capstone', '정민재', '캡스톤디자인', 2, 4096, 35],
    ['gpu-notebook', '김서윤', '에이전틱AI프로젝트', 4, 16384, 52],
    ['db-practice', '최유나', '데이터 리터러시의 이해', 1, 2048, 18],
    ['web-demo', '오하늘', '컴퓨터그래픽스', 1, 2048, 6],
  ] as const
  const vms = [
    ...live.vms.top,
    ...extraVms.map(([name, ownerName, workspaceName, vcpu, memoryMb, cpu], index) => ({
      vmId: uuid(9320 + index), name, ownerName, workspaceName, vcpu, memoryMb,
      cpuPercent: cpu, memoryPercent: 30 + index * 9, uptimeSeconds: 3_600 * (index + 2),
      cpuAvg1h: cpu, cpuAvg7d: index === 4 ? 1.1 : cpu * 0.8, observedHours7d: 20 + index * 30, busy: false, idle: false,
    })),
    ...(['quiz-bot', 'team7-server', 'old-capstone'] as const).map((name, index) => ({
      vmId: uuid(9340 + index), name, ownerName: ['박지민', '윤서아', '정민재'][index], workspaceName: '캡스톤디자인',
      vcpu: 2, memoryMb: 4096, cpuPercent: 0.3 + index * 0.2, memoryPercent: 55 + index * 7, uptimeSeconds: 86_400 * (6 - index),
      cpuAvg1h: 0.4 + index * 0.2, cpuAvg7d: 0.2 + index * 0.3, observedHours7d: 160 - index * 40, busy: false, idle: true,
    })),
  ].map((vm, index) => vm.cpuPercent == null || vm.idle ? vm : {
    ...vm,
    cpuPercent: Math.min(100, Math.max(0, vm.cpuPercent + wave(index, 23 + index * 3) * 12 + (noise(Math.floor(nowMs / 10_000) + index) - 0.5) * 8)),
    memoryPercent: Math.min(100, Math.max(0, (vm.memoryPercent ?? 0) + wave(index + 3, 60) * 4)),
  }).map((vm) => {
    if (vm.cpuPercent == null || vm.idle) return vm
    const cpuAvg1h = Math.round(Math.min(100, (vm.cpuAvg1h ?? vm.cpuPercent) * 0.7 + vm.cpuPercent * 0.3) * 10) / 10
    const idle = (vm.cpuAvg7d ?? 100) < 2 && vm.observedHours7d >= 24
    return { ...vm, cpuAvg1h, busy: cpuAvg1h >= 80, idle: idle && cpuAvg1h < 80 }
  })
  vms.sort((a, b) => (b.cpuPercent ?? -1) - (a.cpuPercent ?? -1))
  live.vms = {
    ...live.vms,
    total: 18, running: vms.length, runningVcpu: vms.reduce((total, vm) => total + vm.vcpu, 0),
    runningMemoryMb: vms.reduce((total, vm) => total + vm.memoryMb, 0),
    // measured counts VMs the hypervisor confirms as running; a confirmed VM may still have no CPU figure.
    measured: vms.length,
    complete: true,
    busy: vms.filter((vm) => vm.busy).length,
    idle: vms.filter((vm) => vm.idle).length,
    top: vms,
  }
  live.llm.gateway = { inFlight: Math.max(0, Math.round(9 + wave(1, 17) * 7 + noise(Math.floor(nowMs / 10_000)) * 4)), maxInFlight: 64, reportedAt: live.generatedAt }
  return live
}

/** 상세 패널의 VM 최근 1시간. 1분 간격 60점이고, 이름에서 고른 값으로 서버마다 모양이 다르다. */
export function liveVmMetricsFixture(vmId: string, nowMs = Date.now()): Schemas['VmMetricsResponse'] {
  const seed = [...vmId].reduce((total, char) => total + char.charCodeAt(0), 0)
  const level = (seed % 70) / 100 + 0.1
  const lastMinute = Math.floor(nowMs / 60_000) * 60_000
  return {
    timeframe: 'HOUR',
    fetchedAt: new Date(nowMs).toISOString(),
    available: true,
    unavailableReason: null,
    points: Array.from({ length: 60 }, (_value, index) => {
      const wave = Math.sin((index + seed) / 6) * 0.15 + Math.sin((index + seed) / 2.3) * 0.05
      const climb = index > 40 ? (index - 40) * 0.012 : 0
      return {
        time: new Date(lastMinute - (59 - index) * 60_000).toISOString(),
        cpu: Math.min(1, Math.max(0, level + wave + climb)),
        memBytes: (1800 + Math.round(Math.sin(index / 9) * 200) + index * 6) * 1024 * 1024,
        memHostBytes: (2100 + index * 6) * 1024 * 1024,
        maxmemBytes: 4096 * 1024 * 1024,
        netinBps: 80_000 + Math.round(Math.abs(Math.sin(index / 4)) * 400_000),
        netoutBps: 30_000 + Math.round(Math.abs(Math.cos(index / 5)) * 150_000),
        diskReadBps: 10_000 + Math.round(Math.abs(Math.sin(index / 7)) * 90_000),
        diskWriteBps: 20_000 + Math.round(Math.abs(Math.cos(index / 3)) * 260_000),
      }
    }),
  }
}

const DEMO_MODELS = ['pickle-general', 'pickle-coder', 'gpt-5-mini', 'claude-haiku']

/** 상세 패널의 최근 요청. 같은 사람에게는 같은 모양을 주고 최근 것부터 놓는다. */
export function liveRequestsFixture(userId: string | null, nowMs = Date.now()): AdminLiveRequests {
  const seed = [...(userId ?? 'none')].reduce((total, char) => total + char.charCodeAt(0), 0)
  const requests = Array.from({ length: 12 }, (_value, index) => {
    const kind = (seed + index * 7) % 11
    const status = kind === 0 ? 'RATE_LIMITED' : kind === 5 ? 'UPSTREAM_ERROR' : 'OK'
    return {
      requestedAt: new Date(nowMs - (4 + index * 70 + (seed % 30)) * 1000).toISOString(),
      keyName: index % 4 === 3 ? '과제용 키' : '실습 키',
      model: DEMO_MODELS[(seed + index) % DEMO_MODELS.length],
      status,
      errorType: status === 'OK' ? null : status === 'RATE_LIMITED' ? 'rate_limit' : 'upstream_timeout',
      inputTokens: status === 'RATE_LIMITED' ? 0 : 400 + ((seed * (index + 3)) % 2600),
      outputTokens: status === 'OK' ? 80 + ((seed * (index + 5)) % 900) : 0,
      latencyMs: status === 'RATE_LIMITED' ? 4 : 600 + ((seed * (index + 1)) % 9000),
    }
  })
  return { generatedAt: new Date(nowMs).toISOString(), requests }
}

type Schemas = components['schemas']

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
    const live = import.meta.env.MODE === 'test' ? liveUsageFixture() : liveUsageDemo()
    if (orgId && orgId !== COURSE_REPORT_ORG_ID) {
      live.llm.topConsumers = []
      live.vms = { ...live.vms, total: 0, running: 0, runningVcpu: 0, runningMemoryMb: 0, measured: 0, busy: 0, idle: 0, complete: true, top: [] }
    }
    return HttpResponse.json(live)
  }),
  http.get('*/api/v1/admin/live-usage/vms/:vmId/metrics', ({ params, request }) => {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    const profile = ACCESS_TOKENS[token]
    const actor = profile ? mockAuthorityActor(profile) : null
    const orgId = new URL(request.url).searchParams.get('orgId')
    if (!actor || !canQueryWork(actor, ['llm.observe'], { orgId }, SYS_READERS)) {
      return problemResponse({ status: 403, title: '접근 권한이 없어요', code: 'ACCESS_DENIED' })
    }
    return HttpResponse.json(liveVmMetricsFixture(String(params.vmId)))
  }),
  http.get('*/api/v1/admin/live-usage/requests', ({ request }) => {
    const url = new URL(request.url)
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    const profile = ACCESS_TOKENS[token]
    const actor = profile ? mockAuthorityActor(profile) : null
    const orgId = url.searchParams.get('orgId')
    if (!actor || !canQueryWork(actor, ['llm.observe'], { orgId }, SYS_READERS)) {
      return problemResponse({ status: 403, title: '접근 권한이 없어요', code: 'ACCESS_DENIED' })
    }
    return HttpResponse.json(liveRequestsFixture(url.searchParams.get('userId')))
  }),
]
