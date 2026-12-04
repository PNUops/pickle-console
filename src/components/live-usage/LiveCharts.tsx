import { useId, useState } from 'react'
import { cn } from '../../lib/cn'

/** 작은 추세선. 색은 className의 text 색을 따른다. */
export function Sparkline({
  values,
  className,
  height = 36,
  fill = true,
  max: fixedMax,
}: {
  values: number[]
  className?: string
  height?: number
  fill?: boolean
  max?: number
}) {
  const gradient = useId()
  if (values.length < 2) return <div style={{ height }} aria-hidden="true" />
  const max = Math.max(1, fixedMax ?? 0, ...values)
  const step = 100 / (values.length - 1)
  const points = values.map((value, index) => `${(index * step).toFixed(2)},${(30 - (value / max) * 28).toFixed(2)}`)
  const line = 'M' + points.join(' L')
  return (
    <svg
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      className={cn('block w-full overflow-visible', className)}
      style={{ height }}
      aria-hidden="true"
    >
      {fill && (
        <>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${line} L100,30 L0,30 Z`} fill={`url(#${gradient})`} />
        </>
      )}
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke"
        strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

/** 반원 게이지. value/max 비율만큼 채운다. */
export function Gauge({
  value,
  max,
  className,
  children,
}: {
  value: number
  max: number
  className?: string
  children?: React.ReactNode
}) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <div className="relative mx-auto w-full max-w-44">
      <svg viewBox="0 0 120 66" className="block w-full" aria-hidden="true">
        <path d="M10,60 A50,50 0 0 1 110,60" fill="none" strokeWidth="11" strokeLinecap="round"
          className="stroke-neutral-100" />
        <path d="M10,60 A50,50 0 0 1 110,60" fill="none" strokeWidth="11" strokeLinecap="round"
          pathLength={100} strokeDasharray={`${(ratio * 100).toFixed(1)} 100`}
          className={cn('transition-[stroke-dasharray] duration-700', className)} stroke="currentColor" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">{children}</div>
    </div>
  )
}

/** 원형 비율 고리. */
export function Ring({
  value,
  max,
  className,
  size = 88,
  children,
}: {
  value: number
  max: number
  className?: string
  size?: number
  children?: React.ReactNode
}) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 40 40" className="block size-full -rotate-90" aria-hidden="true">
        <circle cx="20" cy="20" r="16" fill="none" strokeWidth="5" className="stroke-neutral-100" />
        <circle cx="20" cy="20" r="16" fill="none" strokeWidth="5" strokeLinecap="round" stroke="currentColor"
          pathLength={100} strokeDasharray={`${(ratio * 100).toFixed(1)} 100`}
          className={cn('transition-[stroke-dasharray] duration-700', className)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

export interface FlowPoint {
  label: string
  requests: number
  problems: number
}

/** 최근 1시간 분 단위 흐름. 정상 요청은 면, 거절과 실패는 빨간 막대. 마우스를 올리면 그 분의 값을 보여 준다. */
export function RequestFlowChart({ points }: { points: FlowPoint[] }) {
  const gradient = useId()
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(4, ...points.map((point) => point.requests))
  const niceMax = Math.ceil(max / 5) * 5
  const n = points.length
  const x = (index: number) => (index + 0.5) * (100 / n)
  const y = (value: number) => 100 - (value / niceMax) * 100
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(2)},${y(point.requests).toFixed(2)}`).join(' ')
  const area = `${line} L${x(n - 1).toFixed(2)},100 L${x(0).toFixed(2)},100 Z`
  const shown = hover ?? n - 1
  const point = points[shown]
  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="type-caption flex h-48 flex-col justify-between py-0.5 text-right tabular-nums text-foreground-muted" aria-hidden="true">
          <span>{niceMax}</span>
          <span>{Math.round(niceMax / 2)}</span>
          <span>0</span>
        </div>
        <div className="relative h-48 flex-1">
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            <div className="border-t border-dashed border-neutral-200" />
            <div className="border-t border-dashed border-neutral-200" />
            <div className="border-t border-neutral-200" />
          </div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible text-primary-500" aria-hidden="true">
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <g>
              <path d={area} fill={`url(#${gradient})`} />
              <path d={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </g>
            {points.map((p, index) => p.problems > 0 && (
              <rect key={index} x={x(index) - 0.6} width={1.2} y={y(p.problems)} height={100 - y(p.problems)}
                className="fill-danger-500" />
            ))}
            <line x1={x(shown)} x2={x(shown)} y1={0} y2={100} vectorEffect="non-scaling-stroke"
              className={hover == null ? 'stroke-transparent' : 'stroke-neutral-400'} strokeDasharray="3 3" />
          </svg>
          <span
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary-600 shadow"
            style={{ left: `${x(shown)}%`, top: `${y(point?.requests ?? 0)}%` }}
            aria-hidden="true"
          >
            {hover == null && <span className="absolute inset-0 animate-ping rounded-full bg-primary-500" />}
          </span>
          <div className="absolute inset-0 flex" onMouseLeave={() => setHover(null)}>
            {points.map((_p, index) => (
              <div key={index} className="h-full flex-1" onMouseEnter={() => setHover(index)} />
            ))}
          </div>
          {point && hover != null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-y-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-lg"
              style={{ left: `clamp(0px, calc(${x(shown)}% - 60px), calc(100% - 128px))` }}
            >
              <div className="font-medium text-foreground-primary">{point.label}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-foreground-secondary">
                <span className="size-2 rounded-full bg-primary-500" />요청 {point.requests}회
              </div>
              {point.problems > 0 && (
                <div className="flex items-center gap-1.5 text-danger-600">
                  <span className="size-2 rounded-full bg-danger-500" />거절과 실패 {point.problems}회
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="type-caption mt-1.5 flex justify-between pl-8 text-foreground-muted" aria-hidden="true">
        <span>60분 전</span>
        <span>45분 전</span>
        <span>30분 전</span>
        <span>15분 전</span>
        <span>지금</span>
      </div>
    </div>
  )
}
