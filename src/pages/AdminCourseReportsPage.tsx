import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { fetchAdminCourseReports, type AdminCourseReportSummary, type AdminLlmUsageDays } from '../api/queries'
import { useAuth } from '../auth/auth-context'
import { canQueryWork, SYS_READERS } from '../auth/institution-authority'
import { PeriodToggle } from '../components/course-report/PeriodToggle'
import {
  formatCount,
  formatWon,
  lastUsedLabel,
  parseReportDays,
  periodLabel,
} from '../components/course-report/course-report-format'
import { Alert, Card, EmptyState, PageHeader, Spinner } from '../components/ui'
import { adminPaths } from '../lib/paths'
import { useAdminScope } from '../lib/use-admin-scope'
import { useListUrl } from '../lib/use-list-url'

/** 교과 워크스페이스마다 한 장씩: 누가 얼마나 썼는지 한눈에 보는 목록. */
export function AdminCourseReportsPage() {
  const { user } = useAuth()
  const scope = useAdminScope()
  const [searchParams, change] = useListUrl()
  const days = parseReportDays(searchParams.get('days'))
  const allowed = canQueryWork(user, ['llm.observe'], { orgId: scope.activeOrgId }, SYS_READERS)

  const reports = useQuery({
    queryKey: ['admin', 'course-reports', user?.id, scope.activeOrgId ?? null, days],
    queryFn: () => fetchAdminCourseReports({ orgId: scope.activeOrgId, days }),
    enabled: scope.ready && allowed,
    staleTime: 60_000,
  })

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="리소스"
        title="수업 리포트"
        description="교과 워크스페이스별로 학생들이 AI와 서버를 얼마나 쓰고 있는지 한눈에 봐요."
        actions={<PeriodToggle days={days} onChange={(next) => change({ days: next === 7 ? undefined : next })} />}
      />

      {!allowed && <Alert variant="danger">수업 리포트를 볼 권한이 없어요. LLM 사용량 조회 권한이 필요해요.</Alert>}
      {allowed && reports.isPending && (
        <div className="flex justify-center py-12"><Spinner label="수업 리포트 불러오는 중" /></div>
      )}
      {reports.isError && <Alert variant="danger">{reports.error.message}</Alert>}
      {reports.isSuccess && reports.data.courses.length === 0 && (
        <EmptyState
          title="표시할 수업이 없어요"
          description="교과 워크스페이스에 LLM 키나 서버가 생기면 여기에 나타나요."
        />
      )}
      {reports.isSuccess && reports.data.courses.length > 0 && (
        <>
          <p className="type-caption text-foreground-muted">
            {periodLabel(reports.data.days)} ({reports.data.from} ~ {reports.data.to}) 기준, AI 요청이 많은 수업부터 보여 줘요.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {reports.data.courses.map((course) => (
              <li key={course.workspaceId}>
                <CourseCard
                  course={course}
                  today={reports.data.to}
                  financeVisible={reports.data.financeVisible}
                  to={adminPaths.courseReport(course.workspaceId, scope.activeOrgId, days)}
                  days={days}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function CourseCard({ course, today, financeVisible, to, days }: {
  course: AdminCourseReportSummary
  today: string
  financeVisible: boolean
  to: string
  days: AdminLlmUsageDays
}) {
  const share = course.students === 0 ? 0 : course.activeStudents / course.students
  return (
    <Card className="h-full">
      <Link
        to={to}
        className="block h-full rounded-card p-5 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-focus-ring"
      >
        <h2 className="text-lg font-semibold text-foreground-primary">{course.name}</h2>
        <p className="type-caption mt-0.5 text-foreground-muted">
          {course.ownerNames.length > 0 ? `담당 ${course.ownerNames.join(', ')}` : '담당자 미지정'}
        </p>

        <div className="mt-4">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-foreground-secondary">AI를 쓴 학생</span>
            <span className="font-semibold text-foreground-primary">
              {formatCount(course.students)}명 중 {formatCount(course.activeStudents)}명
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-100" aria-hidden="true">
            <div className="h-full rounded-full bg-primary-600" style={{ width: `${Math.round(share * 100)}%` }} />
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-foreground-muted">AI 요청 ({days}일)</dt>
            <dd className="font-semibold text-foreground-primary">{formatCount(course.requests)}회</dd>
          </div>
          <div>
            <dt className="text-foreground-muted">비용 ({days}일)</dt>
            <dd className="font-semibold text-foreground-primary">{financeVisible ? formatWon(course.costUsd) : '권한 없음'}</dd>
          </div>
          <div>
            <dt className="text-foreground-muted">서버</dt>
            <dd className="font-semibold text-foreground-primary">
              {course.vmCount === 0 ? '없음' : `${course.vmCount}대 (켜짐 ${course.runningVmCount}대)`}
            </dd>
          </div>
          <div>
            <dt className="text-foreground-muted">마지막 사용</dt>
            <dd className="font-semibold text-foreground-primary">{lastUsedLabel(course.lastUsedDay, today)}</dd>
          </div>
        </dl>
      </Link>
    </Card>
  )
}
