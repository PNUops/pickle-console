import { useState, type ReactNode } from 'react'
import type { AdminLiveUsage, AdminLiveVm } from '../../api/queries'
import { cn } from '../../lib/cn'
import { formatMemoryGb } from '../course-report/course-report-format'
import { Card } from '../ui'
import { hoursLabel, uptimeLabel } from './live-format'

/** 메모리는 캐시 때문에 늘 높게 보여서, 이 값 이상일 때만 경고로 보여 준다. */
const MEMORY_WARN_PERCENT = 90
/** 노는 서버 판단에 필요한 최소 기록 시간. API와 같은 값이다. */
const IDLE_MIN_HOURS = 24

type Vms = AdminLiveUsage['vms']

/**
 * 켜진 서버를 판단 기준으로 나눠 보여 준다. 바쁜 서버(최근 1시간 평균 CPU 80% 이상),
 * 노는 서버(최근 7일 중 하루 넘게 켜져 있었고 평균 CPU 2% 미만), 나머지는 수만 보여 주고 펼칠 수 있다.
 */
export function ServerHealth({ vms, onOpen }: { vms: Vms; onOpen: (vm: AdminLiveVm) => void }) {
  const [showNormal, setShowNormal] = useState(false)
  const busy = vms.top.filter((vm) => vm.busy)
  const idle = vms.top.filter((vm) => vm.idle).sort((a, b) => (b.observedHours7d - a.observedHours7d))
  const normal = vms.top.filter((vm) => !vm.busy && !vm.idle)
  const longest = Math.max(0, ...vms.top.map((vm) => vm.observedHours7d))
  const collecting = longest < IDLE_MIN_HOURS

  if (vms.running === 0) {
    return (
      <Section title="서버 상태">
        <p className="text-sm text-foreground-muted">켜져 있는 서버가 없어요.</p>
      </Section>
    )
  }

  return (
    <Section
      title="서버 상태"
      caption="5분마다 저장한 CPU 기록으로 판단해요. 메모리는 90% 이상일 때만 표시해요. 누르면 자세히 보여 줘요."
      aside={
        <div className="flex flex-wrap gap-2 text-xs">
          <Count tone="danger" label="바쁨" value={busy.length} />
          <Count tone="neutral" label="놀고 있음" value={idle.length} />
          <Count tone="primary" label="보통" value={normal.length} />
        </div>
      }
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <Group
          tone="danger"
          title={`바쁜 서버 ${busy.length}대`}
          rule="최근 1시간 평균 CPU 80% 이상"
          label="바쁜 서버"
          empty="지난 1시간 동안 바쁜 서버가 없어요."
        >
          {busy.map((vm) => (
            <ServerRow key={vm.vmId} vm={vm} onOpen={() => onOpen(vm)}
              main={<CpuMeter label="1시간 평균" value={vm.cpuAvg1h ?? vm.cpuPercent} tone="danger" />}
              side={vm.cpuPercent == null ? '지금 읽지 못함' : `지금 ${Math.round(vm.cpuPercent)}%`} />
          ))}
        </Group>
        <Group
          tone="neutral"
          title={`노는 서버 ${idle.length}대`}
          rule="최근 7일 중 하루 넘게 켜져 있었지만 평균 CPU 2% 미만. 끄거나 회수를 검토해 볼 수 있어요."
          label="노는 서버"
          empty={collecting
            ? `기록을 모으는 중이에요. 하루 넘게 쌓이면 보여 줘요. 지금 가장 긴 기록은 ${hoursLabel(longest)}이에요.`
            : '노는 서버가 없어요.'}
        >
          {idle.map((vm) => (
            <ServerRow key={vm.vmId} vm={vm} onOpen={() => onOpen(vm)}
              main={<CpuMeter label="7일 평균" value={vm.cpuAvg7d} tone="neutral" />}
              side={`${hoursLabel(vm.observedHours7d)} 켜져 있었음`} />
          ))}
        </Group>
      </div>

      <div className="mt-4 rounded-xl border border-neutral-200">
        <button
          type="button"
          onClick={() => setShowNormal((value) => !value)}
          aria-expanded={showNormal}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-neutral-50"
        >
          <span>
            <span className="font-medium text-foreground-primary">보통 {normal.length}대</span>
            <span className="type-caption ml-2 text-foreground-muted">바쁘지도 놀지도 않는 서버예요.</span>
          </span>
          <span className="text-xs font-medium text-primary-700">{showNormal ? '접기' : '펼치기'}</span>
        </button>
        {showNormal && (
          <ul className="divide-y divide-neutral-100 border-t border-neutral-100" aria-label="보통 서버">
            {normal.map((vm) => (
              <ServerRow key={vm.vmId} vm={vm} onOpen={() => onOpen(vm)} compact
                main={<CpuMeter label={vm.cpuAvg1h != null ? '1시간 평균' : '지금'} value={vm.cpuAvg1h ?? vm.cpuPercent} tone="primary" />}
                side={vm.cpuAvg7d != null ? `7일 평균 ${percentLabel(vm.cpuAvg7d)}` : '기록 모으는 중'} />
            ))}
          </ul>
        )}
      </div>
      {!vms.complete && (
        <p className="type-caption mt-3 text-warning-700">
          켜진 서버 {vms.running}대 중 {vms.running - vms.measured}대의 지금 사용률을 읽지 못했어요.
        </p>
      )}
    </Section>
  )
}

function Section({ title, caption, aside, children }: { title: string; caption?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground-primary">{title}</h2>
          {caption && <p className="type-caption mt-0.5 text-foreground-muted">{caption}</p>}
        </div>
        {aside}
      </div>
      {children}
    </Card>
  )
}

const TONES = {
  danger: { dot: 'bg-danger-500', pill: 'border-danger-200 bg-danger-50 text-danger-800', bar: 'bg-danger-500', head: 'text-danger-700' },
  neutral: { dot: 'bg-neutral-400', pill: 'border-neutral-200 bg-neutral-50 text-neutral-700', bar: 'bg-neutral-400', head: 'text-neutral-700' },
  primary: { dot: 'bg-primary-500', pill: 'border-primary-200 bg-primary-50 text-primary-800', bar: 'bg-primary-500', head: 'text-primary-700' },
} as const
type Tone = keyof typeof TONES

function Count({ tone, label, value }: { tone: Tone; label: string; value: number }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium', TONES[tone].pill)}>
      <span className={cn('size-1.5 rounded-full', TONES[tone].dot)} aria-hidden="true" />
      {label} {value}
    </span>
  )
}

function Group({ tone, title, rule, label, empty, children }: {
  tone: Tone
  title: string
  rule: string
  label: string
  empty: string
  children: ReactNode[]
}) {
  return (
    <div className="rounded-xl border border-neutral-200">
      <div className="border-b border-neutral-100 px-4 py-3">
        <div className={cn('flex items-center gap-2 text-sm font-semibold', TONES[tone].head)}>
          <span className={cn('size-2 rounded-full', TONES[tone].dot)} aria-hidden="true" />
          {title}
        </div>
        <p className="type-caption mt-0.5 text-foreground-muted">{rule}</p>
      </div>
      {children.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-foreground-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-neutral-100" aria-label={label}>{children}</ul>
      )}
    </div>
  )
}

function ServerRow({ vm, main, side, onOpen, compact = false }: {
  vm: AdminLiveVm
  main: ReactNode
  side: string
  onOpen: () => void
  compact?: boolean
}) {
  const memoryWarn = vm.memoryPercent != null && vm.memoryPercent >= MEMORY_WARN_PERCENT
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${vm.name} 자세히 보기`}
        className={cn(
          'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-primary-600 sm:grid-cols-[minmax(0,1fr)_10rem_8rem]',
          compact ? 'py-2' : 'py-3',
        )}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-foreground-primary">{vm.name}</span>
            {memoryWarn && (
              <span className="shrink-0 rounded border border-warning-200 bg-warning-50 px-1.5 text-xs font-medium text-warning-800">
                메모리 {Math.round(vm.memoryPercent!)}%
              </span>
            )}
          </div>
          <div className="type-caption truncate text-foreground-muted">
            {vm.ownerName ?? '소유자 없음'}, {vm.workspaceName}
            {!compact && <>, CPU {vm.vcpu}개 {formatMemoryGb(vm.memoryMb)}, 켜진 지 {uptimeLabel(vm.uptimeSeconds)}</>}
          </div>
        </div>
        <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">{main}</div>
        <span className="type-caption col-start-2 row-start-1 text-right text-foreground-secondary sm:col-start-auto sm:row-start-auto">
          {side}
        </span>
      </button>
    </li>
  )
}

function CpuMeter({ label, value, tone }: { label: string; value: number | null | undefined; tone: Tone }) {
  if (value == null) return <span className="type-caption text-foreground-muted">기록 없음</span>
  const shown = Math.min(100, Math.max(0, value))
  return (
    <div>
      <div className="type-caption flex justify-between text-foreground-secondary">
        <span>{label}</span>
        <span className="font-medium tabular-nums text-foreground-primary">{percentLabel(value)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-neutral-100">
        <div className={cn('h-full rounded-full', TONES[tone].bar)} style={{ width: `${Math.max(shown, 1.5)}%` }} />
      </div>
    </div>
  )
}

function percentLabel(value: number): string {
  return value < 10 ? `${value.toFixed(1)}%` : `${Math.round(value)}%`
}
