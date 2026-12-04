import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  fetchAdminLiveRequests,
  fetchAdminLiveUsage,
  type AdminLiveLlmConsumer,
  type AdminLiveUsage,
  type AdminLiveVm,
} from '../api/queries'
import { useAuth } from '../auth/auth-context'
import { canQueryWork, SYS_READERS } from '../auth/institution-authority'
import { formatCount, formatMemoryGb, formatTokens } from '../components/course-report/course-report-format'
import { Gauge, RequestFlowChart, Ring, Sparkline } from '../components/live-usage/LiveCharts'
import { agoLabel, clockLabel, LIVE_REFRESH_MS, uptimeLabel, usageTone } from '../components/live-usage/live-format'
import { Alert, Card, Drawer, LinkButton, PageHeader, Spinner } from '../components/ui'
import { cn } from '../lib/cn'
import { adminPaths } from '../lib/paths'
import { useAdminScope } from '../lib/use-admin-scope'

/** 화면을 열어 둔 동안 쌓는 표본 수. 10초마다 하나라 30개면 5분이다. */
const HISTORY_SAMPLES = 30

const LiveVmCharts = lazy(() => import('../components/live-usage/LiveVmCharts'))

/** 지금 누가 AI와 서버를 얼마나 쓰는지. 10초마다 새로 읽는다. */
export function AdminLiveUsagePage() {
  const { user } = useAuth()
  const scope = useAdminScope()
  const allowed = canQueryWork(user, ['llm.observe'], { orgId: scope.activeOrgId }, SYS_READERS)

  const live = useQuery({
    queryKey: ['admin', 'live-usage', user?.id, scope.activeOrgId ?? null],
    queryFn: () => fetchAdminLiveUsage({ orgId: scope.activeOrgId }),
    enabled: scope.ready && allowed,
    refetchInterval: LIVE_REFRESH_MS,
    staleTime: LIVE_REFRESH_MS / 2,
  })
  const history = useLiveHistory(live.data)

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="실시간 현황"
        title="지금 쓰는 사람"
        description="최근 1시간의 AI 요청과 지금 켜져 있는 서버예요. 10초마다 새로 읽어요."
        actions={live.data
          ? <LivePulse at={live.data.generatedAt} updatedAt={live.dataUpdatedAt} fetching={live.isFetching} stale={live.isError} />
          : undefined}
      />
      {!allowed && <Alert variant="danger">실시간 현황을 볼 권한이 없어요. LLM 사용량 조회 권한이 필요해요.</Alert>}
      {allowed && live.isPending && (
        <div className="flex justify-center py-12"><Spinner label="실시간 현황 불러오는 중" /></div>
      )}
      {live.isError && !live.data && <Alert variant="danger">{live.error.message}</Alert>}
      {live.isError && live.data && (
        <Alert variant="warning">새로 읽지 못했어요. {clockLabel(live.data.generatedAt)} 기준 화면이에요.</Alert>
      )}
      {live.data && <Live data={live.data} history={history} orgId={scope.activeOrgId ?? undefined} />}
    </div>
  )
}

interface LiveHistory {
  at: string | null
  inFlight: number[]
  cpu: Record<string, number[]>
}

/** 응답마다 게이트웨이 처리 중 건수와 서버별 CPU를 쌓아 짧은 추세를 만든다. */
function useLiveHistory(data: AdminLiveUsage | undefined): LiveHistory {
  const [history, setHistory] = useState<LiveHistory>({ at: null, inFlight: [], cpu: {} })
  useEffect(() => {
    if (!data) return
    setHistory((previous) => {
      if (previous.at === data.generatedAt) return previous
      const push = (list: number[] | undefined, value: number) => [...(list ?? []), value].slice(-HISTORY_SAMPLES)
      const cpu: Record<string, number[]> = {}
      for (const vm of data.vms.top) {
        if (vm.cpuPercent != null) cpu[vm.vmId] = push(previous.cpu[vm.vmId], vm.cpuPercent)
      }
      return {
        at: data.generatedAt,
        inFlight: data.llm.gateway ? push(previous.inFlight, data.llm.gateway.inFlight) : previous.inFlight,
        cpu,
      }
    })
  }, [data])
  return history
}

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])
  return now
}

function LivePulse({ at, updatedAt, fetching, stale }: { at: string; updatedAt: number; fetching: boolean; stale: boolean }) {
  const now = useNow()
  const left = Math.max(0, Math.ceil((updatedAt + LIVE_REFRESH_MS - now) / 1000))
  return (
    <div className="flex items-center gap-3 rounded-full border border-neutral-200 bg-white py-1.5 pl-3 pr-4 shadow-sm" aria-live="polite">
      <span className="relative flex size-2.5" aria-hidden="true">
        {!stale && <span className="absolute inline-flex size-full animate-ping rounded-full bg-success-500 opacity-60" />}
        <span className={cn('relative inline-flex size-2.5 rounded-full', stale ? 'bg-warning-500' : 'bg-success-500')} />
      </span>
      <span className={cn('text-xs font-bold tracking-wider', stale ? 'text-warning-700' : 'text-success-700')}>
        {stale ? '지연' : 'LIVE'}
      </span>
      <span className="type-caption tabular-nums text-foreground-muted">
        {clockLabel(at)} 기준, {fetching ? '읽는 중' : document.hidden ? '화면이 가려져 멈춤' : left > 0 ? `${left}초 뒤 갱신` : '곧 갱신'}
      </span>
    </div>
  )
}

type Health = 'good' | 'warn' | 'bad'

const HEALTH_DOT: Record<Health, string> = { good: 'bg-success-500', warn: 'bg-warning-500', bad: 'bg-danger-500' }
const HEALTH_PILL: Record<Health, string> = {
  good: 'border-success-200 bg-success-50 text-success-800',
  warn: 'border-warning-200 bg-warning-50 text-warning-800',
  bad: 'border-danger-200 bg-danger-50 text-danger-800',
}

function HealthPill({ health, children }: { health: Health; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium', HEALTH_PILL[health])}>
      <span className={cn('size-1.5 rounded-full', HEALTH_DOT[health])} aria-hidden="true" />
      {children}
    </span>
  )
}

type Selection = { kind: 'vm'; id: string } | { kind: 'consumer'; key: string } | null

const consumerKey = (consumer: AdminLiveLlmConsumer) => `${consumer.userId ?? 'none'}-${consumer.workspaceId}`

function Live({ data, history, orgId }: { data: AdminLiveUsage; history: LiveHistory; orgId?: string }) {
  const { llm, vms } = data
  const [selected, setSelected] = useState<Selection>(null)
  const selectedVm = selected?.kind === 'vm' ? vms.top.find((vm) => vm.vmId === selected.id) : undefined
  const selectedConsumer = selected?.kind === 'consumer'
    ? llm.topConsumers.find((consumer) => consumerKey(consumer) === selected.key)
    : undefined
  const [five, fifteen] = llm.windows
  const problems15 = (fifteen?.rateLimited ?? 0) + (fifteen?.failed ?? 0)
  const problemShare = fifteen && fifteen.requests > 0 ? problems15 / fifteen.requests : 0
  const minutes = llm.minutes
  const recent = minutes.slice(-30)
  const lastFive = minutes.slice(-5).reduce((sum, minute) => sum + minute.requests, 0)
  const prevFive = minutes.slice(-10, -5).reduce((sum, minute) => sum + minute.requests, 0)
  const tokensLastFive = minutes.slice(-5).reduce((sum, minute) => sum + minute.tokens, 0)
  const tokensPrevFive = minutes.slice(-10, -5).reduce((sum, minute) => sum + minute.tokens, 0)

  const aiHealth: Health = problemShare >= 0.2 ? 'bad' : problemShare >= 0.05 ? 'warn' : 'good'
  const gateway = llm.gateway
  const gatewayRatio = gateway?.maxInFlight ? gateway.inFlight / gateway.maxInFlight : 0
  const gatewayHealth: Health = !gateway ? 'warn' : gatewayRatio >= 0.9 ? 'bad' : gatewayRatio >= 0.7 ? 'warn' : 'good'
  const vmHealth: Health = vms.busy > 0 ? 'warn' : !vms.complete && vms.running > 0 ? 'warn' : 'good'

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-base leading-relaxed text-foreground-primary">
              최근 5분 동안 AI 요청이 <strong>{formatCount(five?.requests ?? 0)}회</strong> 있었어요.{' '}
              {(fifteen?.activeKeys ?? 0) > 0
                ? <>최근 15분 동안 키 <strong>{formatCount(fifteen!.activeKeys)}개</strong>가 요청을 보냈어요. </>
                : <>최근 15분 동안 요청을 보낸 키가 없어요. </>}
              서버는 <strong>{formatCount(vms.running)}대</strong>가 켜져 있고
              {vms.busy > 0 ? <> 그중 <strong>{vms.busy}대</strong>가 바빠요.</> : <> 바쁜 서버는 없어요.</>}
            </p>
            <p className="type-caption mt-1 text-foreground-muted">
              AI 요청은 끝난 뒤에 기록돼요.
              {llm.lastRequestAt && <> 마지막 요청은 {agoLabel(llm.lastRequestAt, data.generatedAt)}이에요.</>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            <HealthPill health={aiHealth}>
              {aiHealth === 'good' ? 'AI 요청 정상' : `AI 거절과 실패 ${Math.round(problemShare * 100)}%`}
            </HealthPill>
            <HealthPill health={gatewayHealth}>
              {!gateway ? 'LLM 보고 없음' : gatewayHealth === 'good' ? 'LLM 처리 여유' : 'LLM 처리 몰림'}
            </HealthPill>
            <HealthPill health={vmHealth}>
              {vms.busy > 0 ? `바쁜 서버 ${vms.busy}대` : vmHealth === 'warn' ? '일부 서버 측정 안 됨' : '서버 정상'}
            </HealthPill>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="분당 AI 요청"
          value={(lastFive / 5).toFixed(1)}
          unit="회/분"
          delta={deltaLabel(lastFive, prevFive)}
          note="최근 5분 평균, 30분 추세"
        >
          <Sparkline values={recent.map((minute) => minute.requests)} className="text-primary-500" />
        </KpiCard>
        <KpiCard
          label="분당 글자량"
          value={formatTokens(Math.round(tokensLastFive / 5))}
          unit="/분"
          delta={deltaLabel(tokensLastFive, tokensPrevFive)}
          note="입력과 출력 합계"
        >
          <Sparkline values={recent.map((minute) => minute.tokens)} className="text-[#7c4dcc]" />
        </KpiCard>
        <KpiCard
          label="거절과 실패"
          value={formatCount(problems15)}
          unit="회"
          tone={problems15 > 0 ? 'danger' : 'normal'}
          note={problems15 === 0
            ? '최근 15분 문제 없음'
            : `최근 15분, 한도 초과 ${formatCount(fifteen?.rateLimited ?? 0)} 실패 ${formatCount(fifteen?.failed ?? 0)}`}
        >
          <Sparkline values={recent.map((minute) => minute.problems)} className="text-danger-500" max={3} />
        </KpiCard>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-neutral-500">LLM 지금 처리 중</div>
            <SectionLink to={adminPaths.llmStatus(orgId)}>LLM 상태</SectionLink>
          </div>
          {gateway ? (
            <>
              <Gauge value={gateway.inFlight} max={gateway.maxInFlight || 1}
                className={gatewayHealth === 'bad' ? 'text-danger-500' : gatewayHealth === 'warn' ? 'text-warning-500' : 'text-success-500'}>
                <div className="text-2xl font-bold tabular-nums text-neutral-900">{formatCount(gateway.inFlight)}</div>
              </Gauge>
              <div className="mt-1 flex justify-between text-xs text-neutral-500">
                <span>0</span>
                <span>모든 기관 합계</span>
                <span>{gateway.maxInFlight ? formatCount(gateway.maxInFlight) : '최대 미상'}</span>
              </div>
              {history.inFlight.length > 1 && (
                <Sparkline values={history.inFlight} className="mt-2 text-success-600" height={20} fill={false} />
              )}
            </>
          ) : (
            <p className="mt-6 text-sm text-foreground-muted">게이트웨이 보고가 30초 넘게 없어요.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground-primary">AI 요청 흐름</h2>
              <p className="type-caption mt-0.5 text-foreground-muted">최근 1시간, 1분 단위예요. 마우스를 올리면 그 분의 값을 보여 줘요.</p>
            </div>
            <div className="flex gap-3 text-xs text-foreground-secondary">
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-primary-500" />요청</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-1 rounded-sm bg-danger-500" />거절과 실패</span>
            </div>
          </div>
          {minutes.every((minute) => minute.requests === 0) ? (
            <p className="py-10 text-center text-sm text-foreground-muted">최근 1시간 동안 AI 요청이 없어요.</p>
          ) : (
            <RequestFlowChart
              points={minutes.map((minute) => ({
                label: clockLabel(minute.minute).slice(0, 5),
                requests: minute.requests,
                problems: minute.problems,
              }))}
            />
          )}
          <p className="sr-only">최근 1시간 AI 요청 {formatCount(minutes.reduce((sum, minute) => sum + minute.requests, 0))}회</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground-primary">서버 자원</h2>
            <SectionLink to={adminPaths.vms(orgId)}>서버 목록</SectionLink>
          </div>
          <p className="type-caption mt-0.5 text-foreground-muted">지금 켜진 서버가 잡고 있는 자원이에요.</p>
          <div className="mt-5 flex items-center gap-5">
            <Ring value={vms.running} max={Math.max(1, vms.total)} className="text-primary-500" size={104}>
              <span className="text-xl font-bold tabular-nums text-neutral-900">{formatCount(vms.running)}</span>
              <span className="type-caption text-foreground-muted">/ {formatCount(vms.total)}대</span>
            </Ring>
            <dl className="grid flex-1 gap-3">
              <ResourceStat label="CPU" value={`${formatCount(vms.runningVcpu)}개`} />
              <ResourceStat label="메모리" value={formatMemoryGb(vms.runningMemoryMb)} />
              <ResourceStat
                label="바쁜 서버"
                value={`${formatCount(vms.busy)}대`}
                tone={vms.busy > 0 ? 'warn' : undefined}
              />
            </dl>
          </div>
          <div className="mt-5 border-t border-neutral-100 pt-4">
            <div className="flex justify-between text-xs text-foreground-secondary">
              <span>사용률 측정</span>
              <span className="tabular-nums">{formatCount(vms.measured)} / {formatCount(vms.running)}대</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-neutral-100">
              <div className={cn('h-full rounded-full', vms.complete ? 'bg-success-500' : 'bg-warning-500')}
                style={{ width: `${vms.running ? (vms.measured / vms.running) * 100 : 100}%` }} />
            </div>
            {!vms.complete && vms.running > 0 && (
              <p className="type-caption mt-1.5 text-warning-700">
                {formatCount(vms.running - vms.measured)}대의 사용률을 읽지 못했어요.
              </p>
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-foreground-primary">서버 지도</h2>
            <p className="type-caption mt-0.5 text-foreground-muted">
              CPU를 많이 쓰는 순서예요. 최대 10대. 작은 선은 이 화면을 연 뒤의 CPU 변화예요. 누르면 자세히 보여 줘요.
            </p>
          </div>
          <div className="flex gap-3 text-xs text-foreground-secondary">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-primary-500" />보통</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warning-500" />80% 이상</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-danger-500" />95% 이상</span>
          </div>
        </div>
        {vms.top.length === 0 ? (
          <p className="text-sm text-foreground-muted">켜져 있는 서버가 없어요.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5" aria-label="CPU를 많이 쓰는 서버">
            {vms.top.map((vm) => (
              <VmTile key={vm.vmId} vm={vm} trend={history.cpu[vm.vmId] ?? []}
                onOpen={() => setSelected({ kind: 'vm', id: vm.vmId })} />
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="text-base font-semibold text-foreground-primary">지금 많이 쓰는 사람</h2>
        <p className="type-caption mt-0.5 text-foreground-muted">최근 15분 AI 요청이 많은 순서예요. 최대 10명. 초록 점은 1분 안에 요청한 사람이에요. 누르면 자세히 보여 줘요.</p>
        {llm.topConsumers.length === 0 ? (
          <p className="mt-4 text-sm text-foreground-muted">최근 15분 동안 AI 요청이 없어요.</p>
        ) : (
          <ol className="mt-4 space-y-3" aria-label="최근 15분 많이 쓴 사람">
            {llm.topConsumers.map((consumer, index) => (
              <ConsumerBar
                key={consumerKey(consumer)}
                rank={index + 1}
                onOpen={() => setSelected({ kind: 'consumer', key: consumerKey(consumer) })}
                consumer={consumer}
                top={llm.topConsumers[0].requests}
                total={fifteen?.requests ?? 0}
                now={data.generatedAt}
              />
            ))}
          </ol>
        )}
      </Card>

      <Drawer open={selected?.kind === 'vm'} onClose={() => setSelected(null)} title={selectedVm?.name ?? '서버'}>
        {selectedVm
          ? <VmDetail vm={selectedVm} orgId={orgId} />
          : <p className="text-sm text-foreground-muted">이 서버가 CPU 상위 10대에서 빠졌어요.</p>}
      </Drawer>
      <Drawer open={selected?.kind === 'consumer'} onClose={() => setSelected(null)} title={selectedConsumer?.name ?? '사용자'}>
        {selectedConsumer
          ? <ConsumerDetail consumer={selectedConsumer} total={fifteen?.requests ?? 0} now={data.generatedAt} orgId={orgId} />
          : <p className="text-sm text-foreground-muted">최근 15분 상위 10명에서 빠졌어요.</p>}
      </Drawer>
    </>
  )
}

function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="text-xs font-medium text-primary-700 hover:underline">
      {children} →
    </Link>
  )
}

function deltaLabel(current: number, previous: number): { text: string; up: boolean | null } {
  if (previous === 0) return { text: current === 0 ? '변화 없음' : '새로 늘어남', up: current === 0 ? null : true }
  const change = Math.round(((current - previous) / previous) * 100)
  if (change === 0) return { text: '직전 5분과 같음', up: null }
  return { text: `직전 5분보다 ${Math.abs(change)}% ${change > 0 ? '많음' : '적음'}`, up: change > 0 }
}

function KpiCard({
  label,
  value,
  unit,
  delta,
  note,
  tone = 'normal',
  children,
}: {
  label: string
  value: string
  unit: string
  delta?: { text: string; up: boolean | null }
  note: string
  tone?: 'normal' | 'danger'
  children: ReactNode
}) {
  return (
    <Card className={cn('flex flex-col p-5', tone === 'danger' && 'border-danger-200')}>
      <div className="text-xs font-medium text-neutral-500">{label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={cn('text-3xl font-bold tabular-nums', tone === 'danger' ? 'text-danger-600' : 'text-neutral-900')}>{value}</span>
        <span className="text-sm text-neutral-500">{unit}</span>
      </div>
      {delta && (
        <div className={cn(
          'mt-1 inline-flex w-fit items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium',
          delta.up == null ? 'bg-neutral-100 text-neutral-600' : delta.up ? 'bg-primary-50 text-primary-700' : 'bg-neutral-100 text-neutral-700',
        )}>
          {delta.up != null && <span aria-hidden="true">{delta.up ? '▲' : '▼'}</span>}
          {delta.text}
        </div>
      )}
      <div className="mt-auto pt-3">{children}</div>
      <div className="type-caption mt-1 text-foreground-muted">{note}</div>
    </Card>
  )
}

function ResourceStat({ label, value, tone }: { label: string; value: string; tone?: 'warn' }) {
  return (
    <div className="flex items-baseline justify-between border-b border-dashed border-neutral-100 pb-2 last:border-0 last:pb-0">
      <dt className="text-xs text-foreground-secondary">{label}</dt>
      <dd className={cn('text-base font-semibold tabular-nums', tone === 'warn' ? 'text-warning-700' : 'text-neutral-900')}>{value}</dd>
    </div>
  )
}

const TILE_TONES = {
  danger: { text: 'text-danger-600', border: 'border-danger-200 bg-danger-50/40', bar: 'bg-danger-500', line: 'text-danger-500' },
  warning: { text: 'text-warning-700', border: 'border-warning-200 bg-warning-50/40', bar: 'bg-warning-500', line: 'text-warning-500' },
  normal: { text: 'text-neutral-900', border: 'border-neutral-200', bar: 'bg-primary-500', line: 'text-primary-500' },
} as const

function VmTile({ vm, trend, onOpen }: { vm: AdminLiveVm; trend: number[]; onOpen: () => void }) {
  const measured = vm.cpuPercent != null
  const tone = TILE_TONES[usageTone(vm.cpuPercent)]
  return (
    <li>
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${vm.name} 자세히 보기`}
      className={cn(
        'flex size-full flex-col rounded-xl border p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary-600',
        measured ? tone.border : 'border-dashed border-neutral-200 bg-neutral-50',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-foreground-primary" title={vm.name}>{vm.name}</div>
          <div className="type-caption truncate text-foreground-muted">{vm.ownerName ?? '소유자 없음'}, {vm.workspaceName}</div>
        </div>
        <span className={cn('text-xl font-bold tabular-nums', measured ? tone.text : 'text-neutral-400')}>
          {measured ? `${Math.round(vm.cpuPercent!)}%` : '?'}
        </span>
      </div>
      {measured ? (
        <>
          <div className="mt-2 h-8">
            {trend.length > 1
              ? <Sparkline values={trend} max={100} className={tone.line} height={32} />
              : <div className="flex h-full items-end"><div className="h-px w-full bg-neutral-200" /></div>}
          </div>
          <UsageLine label="메모리" percent={vm.memoryPercent} name={vm.name} />
        </>
      ) : (
        <p className="type-caption mt-3 text-foreground-muted">사용률을 읽지 못했어요.</p>
      )}
      <div className="type-caption mt-2 flex justify-between text-foreground-muted">
        <span>CPU {vm.vcpu}개, {formatMemoryGb(vm.memoryMb)}</span>
        <span>{uptimeLabel(vm.uptimeSeconds)}째</span>
      </div>
    </button>
    </li>
  )
}

function UsageLine({ label, percent, name }: { label: string; percent: number | null | undefined; name: string }) {
  if (percent == null) return null
  const shown = Math.min(100, Math.max(0, percent))
  const tone = TILE_TONES[usageTone(percent)]
  return (
    <div className="mt-2">
      <div className="type-caption flex justify-between text-foreground-secondary">
        <span>{label}</span>
        <span className="tabular-nums">{Math.round(percent)}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-neutral-100" role="progressbar" aria-label={`${name} ${label} 사용률`}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shown)}>
        <div className={cn('h-full rounded-full transition-[width] duration-700', tone.bar)} style={{ width: `${shown}%` }} />
      </div>
    </div>
  )
}

function ConsumerBar({
  rank,
  consumer,
  top,
  total,
  now,
  onOpen,
}: {
  rank: number
  consumer: AdminLiveLlmConsumer
  top: number
  total: number
  now: string
  onOpen: () => void
}) {
  const width = top > 0 ? (consumer.requests / top) * 100 : 0
  const problems = consumer.rateLimited + consumer.failed
  const problemWidth = consumer.requests > 0 ? (problems / consumer.requests) * 100 : 0
  const share = total > 0 ? Math.round((consumer.requests / total) * 100) : 0
  const active = consumer.lastRequestAt != null && Date.parse(now) - Date.parse(consumer.lastRequestAt) < 60_000
  return (
    <li>
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${consumer.name ?? '소유자 없음'} 자세히 보기`}
      className="grid w-full grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-x-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-primary-600 sm:grid-cols-[1.5rem_minmax(8rem,14rem)_minmax(0,1fr)_7rem]"
    >
      <span className="text-sm font-semibold tabular-nums text-neutral-400">{rank}</span>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={cn('size-2 shrink-0 rounded-full', active ? 'bg-success-500' : 'bg-neutral-300')}
            aria-label={active ? '1분 안에 요청함' : undefined} />
          <span className="truncate text-sm font-medium text-foreground-primary">{consumer.name ?? '소유자 없음'}</span>
        </div>
        <div className="type-caption truncate pl-3.5 text-foreground-muted">{consumer.workspaceName}</div>
      </div>
      <div className="col-start-2 mt-1.5 sm:col-start-auto sm:mt-0">
        <div className="flex h-5 overflow-hidden rounded-md bg-neutral-50">
          <div className="flex h-full overflow-hidden rounded-md bg-primary-500 transition-[width] duration-700" style={{ width: `${width}%` }}>
            <div className="ml-auto h-full bg-danger-500" style={{ width: `${problemWidth}%` }} />
          </div>
        </div>
        <div className="type-caption mt-0.5 flex flex-wrap gap-x-3 text-foreground-muted">
          <span className="tabular-nums text-foreground-secondary">{formatCount(consumer.requests)}회, 전체의 {share}%</span>
          <span>글자량 {formatTokens(consumer.tokens)}</span>
          {consumer.rateLimited > 0 && <span className="text-warning-700">한도 초과 {consumer.rateLimited}</span>}
          {consumer.failed > 0 && <span className="text-danger-600">실패 {consumer.failed}</span>}
        </div>
      </div>
      <span className="type-caption col-start-2 text-foreground-muted sm:col-start-auto sm:text-right">
        {agoLabel(consumer.lastRequestAt, now)}
      </span>
    </button>
    </li>
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-neutral-100 py-2.5 last:border-0">
      <dt className="text-sm text-foreground-secondary">{label}</dt>
      <dd className="text-right text-sm font-medium text-foreground-primary">{children}</dd>
    </div>
  )
}

function VmDetail({ vm, orgId }: { vm: AdminLiveVm; orgId?: string }) {
  const tone = TILE_TONES[usageTone(vm.cpuPercent)]
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-neutral-200 p-3">
          <div className="text-xs text-foreground-secondary">CPU</div>
          <div className={cn('text-3xl font-bold tabular-nums', vm.cpuPercent == null ? 'text-neutral-400' : tone.text)}>
            {vm.cpuPercent == null ? '?' : `${Math.round(vm.cpuPercent)}%`}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 p-3">
          <div className="text-xs text-foreground-secondary">메모리</div>
          <div className="text-3xl font-bold tabular-nums text-neutral-900">
            {vm.memoryPercent == null ? '?' : `${Math.round(vm.memoryPercent)}%`}
          </div>
        </div>
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <div className="text-xs text-foreground-secondary">최근 1시간</div>
          <div className="type-caption text-foreground-muted">하이퍼바이저 기록, 1분 간격</div>
        </div>
        <div className="mt-2">
          <Suspense fallback={<div className="flex justify-center py-8"><Spinner label="그래프 준비 중" /></div>}>
            <LiveVmCharts vmId={vm.vmId} orgId={orgId} />
          </Suspense>
        </div>
      </div>
      <dl>
        <DetailRow label="소유자">{vm.ownerName ?? '소유자 없음'}</DetailRow>
        <DetailRow label="워크스페이스">{vm.workspaceName}</DetailRow>
        <DetailRow label="크기">CPU {vm.vcpu}개, 메모리 {formatMemoryGb(vm.memoryMb)}</DetailRow>
        <DetailRow label="켜진 시간">{uptimeLabel(vm.uptimeSeconds)}</DetailRow>
      </dl>
      <div className="flex flex-wrap gap-2">
        <LinkButton to={adminPaths.vmDetail(vm.vmId, orgId)} variant="primary" size="sm">서버 상세 화면</LinkButton>
        <LinkButton to={adminPaths.vmDetail(vm.vmId, orgId, 'operations')} variant="secondary" size="sm">작업 기록</LinkButton>
      </div>
    </div>
  )
}

function ConsumerDetail({
  consumer,
  total,
  now,
  orgId,
}: {
  consumer: AdminLiveLlmConsumer
  total: number
  now: string
  orgId?: string
}) {
  const problems = consumer.rateLimited + consumer.failed
  const share = total > 0 ? Math.round((consumer.requests / total) * 100) : 0
  const ok = Math.max(0, consumer.requests - problems)
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-neutral-200 p-3">
          <div className="text-xs text-foreground-secondary">최근 15분 요청</div>
          <div className="text-3xl font-bold tabular-nums text-neutral-900">{formatCount(consumer.requests)}</div>
          <div className="type-caption text-foreground-muted">전체의 {share}%</div>
        </div>
        <div className="rounded-xl border border-neutral-200 p-3">
          <div className="text-xs text-foreground-secondary">글자량</div>
          <div className="text-3xl font-bold tabular-nums text-neutral-900">{formatTokens(consumer.tokens)}</div>
          <div className="type-caption text-foreground-muted">입력과 출력 합계</div>
        </div>
      </div>
      <div>
        <div className="text-xs text-foreground-secondary">요청 결과</div>
        <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-neutral-100">
          <div className="bg-success-500" style={{ width: `${consumer.requests ? (ok / consumer.requests) * 100 : 0}%` }} />
          <div className="bg-warning-500" style={{ width: `${consumer.requests ? (consumer.rateLimited / consumer.requests) * 100 : 0}%` }} />
          <div className="bg-danger-500" style={{ width: `${consumer.requests ? (consumer.failed / consumer.requests) * 100 : 0}%` }} />
        </div>
        <div className="type-caption mt-1.5 flex flex-wrap gap-x-4 text-foreground-secondary">
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-success-500" />성공 {formatCount(ok)}</span>
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-warning-500" />한도 초과 {formatCount(consumer.rateLimited)}</span>
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-danger-500" />실패 {formatCount(consumer.failed)}</span>
        </div>
      </div>
      <dl>
        <DetailRow label="워크스페이스">{consumer.workspaceName}</DetailRow>
        <DetailRow label="마지막 요청">{agoLabel(consumer.lastRequestAt, now)}</DetailRow>
        <DetailRow label="평균 요청 크기">
          {consumer.requests ? formatTokens(Math.round(consumer.tokens / consumer.requests)) : '없음'}
        </DetailRow>
      </dl>
      <RecentRequests consumer={consumer} now={now} orgId={orgId} />
      <div className="flex flex-wrap gap-2">
        {consumer.userId && (
          <LinkButton to={adminPaths.userSupport(consumer.userId, orgId)} variant="primary" size="sm">사용자 지원 화면</LinkButton>
        )}
        <LinkButton to={adminPaths.llmUsage(orgId, consumer.workspaceId)} variant="secondary" size="sm">워크스페이스 LLM 사용량</LinkButton>
        <LinkButton to={adminPaths.llmKeys(orgId, consumer.workspaceId)} variant="secondary" size="sm">키 목록</LinkButton>
      </div>
    </div>
  )
}

const REQUEST_STATUS: Record<string, { label: string; dot: string; text: string }> = {
  OK: { label: '성공', dot: 'bg-success-500', text: 'text-success-700' },
  RATE_LIMITED: { label: '한도 초과', dot: 'bg-warning-500', text: 'text-warning-700' },
}
const FAILED_STATUS = { label: '실패', dot: 'bg-danger-500', text: 'text-danger-700' }

function latencyLabel(ms: number): string {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}초`
}

function RecentRequests({ consumer, now, orgId }: { consumer: AdminLiveLlmConsumer; now: string; orgId?: string }) {
  const recent = useQuery({
    queryKey: ['admin', 'live-usage', 'requests', consumer.workspaceId, consumer.userId ?? null, orgId ?? null],
    queryFn: () => fetchAdminLiveRequests({
      workspaceId: consumer.workspaceId,
      userId: consumer.userId ?? undefined,
      orgId,
    }),
    refetchInterval: LIVE_REFRESH_MS,
  })
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div className="text-xs text-foreground-secondary">최근 요청</div>
        <div className="type-caption text-foreground-muted">최근 60분, 최근 것부터 30건까지</div>
      </div>
      {recent.isPending && <div className="flex justify-center py-6"><Spinner label="최근 요청 불러오는 중" /></div>}
      {recent.isError && !recent.data && <Alert variant="danger" className="mt-2">{recent.error.message}</Alert>}
      {recent.data && recent.data.requests.length === 0 && (
        <p className="mt-2 text-sm text-foreground-muted">최근 60분 동안 끝난 요청이 없어요.</p>
      )}
      {recent.data && recent.data.requests.length > 0 && (
        <ol className="mt-2 divide-y divide-neutral-100 rounded-xl border border-neutral-200" aria-label="최근 요청">
          {recent.data.requests.map((request, index) => {
            const status = REQUEST_STATUS[request.status] ?? FAILED_STATUS
            return (
              <li key={`${request.requestedAt}-${index}`} className="flex items-start gap-3 px-3 py-2.5">
                <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', status.dot)} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground-primary">{request.model ?? '모델 모름'}</span>
                    <span className="type-caption shrink-0 tabular-nums text-foreground-muted">
                      {clockLabel(request.requestedAt)}, {agoLabel(request.requestedAt, now)}
                    </span>
                  </div>
                  <div className="type-caption mt-0.5 flex flex-wrap gap-x-3 text-foreground-secondary">
                    <span className={cn('font-medium', status.text)}>
                      {status.label}{request.errorType && request.status !== 'OK' ? ` (${request.errorType})` : ''}
                    </span>
                    <span className="tabular-nums">입력 {formatTokens(request.inputTokens)}, 출력 {formatTokens(request.outputTokens)}</span>
                    <span className="tabular-nums">{latencyLabel(request.latencyMs)}</span>
                    <span className="truncate text-foreground-muted">{request.keyName}</span>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
