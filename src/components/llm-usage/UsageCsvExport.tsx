import { useState } from 'react'
import { downloadAdminLlmUsageCsv } from '../../api/queries'
import { saveBlob } from '../../lib/download'
import { exportPeriodError } from '../../lib/usage-export'
import { Button, Card, CardContent, CardHeader, CardTitle, Input, MessageBar } from '../ui'

/**
 * Downloads the daily rows behind this screen. The period starts as the window the
 * screen shows and the organisation and workspace are the screen's own filters, so
 * an unchanged export adds up to the demand figures above it.
 */
export function UsageCsvExport({
  defaultFrom,
  today,
  orgId,
  workspaceId,
}: {
  defaultFrom: string
  today: string
  orgId?: string
  workspaceId?: string
}) {
  const [from, setFrom] = useState(defaultFrom)
  const [to, setTo] = useState(today)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const periodError = exportPeriodError(from, to, today)

  const download = async () => {
    setPending(true)
    setFailure(null)
    try {
      const blob = await downloadAdminLlmUsageCsv({ from, to, orgId, workspaceId })
      saveBlob(blob, `llm-usage-${from}-${to}.csv`)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'LLM 사용량 CSV를 내려받지 못했어요.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>CSV 내보내기</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-foreground-muted">
          일자와 기관, 모델별 요청과 토큰, 금액을 내려받아요. 기관과 워크스페이스는 위에서 고른 범위를 따라요.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm">
            <span className="mb-1 block text-foreground-muted">시작일</span>
            <Input type="date" aria-label="내보내기 시작일" value={from} max={today} onChange={(event) => setFrom(event.target.value)} className="w-44" />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-foreground-muted">종료일</span>
            <Input type="date" aria-label="내보내기 종료일" value={to} max={today} onChange={(event) => setTo(event.target.value)} className="w-44" />
          </label>
          <Button variant="secondary" disabled={pending || periodError != null} onClick={() => { void download() }}>
            {pending ? '내려받는 중' : 'CSV 내려받기'}
          </Button>
        </div>
        {periodError && <MessageBar variant="warning">{periodError}</MessageBar>}
        {failure && <MessageBar variant="danger">{failure}</MessageBar>}
      </CardContent>
    </Card>
  )
}
