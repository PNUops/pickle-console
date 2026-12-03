import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import {
  fetchAdminCourseReport,
  type AdminCourseReport,
  type AdminCourseReportDay,
  type AdminCourseReportStudent,
} from '../api/queries'
import { useAuth } from '../auth/auth-context'
import { canQueryWork, SYS_READERS } from '../auth/institution-authority'
import { PeriodToggle } from '../components/course-report/PeriodToggle'
import {
  creditRatio,
  formatCount,
  formatMemoryGb,
  formatTokens,
  formatUsd,
  formatWon,
  KRW_PER_USD,
  lastUsedLabel,
  parseReportDays,
  periodLabel,
  studentStatus,
} from '../components/course-report/course-report-format'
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
import { adminPaths } from '../lib/paths'
import { useAdminScope } from '../lib/use-admin-scope'
import { useListUrl } from '../lib/use-list-url'

/** 교과 워크스페이스 하나: 비전공자도 읽을 수 있게 숫자를 말로 풀어 보여 준다. */
export function AdminCourseReportDetailPage() {
  const { workspaceId = '' } = useParams()
  const { user } = useAuth()
  const scope = useAdminScope()
  const [searchParams, change] = useListUrl()
  const days = parseReportDays(searchParams.get('days'))
  const allowed = canQueryWork(user, ['llm.observe'], { orgId: scope.activeOrgId }, SYS_READERS)

  const report = useQuery({
    queryKey: ['admin', 'course-report', user?.id, scope.activeOrgId ?? null, workspaceId, days],
    queryFn: () => fetchAdminCourseReport(workspaceId, { orgId: scope.activeOrgId, days }),
    enabled: scope.ready && allowed && workspaceId !== '',
    staleTime: 60_000,
  })

  return (
    <div className="space-y-5">
      <Link
        to={adminPaths.courseReports(scope.activeOrgId, days)}
        className="type-caption inline-block text-foreground-secondary hover:underline"
      >
        ← 수업 리포트 목록
      </Link>
      {!allowed && <Alert variant="danger">수업 리포트를 볼 권한이 없어요. LLM 사용량 조회 권한이 필요해요.</Alert>}
      {allowed && report.isPending && (
        <div className="flex justify-center py-12"><Spinner label="수업 리포트 불러오는 중" /></div>
      )}
      {report.isError && <Alert variant="danger">{report.error.message}</Alert>}
      {report.isSuccess && (
        <Report data={report.data} onDays={(next) => change({ days: next === 7 ? undefined : next })} />
      )}
    </div>
  )
}

function Report({ data, onDays }: { data: AdminCourseReport; onDays: (days: 7 | 30 | 90) => void }) {
  const { totals } = data
  const people = data.students.filter((student) => student.userId != null)
  const attention = data.students
    .map((student) => ({ student, status: studentStatus(student) }))
    .filter((row) => row.status.attention != null)
  const topRequests = Math.max(1, ...data.students.map((student) => student.requests))
  return (
    <>
      <PageHeader
        eyebrow="수업 리포트"
        title={data.name}
        description={data.ownerNames.length > 0 ? `담당 ${data.ownerNames.join(', ')}` : '담당자 미지정'}
        actions={<PeriodToggle days={data.days as 7 | 30 | 90} onChange={onDays} />}
      />

      <Card>
        <CardContent className="p-5">
          <p className="text-base leading-relaxed text-foreground-primary">
            <strong>{periodLabel(data.days)}</strong> 동안 학생 <strong>{formatCount(totals.students)}명</strong> 중{' '}
            <strong>{formatCount(totals.activeStudents)}명</strong>이 AI를 사용했어요. AI 요청은 모두{' '}
            <strong>{formatCount(totals.requests)}회</strong>
            {data.financeVisible && <>, 비용은 <strong>{formatWon(totals.costUsd)}</strong></>}이에요.
            {attention.length > 0 && <> 확인이 필요한 학생이 <strong>{attention.length}명</strong> 있어요.</>}
          </p>
          <p className="type-caption mt-1 text-foreground-muted">{data.from} ~ {data.to} (한국 시간 기준)</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="AI를 쓴 학생" value={`${formatCount(totals.activeStudents)} / ${formatCount(totals.students)}명`} hint="키나 서버를 받은 학생 기준" />
        <StatTile label="AI 요청" value={`${formatCount(totals.requests)}회`} hint={`읽고 쓴 글자량 ${formatTokens(totals.inputTokens + totals.outputTokens)} 토큰`} />
        <StatTile
          label="비용"
          value={data.financeVisible ? formatWon(totals.costUsd) : '권한 없음'}
          hint={data.financeVisible ? `실제 보고 금액 ${formatUsd(totals.costUsd)}` : '금액 조회 권한이 필요해요'}
        />
        <StatTile
          label="서버"
          value={totals.vmCount === 0 ? '없음' : `${totals.vmCount}대`}
          hint={totals.vmCount === 0 ? undefined : `켜짐 ${totals.runningVmCount}대, CPU ${totals.vcpu}개, 메모리 ${formatMemoryGb(totals.memoryMb)}`}
        />
      </div>

      {data.financeVisible && totals.creditLimit != null && totals.creditLimit > 0 && (
        <BudgetCard limit={totals.creditLimit} usage={totals.creditUsage ?? 0} />
      )}

      <DailyCard daily={data.daily} />

      {attention.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>확인이 필요한 학생</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {attention.map(({ student, status }) => (
                <li key={student.userId ?? 'unowned'} className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge variant={status.variant}>{status.label}</Badge>
                  <span className="font-medium text-foreground-primary">{student.name ?? '소유자 없음'}</span>
                  <span className="text-foreground-secondary">{status.attention}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>학생별 사용량</CardTitle>
          <p className="type-caption mt-1 text-foreground-muted">AI 요청이 많은 순서예요. 학생 {formatCount(people.length)}명</p>
        </CardHeader>
        {data.students.length === 0 ? (
          <CardContent><p className="text-sm text-foreground-muted">아직 키나 서버를 받은 학생이 없어요.</p></CardContent>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TR>
                  <TH>순위</TH>
                  <TH>이름</TH>
                  <TH>AI 요청</TH>
                  {data.financeVisible && <TH>비용</TH>}
                  {data.financeVisible && <TH>유료 모델 예산</TH>}
                  <TH>마지막 사용</TH>
                  <TH>서버</TH>
                  <TH>상태</TH>
                </TR>
              </THead>
              <TBody>
                {data.students.map((student, index) => (
                  <StudentRow
                    key={student.userId ?? 'unowned'}
                    rank={student.userId == null ? null : index + 1}
                    student={student}
                    topRequests={topRequests}
                    today={data.to}
                    financeVisible={data.financeVisible}
                  />
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </Card>

      <Card>
        <CardContent className="p-5">
          <h2 className="text-sm font-semibold text-foreground-primary">용어 풀이</h2>
          <ul className="type-caption mt-2 list-disc space-y-1 pl-5 text-foreground-secondary">
            <li>AI 요청 1회는 학생이 AI에게 질문 하나를 보내고 답 하나를 받은 것이에요.</li>
            <li>토큰은 AI가 읽고 쓴 글자량을 세는 단위예요. 한글 한 글자가 대략 1~2토큰이에요.</li>
            <li>비용은 1달러를 {formatCount(KRW_PER_USD)}원으로 어림해 원화로 바꾼 값이에요. 학교 자체 모델은 비용이 들지 않아요.</li>
            <li>유료 모델 예산은 학생마다 정해 둔 외부 유료 AI 사용 한도예요.</li>
          </ul>
        </CardContent>
      </Card>
    </>
  )
}

function BudgetCard({ limit, usage }: { limit: number; usage: number }) {
  const ratio = Math.min(1, usage / limit)
  const percent = Math.round(ratio * 100)
  return (
    <Card>
      <CardHeader>
        <CardTitle>유료 모델 예산</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-foreground-primary">
          전체 예산 <strong>{formatWon(limit)}</strong> 중 <strong>{formatWon(usage)}</strong>을 썼어요 ({percent}%).
        </p>
        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-neutral-100"
          role="progressbar"
          aria-label="유료 모델 예산 사용률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div
            className={'h-full rounded-full ' + (ratio >= 0.8 ? 'bg-warning-600' : 'bg-primary-600')}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="type-caption mt-1 text-foreground-muted">실제 보고 금액 {formatUsd(usage)} / {formatUsd(limit)}</p>
      </CardContent>
    </Card>
  )
}

function DailyCard({ daily }: { daily: AdminCourseReportDay[] }) {
  const max = Math.max(1, ...daily.map((day) => day.requests))
  const compact = daily.length > 31
  return (
    <Card>
      <CardHeader>
        <CardTitle>날짜별 AI 요청</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex h-36 items-end gap-0.5" aria-hidden="true">
          {daily.map((day) => (
            <div
              key={day.day}
              title={`${day.day} ${formatCount(day.requests)}회`}
              className="flex-1 rounded-t bg-primary-500"
              style={{ height: `${Math.max(day.requests > 0 ? 2 : 0, Math.round((day.requests / max) * 100))}%` }}
            />
          ))}
        </div>
        <div className="type-caption mt-1 flex justify-between text-foreground-muted" aria-hidden="true">
          <span>{daily[0]?.day.slice(5)}</span>
          {!compact && daily.length > 2 && <span>{daily[Math.floor(daily.length / 2)]?.day.slice(5)}</span>}
          <span>{daily[daily.length - 1]?.day.slice(5)}</span>
        </div>
        <table className="sr-only">
          <caption>날짜별 AI 요청 수</caption>
          <thead><tr><th>날짜</th><th>요청</th></tr></thead>
          <tbody>
            {daily.map((day) => <tr key={day.day}><td>{day.day}</td><td>{day.requests}</td></tr>)}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

function StudentRow({ rank, student, topRequests, today, financeVisible }: {
  rank: number | null
  student: AdminCourseReportStudent
  topRequests: number
  today: string
  financeVisible: boolean
}) {
  const status = studentStatus(student)
  const ratio = creditRatio(student)
  return (
    <TR>
      <TD className="text-foreground-muted">{rank ?? '-'}</TD>
      <TD className="whitespace-nowrap font-medium text-foreground-primary">{student.name ?? '소유자 없음'}</TD>
      <TD>
        <div className="flex min-w-36 items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100" aria-hidden="true">
            <div className="h-full rounded-full bg-primary-600" style={{ width: `${Math.round((student.requests / topRequests) * 100)}%` }} />
          </div>
          <span className="w-16 text-right tabular-nums">{formatCount(student.requests)}회</span>
        </div>
      </TD>
      {financeVisible && <TD className="whitespace-nowrap">{formatWon(student.costUsd)}</TD>}
      {financeVisible && (
        <TD className="whitespace-nowrap">
          {ratio == null ? (
            <span className="text-foreground-muted">없음</span>
          ) : (
            <span className={ratio >= 0.8 ? 'font-semibold text-warning-800' : undefined}>
              {Math.round(ratio * 100)}% 사용
            </span>
          )}
        </TD>
      )}
      <TD className="whitespace-nowrap">{lastUsedLabel(student.lastUsedDay, today)}</TD>
      <TD className="whitespace-nowrap">
        {student.vmCount === 0 ? <span className="text-foreground-muted">없음</span> : `${student.vmCount}대 (켜짐 ${student.runningVmCount})`}
      </TD>
      <TD className="whitespace-nowrap"><Badge variant={status.variant}>{status.label}</Badge></TD>
    </TR>
  )
}
