import { useQuery } from '@tanstack/react-query'
import { fetchAdminLiveVmMetrics } from '../../api/queries'
import { formatByteRate, formatBytes, formatPercent } from '../../lib/format'
import { isHypervisorUnreadable } from '../metrics/metrics-state'
import { pickSeries } from '../metrics/metric-series'
import { formatKstClock, toEpochSeconds } from '../metrics/timeframe'
import { TimeSeriesChart } from '../metrics/TimeSeriesChart'
import { Alert, Spinner } from '../ui'

/** 하이퍼바이저의 1시간 자료는 1분 간격이라 30초마다 다시 읽는다. */
const VM_CHART_REFRESH_MS = 30_000

/**
 * 실시간 현황 상세 패널의 VM 최근 1시간 그래프. uPlot을 끌어오므로 패널을 열 때 지연 로드한다.
 */
export default function LiveVmCharts({ vmId, orgId }: { vmId: string; orgId?: string }) {
  const metrics = useQuery({
    queryKey: ['admin', 'live-usage', 'vm-metrics', vmId, orgId ?? null],
    queryFn: () => fetchAdminLiveVmMetrics(vmId, orgId),
    refetchInterval: VM_CHART_REFRESH_MS,
    retry: false,
  })
  if (metrics.isPending) {
    return <div className="flex justify-center py-8"><Spinner label="최근 1시간 사용량 불러오는 중" /></div>
  }
  if (metrics.isError && !metrics.data) {
    return (
      <Alert variant={isHypervisorUnreadable(metrics.error) ? 'warning' : 'danger'}>
        {isHypervisorUnreadable(metrics.error)
          ? '하이퍼바이저에서 사용량을 읽지 못했어요. 30초 뒤 다시 읽어요.'
          : metrics.error.message}
      </Alert>
    )
  }
  const data = metrics.data!
  if (!data.available) return <Alert variant="info">아직 준비되지 않은 서버예요.</Alert>
  if (data.points.length === 0) return <p className="text-sm text-foreground-muted">아직 쌓인 사용량이 없어요.</p>
  const times = data.points.map((point) => toEpochSeconds(point.time))
  return (
    <div className="space-y-4">
      <TimeSeriesChart
        title="CPU"
        times={times}
        series={[{ label: 'CPU 사용률', data: pickSeries(data.points, 'cpu', 100) }]}
        format={formatPercent}
        formatTime={formatKstClock}
        yMax={100}
        height={150}
      />
      <TimeSeriesChart
        title="메모리"
        times={times}
        series={[
          { label: '사용', data: pickSeries(data.points, 'memBytes') },
          { label: '최대', data: pickSeries(data.points, 'maxmemBytes'), reference: true },
        ]}
        format={formatBytes}
        formatTime={formatKstClock}
        splitBase="binary"
        height={150}
      />
      <TimeSeriesChart
        title="네트워크"
        times={times}
        series={[
          { label: '수신', data: pickSeries(data.points, 'netinBps') },
          { label: '송신', data: pickSeries(data.points, 'netoutBps') },
        ]}
        format={formatByteRate}
        formatTime={formatKstClock}
        splitBase="binary"
        height={150}
      />
      <TimeSeriesChart
        title="디스크 I/O"
        times={times}
        series={[
          { label: '읽기', data: pickSeries(data.points, 'diskReadBps') },
          { label: '쓰기', data: pickSeries(data.points, 'diskWriteBps') },
        ]}
        format={formatByteRate}
        formatTime={formatKstClock}
        splitBase="binary"
        height={150}
      />
    </div>
  )
}
