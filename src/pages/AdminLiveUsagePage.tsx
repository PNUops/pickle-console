import { useQuery } from '@tanstack/react-query'
import {
  fetchAdminLiveUsage,
  type AdminLiveLlmConsumer,
  type AdminLiveLlmMinute,
  type AdminLiveUsage,
  type AdminLiveVm,
} from '../api/queries'
import { useAuth } from '../auth/auth-context'
import { canQueryWork, SYS_READERS } from '../auth/institution-authority'
import { formatCount, formatMemoryGb, formatTokens } from '../components/course-report/course-report-format'
import { agoLabel, clockLabel, LIVE_REFRESH_MS, uptimeLabel, usageTone } from '../components/live-usage/live-format'
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Spinner,
  StatTile,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '../components/ui'
import { useAdminScope } from '../lib/use-admin-scope'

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

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="실시간 현황"
        title="지금 쓰는 사람"
        description="최근 1시간의 AI 요청과 지금 켜져 있는 서버예요. 10초마다 새로 읽어요."
        actions={live.data ? <RefreshMark at={live.data.generatedAt} fetching={live.isFetching} /> : undefined}
      />
      {!allowed && <Alert variant="danger">실시간 현황을 볼 권한이 없어요. LLM 사용량 조회 권한이 필요해요.</Alert>}
      {allowed && live.isPending && (
        <div className="flex justify-center py-12"><Spinner label="실시간 현황 불러오는 중" /></div>
      )}
      {live.isError && !live.data && <Alert variant="danger">{live.error.message}</Alert>}
      {live.isError && live.data && (
        <Alert variant="warning">새로 읽지 못했어요. {clockLabel(live.data.generatedAt)} 기준 화면이에요.</Alert>
      )}
      {live.data && <Live data={live.data} />}
    </div>
  )
}

function RefreshMark({ at, fetching }: { at: string; fetching: boolean }) {
  return (
    <p className="type-caption flex items-center gap-2 text-foreground-muted" aria-live="polite">
      <span
        aria-hidden="true"
        className={'inline-block size-2 rounded-full ' + (fetching ? 'animate-pulse bg-primary-500' : 'bg-success-500')}
      />
      {clockLabel(at)} 기준
    </p>
  )
}

function Live({ data }: { data: AdminLiveUsage }) {
  const { llm, vms } = data
  const [five, fifteen, hour] = llm.windows
  const problems15 = (fifteen?.rateLimited ?? 0) + (fifteen?.failed ?? 0)
  return (
    <>
      <Card>
        <CardContent className="p-5">
          <p className="text-base leading-relaxed text-foreground-primary">
            최근 5분 동안 AI 요청이 <strong>{formatCount(five?.requests ?? 0)}회</strong> 있었어요.{' '}
            {(fifteen?.activeKeys ?? 0) > 0
              ? <>최근 15분 동안 키 <strong>{formatCount(fifteen!.activeKeys)}개</strong>가 요청을 보냈어요. </>
              : <>최근 15분 동안 요청을 보낸 키가 없어요. </>}
            서버는 <strong>{formatCount(vms.running)}대</strong>가 켜져 있고
            {vms.busy > 0 ? <> 그중 <strong>{vms.busy}대</strong>가 바빠요.</> : <> 바쁜 서버는 없어요.</>}
          </p>
          <p className="type-caption mt-1 text-foreground-muted">
            AI 요청은 끝난 뒤에 기록돼요. 오래 걸리는 요청은 끝날 때 나타나요.
            {llm.lastRequestAt && <> 마지막 요청은 {agoLabel(llm.lastRequestAt, data.generatedAt)}이에요.</>}
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="최근 5분 AI 요청"
          value={`${formatCount(five?.requests ?? 0)}회`}
          hint={`15분 ${formatCount(fifteen?.requests ?? 0)}회, 1시간 ${formatCount(hour?.requests ?? 0)}회`}
        />
        <StatTile
          label="최근 15분 거절과 실패"
          value={`${formatCount(problems15)}회`}
          hint={problems15 === 0 ? '문제 없음' : `한도 초과 ${formatCount(fifteen?.rateLimited ?? 0)}회, 실패 ${formatCount(fifteen?.failed ?? 0)}회`}
        />
        <StatTile
          label="LLM 지금 처리 중"
          value={llm.gateway ? `${formatCount(llm.gateway.inFlight)}건` : '보고 없음'}
          hint={llm.gateway
            ? `모든 기관 합계${llm.gateway.maxInFlight ? `, 최대 ${formatCount(llm.gateway.maxInFlight)}건` : ''}`
            : '게이트웨이 보고가 30초 넘게 없어요'}
        />
        <StatTile
          label="켜진 서버"
          value={`${formatCount(vms.running)} / ${formatCount(vms.total)}대`}
          hint={`CPU ${formatCount(vms.runningVcpu)}개, 메모리 ${formatMemoryGb(vms.runningMemoryMb)}`}
        />
      </div>

      <MinuteCard minutes={llm.minutes} />

      <Card>
        <CardHeader>
          <CardTitle>최근 15분 많이 쓴 사람</CardTitle>
          <p className="type-caption mt-1 text-foreground-muted">AI 요청이 많은 순서예요. 최대 10명</p>
        </CardHeader>
        {llm.topConsumers.length === 0 ? (
          <CardContent><p className="text-sm text-foreground-muted">최근 15분 동안 AI 요청이 없어요.</p></CardContent>
        ) : (
          <div className="overflow-x-auto">
            <Table aria-label="최근 15분 많이 쓴 사람">
              <THead>
                <TR>
                  <TH>순위</TH>
                  <TH>이름</TH>
                  <TH>워크스페이스</TH>
                  <TH>AI 요청</TH>
                  <TH>글자량</TH>
                  <TH>거절과 실패</TH>
                  <TH>마지막 요청</TH>
                </TR>
              </THead>
              <TBody>
                {llm.topConsumers.map((consumer, index) => (
                  <ConsumerRow key={`${consumer.userId ?? 'none'}-${consumer.workspaceId}`} rank={index + 1}
                    consumer={consumer} now={data.generatedAt} />
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>CPU를 많이 쓰는 서버</CardTitle>
          <p className="type-caption mt-1 text-foreground-muted">켜져 있는 서버 중 CPU 사용률이 높은 순서예요. 최대 10대</p>
        </CardHeader>
        {!vms.complete && vms.running > 0 && (
          <CardContent className="pt-0">
            <Alert variant="warning">
              켜진 서버 {formatCount(vms.running)}대 중 {formatCount(vms.running - vms.measured)}대의 사용률을 읽지 못했어요.
            </Alert>
          </CardContent>
        )}
        {vms.top.length === 0 ? (
          <CardContent><p className="text-sm text-foreground-muted">켜져 있는 서버가 없어요.</p></CardContent>
        ) : (
          <div className="overflow-x-auto">
            <Table aria-label="CPU를 많이 쓰는 서버">
              <THead>
                <TR>
                  <TH>서버</TH>
                  <TH>소유자</TH>
                  <TH>워크스페이스</TH>
                  <TH>CPU</TH>
                  <TH>메모리</TH>
                  <TH>켜진 시간</TH>
                </TR>
              </THead>
              <TBody>
                {vms.top.map((vm) => <VmRow key={vm.vmId} vm={vm} />)}
              </TBody>
            </Table>
          </div>
        )}
      </Card>
    </>
  )
}

function MinuteCard({ minutes }: { minutes: AdminLiveLlmMinute[] }) {
  const max = Math.max(1, ...minutes.map((minute) => minute.requests))
  const total = minutes.reduce((sum, minute) => sum + minute.requests, 0)
  return (
    <Card>
      <CardHeader>
        <CardTitle>최근 1시간 AI 요청</CardTitle>
        <p className="type-caption mt-1 text-foreground-muted">1분마다 한 칸이에요. 빨간 부분은 거절되거나 실패한 요청이에요.</p>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="text-sm text-foreground-muted">최근 1시간 동안 AI 요청이 없어요.</p>
        ) : (
          <>
            <div className="flex h-32 items-end gap-px" aria-hidden="true">
              {minutes.map((minute) => {
                const height = minute.requests === 0 ? 0 : Math.max(3, Math.round((minute.requests / max) * 100))
                const problemShare = minute.requests === 0 ? 0 : (minute.problems / minute.requests) * 100
                return (
                  <div
                    key={minute.minute}
                    title={`${clockLabel(minute.minute).slice(0, 5)} ${formatCount(minute.requests)}회`}
                    className="flex flex-1 flex-col-reverse overflow-hidden rounded-t bg-primary-500"
                    style={{ height: `${height}%` }}
                  >
                    {minute.problems > 0 && <div className="bg-danger-500" style={{ height: `${problemShare}%` }} />}
                  </div>
                )
              })}
            </div>
            <div className="type-caption mt-1 flex justify-between text-foreground-muted" aria-hidden="true">
              <span>60분 전</span>
              <span>30분 전</span>
              <span>지금</span>
            </div>
          </>
        )}
        <p className="sr-only">최근 1시간 AI 요청 {formatCount(total)}회</p>
      </CardContent>
    </Card>
  )
}

function ConsumerRow({ rank, consumer, now }: { rank: number; consumer: AdminLiveLlmConsumer; now: string }) {
  return (
    <TR>
      <TD>{rank}</TD>
      <TD className="whitespace-nowrap font-medium">{consumer.name ?? '소유자 없음'}</TD>
      <TD className="whitespace-nowrap">{consumer.workspaceName}</TD>
      <TD>{formatCount(consumer.requests)}회</TD>
      <TD>{formatTokens(consumer.tokens)}</TD>
      <TD className="whitespace-nowrap">
        {consumer.rateLimited === 0 && consumer.failed === 0 && <span className="text-foreground-muted">없음</span>}
        {consumer.rateLimited > 0 && <Badge variant="warning">한도 초과 {consumer.rateLimited}</Badge>}{' '}
        {consumer.failed > 0 && <Badge variant="danger">실패 {consumer.failed}</Badge>}
      </TD>
      <TD className="whitespace-nowrap">{agoLabel(consumer.lastRequestAt, now)}</TD>
    </TR>
  )
}

const BAR_TONES = { danger: 'bg-danger-500', warning: 'bg-warning-500', normal: 'bg-primary-500' } as const

function UsageBar({ label, percent }: { label: string; percent: number | null | undefined }) {
  if (percent == null) return <span className="text-foreground-muted">읽지 못함</span>
  const shown = Math.min(100, Math.max(0, percent))
  return (
    <div className="flex min-w-32 items-center gap-2">
      <div
        className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(shown)}
      >
        <div className={'h-full rounded-full ' + BAR_TONES[usageTone(percent)]} style={{ width: `${shown}%` }} />
      </div>
      <span className="w-12 text-right tabular-nums">{Math.round(percent)}%</span>
    </div>
  )
}

function VmRow({ vm }: { vm: AdminLiveVm }) {
  return (
    <TR>
      <TD className="whitespace-nowrap font-medium">
        {vm.name}
        <div className="type-caption text-foreground-muted">CPU {vm.vcpu}개, 메모리 {formatMemoryGb(vm.memoryMb)}</div>
      </TD>
      <TD className="whitespace-nowrap">{vm.ownerName ?? '소유자 없음'}</TD>
      <TD className="whitespace-nowrap">{vm.workspaceName}</TD>
      <TD><UsageBar label={`${vm.name} CPU 사용률`} percent={vm.cpuPercent} /></TD>
      <TD><UsageBar label={`${vm.name} 메모리 사용률`} percent={vm.memoryPercent} /></TD>
      <TD className="whitespace-nowrap">{uptimeLabel(vm.uptimeSeconds)}</TD>
    </TR>
  )
}
