import { useState } from 'react'
import type { AdminLiveUsage, AdminLiveVm } from '../../api/queries'
import { cn } from '../../lib/cn'
import { Card } from '../ui'
import { hoursLabel } from './live-format'

/** 메모리는 캐시 때문에 늘 높게 보여서, 이 값 이상일 때만 경고로 보여 준다. */
const MEMORY_WARN_PERCENT = 90
/** 노는 서버 판단에 필요한 최소 기록 시간. API와 같은 값이다. */
const IDLE_MIN_HOURS = 24
/** 묶음마다 처음에 보여 주는 줄 수. */
const PREVIEW_ROWS = 3

type Vms = AdminLiveUsage['vms']

const TONES = {
  danger: { dot: 'bg-danger-500', pill: 'border-danger-200 bg-danger-50 text-danger-800', text: 'text-danger-700' },
  neutral: { dot: 'bg-neutral-400', pill: 'border-neutral-200 bg-neutral-50 text-neutral-700', text: 'text-neutral-700' },
  primary: { dot: 'bg-primary-500', pill: 'border-primary-200 bg-primary-50 text-primary-800', text: 'text-primary-700' },
} as const
type Tone = keyof typeof TONES

/**
 * 켜진 서버를 판단 기준으로 나눠 짧게 보여 준다. 바쁜 서버(최근 1시간 평균 CPU 80% 이상)와
 * 노는 서버(최근 7일 중 하루 넘게 켜져 있었고 평균 CPU 2% 미만)는 3대까지 한 줄씩, 나머지는 수만 보여 준다.
 */
export function ServerHealth({ vms, onOpen }: { vms: Vms; onOpen: (vm: AdminLiveVm) => void }) {
  const [showNormal, setShowNormal] = useState(false)
  const busy = vms.top.filter((vm) => vm.busy)
  const idle = vms.top.filter((vm) => vm.idle).sort((a, b) => b.observedHours7d - a.observedHours7d)
  const normal = vms.top.filter((vm) => !vm.busy && !vm.idle)
  const longest = Math.max(0, ...vms.top.map((vm) => vm.observedHours7d))
  const total = Math.max(1, vms.top.length)

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold text-foreground-primary">서버 상태</h2>
          <span className="type-caption text-foreground-muted">저장한 CPU 기록으로 판단해요</span>
        </div>
        {vms.running > 0 && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            <Count tone="danger" label="바쁨" value={busy.length} />
            <Count tone="neutral" label="놀고 있음" value={idle.length} />
            <button
              type="button"
              onClick={() => setShowNormal((value) => !value)}
              aria-expanded={showNormal}
              className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium hover:brightness-95', TONES.primary.pill)}
            >
              <span className={cn('size-1.5 rounded-full', TONES.primary.dot)} aria-hidden="true" />
              보통 {normal.length} {showNormal ? '접기' : '보기'}
            </button>
          </div>
        )}
      </div>

      {vms.running === 0 ? (
        <p className="mt-3 text-sm text-foreground-muted">켜져 있는 서버가 없어요.</p>
      ) : (
        <>
          <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-neutral-100" aria-hidden="true">
            <div className="bg-danger-500" style={{ width: `${(busy.length / total) * 100}%` }} />
            <div className="bg-neutral-400" style={{ width: `${(idle.length / total) * 100}%` }} />
            <div className="bg-primary-500" style={{ width: `${(normal.length / total) * 100}%` }} />
          </div>

          <div className="mt-3 grid gap-x-6 gap-y-3 md:grid-cols-2">
            <Group
              tone="danger"
              title="바쁜 서버"
              rule="1시간 평균 CPU 80% 이상"
              servers={busy}
              empty="지난 1시간 동안 바쁜 서버가 없어요."
              onOpen={onOpen}
              value={(vm) => `${percentLabel(vm.cpuAvg1h ?? vm.cpuPercent)}`}
              detail={(vm) => (vm.cpuPercent == null ? '지금 읽지 못함' : `지금 ${percentLabel(vm.cpuPercent)}`)}
            />
            <Group
              tone="neutral"
              title="노는 서버"
              rule="7일 중 하루 넘게 켜졌고 평균 CPU 2% 미만"
              servers={idle}
              empty={longest < IDLE_MIN_HOURS
                ? `기록을 모으는 중이에요. 하루 넘게 쌓이면 보여 줘요(지금 ${hoursLabel(longest)}).`
                : '노는 서버가 없어요.'}
              onOpen={onOpen}
              value={(vm) => percentLabel(vm.cpuAvg7d)}
              detail={(vm) => `${hoursLabel(vm.observedHours7d)} 켜짐`}
            />
          </div>

          {showNormal && (
            <div className="mt-3 border-t border-neutral-100 pt-3">
              <Group
                tone="primary"
                title="보통 서버"
                rule="바쁘지도 놀지도 않아요"
                servers={normal}
                empty="보통 서버가 없어요."
                onOpen={onOpen}
                all
                columns
                value={(vm) => percentLabel(vm.cpuAvg1h ?? vm.cpuPercent)}
                detail={(vm) => (vm.cpuAvg1h != null ? '1시간 평균' : '지금')}
              />
            </div>
          )}
          {!vms.complete && (
            <p className="type-caption mt-2 text-warning-700">
              켜진 서버 {vms.running}대 중 {vms.running - vms.measured}대는 하이퍼바이저에서 실행 중인지 확인하지 못했어요.
            </p>
          )}
        </>
      )}
    </Card>
  )
}

function Count({ tone, label, value }: { tone: Tone; label: string; value: number }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium', TONES[tone].pill)}>
      <span className={cn('size-1.5 rounded-full', TONES[tone].dot)} aria-hidden="true" />
      {label} {value}
    </span>
  )
}

function Group({ tone, title, rule, servers, empty, onOpen, value, detail, all = false, columns = false }: {
  tone: Tone
  title: string
  rule: string
  servers: AdminLiveVm[]
  empty: string
  onOpen: (vm: AdminLiveVm) => void
  value: (vm: AdminLiveVm) => string
  detail: (vm: AdminLiveVm) => string
  all?: boolean
  columns?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const shown = all || expanded ? servers : servers.slice(0, PREVIEW_ROWS)
  const hidden = servers.length - shown.length
  return (
    <div className="min-w-0">
      <div className="flex items-baseline gap-2">
        <span className={cn('flex items-center gap-1.5 text-sm font-semibold', TONES[tone].text)}>
          <span className={cn('size-2 rounded-full', TONES[tone].dot)} aria-hidden="true" />
          {title} {servers.length}대
        </span>
        <span className="type-caption truncate text-foreground-muted">{rule}</span>
      </div>
      {servers.length === 0 ? (
        <p className="type-caption mt-1.5 text-foreground-muted">{empty}</p>
      ) : (
        <ul className={cn('mt-1', columns && 'grid gap-x-6 md:grid-cols-2')} aria-label={title}>
          {shown.map((vm) => (
            <li key={vm.vmId}>
              <button
                type="button"
                onClick={() => onOpen(vm)}
                aria-label={`${vm.name} 자세히 보기`}
                className="flex w-full items-center gap-3 rounded-md px-1.5 py-1 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-primary-600"
              >
                <span className="min-w-0 flex-1 truncate text-sm">
                  <span className="font-medium text-foreground-primary">{vm.name}</span>
                  <span className="type-caption ml-2 text-foreground-muted">{vm.ownerName ?? '소유자 없음'}, {vm.workspaceName}</span>
                </span>
                {vm.memoryPercent != null && vm.memoryPercent >= MEMORY_WARN_PERCENT && (
                  <span className="shrink-0 rounded border border-warning-200 bg-warning-50 px-1.5 text-xs font-medium text-warning-800">
                    메모리 {Math.round(vm.memoryPercent)}%
                  </span>
                )}
                <span className="type-caption shrink-0 text-foreground-muted">{detail(vm)}</span>
                <span className={cn('w-12 shrink-0 text-right text-sm font-semibold tabular-nums', TONES[tone].text)}>{value(vm)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <button type="button" onClick={() => setExpanded(true)} className="type-caption mt-1 px-1.5 font-medium text-primary-700 hover:underline">
          {hidden}대 더 보기
        </button>
      )}
      {expanded && servers.length > PREVIEW_ROWS && (
        <button type="button" onClick={() => setExpanded(false)} className="type-caption mt-1 px-1.5 font-medium text-primary-700 hover:underline">
          접기
        </button>
      )}
    </div>
  )
}

function percentLabel(value: number | null | undefined): string {
  if (value == null) return '?'
  return value < 10 ? `${value.toFixed(1)}%` : `${Math.round(value)}%`
}
