import { useState } from 'react'
import { Link } from 'react-router'
import { isCourseGuidanceUnavailable, type CourseGuidanceReservation } from '../../api/course-guidance'
import { consolePaths } from '../../lib/paths'
import { requestRecipientStatusLabel } from '../../lib/request-recipient-status'
import { LLM_KEY_STATUS_LABELS, REQUEST_STATUS_LABELS, VM_STATUS_LABELS } from '../../lib/status'
import { useCourseGuidance, useCourseGuidanceReader } from '../../lib/use-course-guidance'
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, Pagination, Spinner, WorkspaceKindBadge, WorkspaceRoleBadge } from '../ui'

/** A persistent current-account read, not a welcome or delivery receipt. */
export function CourseGuidance({ summary = false }: { summary?: boolean }) {
  const reader = useCourseGuidanceReader()
  if (reader === null) return null
  return <GuidanceContent key={reader} reader={reader} summary={summary} />
}

function GuidanceContent({ reader, summary }: { reader: string; summary: boolean }) {
  const [page, setPage] = useState(0)
  const guidance = useCourseGuidance(reader, page)
  const data = guidance.data
  const unavailable = isCourseGuidanceUnavailable(guidance.error)
  const courses = summary ? data?.courses.slice(0, 3) : data?.courses
  const reservations = summary ? data?.reservations.content.slice(0, 3) : data?.reservations.content
  if (summary && (unavailable || data?.courses.length === 0 && data.reservations.totalElements === 0)) return null
  return <Card role="region" className="min-w-0" aria-label="수업 공간과 받은 리소스">
    <CardHeader className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <CardTitle>{summary ? '수업 공간과 받은 리소스' : '현재 수업 공간과 예약 결과'}</CardTitle>
        <p className="text-sm text-foreground-secondary">현재 참여 중인 내 수업 공간과 나에게 지정된 예약 결과예요. 선택한 워크스페이스와 관계없이 보여요.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {summary && <Link to={consolePaths.courseGuidance} className="text-sm font-medium text-primary-700 hover:underline">전체 보기</Link>}
        <Button size="sm" variant="secondary" loading={guidance.isFetching} onClick={guidance.refresh}>새로고침</Button>
      </div>
    </CardHeader>
    <CardContent className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
      {guidance.isPending && <div role="status" className="flex items-center gap-2 text-sm"><Spinner label="수업 공간과 예약 결과 불러오는 중" />수업 공간과 예약 결과를 확인하고 있어요.</div>}
      {guidance.isError && (unavailable
        ? <Alert variant="info">
          <p>{guidance.error.message}</p>
          <p className="mt-2"><Link to={consolePaths.workspaces} className="font-medium underline">내 워크스페이스에서 확인</Link>하거나 나중에 새로고침해 주세요.</p>
        </Alert>
        : <Alert variant="danger">{guidance.error.message} 새로고침으로 다시 확인해 주세요.</Alert>)}
      {data && <>
        <p className="text-sm text-foreground-secondary">수업 공간 {data.courses.length}개 · 예약 결과 {data.reservations.totalElements}건</p>
        {data.courses.length === 0 && data.reservations.totalElements === 0
          ? <p className="text-sm text-foreground-secondary">현재 참여 중인 수업 공간과 지급 예약이 없어요.</p>
          : <>
            <section aria-label="참여 중인 수업 공간" className="space-y-2">
              <h3 className="font-medium">참여 중인 수업 공간</h3>
              <ul className="space-y-2">{courses?.map((course) => <li key={course.id} className="flex min-w-0 flex-wrap items-center gap-2">
                <Link to={consolePaths.workspaceDetail(course.id)} className="min-w-0 font-medium text-primary-700 hover:underline">{course.name}</Link>
                <WorkspaceKindBadge kind={course.kind} /><WorkspaceRoleBadge role={course.myRole} />
              </li>)}</ul>
              {data.reservations.totalElements === 0 && <p className="text-sm text-foreground-secondary">이 수업 공간들에 나에게 지정된 리소스 예약은 없어요.</p>}
            </section>
            {data.reservations.totalElements > 0 && <section aria-label="내 예약 결과" className="space-y-3">
              <h3 className="font-medium">내 예약 결과</h3>
              <ul className="space-y-3">{reservations?.map((reservation) => <ReservationRow key={reservation.id} reservation={reservation}
                workspaceName={data.courses.find((course) => course.id === reservation.workspaceId)?.name ?? ''} />)}</ul>
              {!summary && reservations?.length === 0 && <div className="space-y-2 text-sm">
                <p>이 페이지에 표시할 예약 결과가 없어요.</p>
                {page > 0 && <Button size="sm" variant="secondary" onClick={() => setPage(0)}>첫 페이지로</Button>}
              </div>}
              {!summary && <Pagination page={data.reservations.page} totalPages={data.reservations.totalPages} onPageChange={setPage} />}
            </section>}
          </>}
        {summary && (data.courses.length > 3 || data.reservations.totalElements > 3) && <p className="text-sm text-foreground-secondary">일부 항목을 보여주고 있어요. 전체 보기에서 나머지 결과를 확인할 수 있어요.</p>}
        <p className="text-xs text-foreground-muted">생성 중인 항목은 화면을 보고 있을 때 최대 1분간 자동 갱신해요. 이후에는 새로고침해 주세요. 이 목록은 현재 결과이며 가입이나 지급 완료 알림이 아니에요.</p>
      </>}
    </CardContent>
  </Card>
}

function ReservationRow({ reservation: row, workspaceName }: { reservation: CourseGuidanceReservation; workspaceName: string }) {
  const target = row.resource
  const href = row.resourceAccessible && target && row.nextAction
    ? row.type === 'VM' ? consolePaths.vmDetail(target.id) : consolePaths.llmKeyDetail(target.id)
    : null
  const status = row.recipientStatus === 'CREATED' ? '리소스 등록됨' : requestRecipientStatusLabel(row.requestStatus, row.recipientStatus)
  return <li className="min-w-0 space-y-2 rounded-lg border border-stroke-subtle p-3">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="font-medium">{row.displayName}</p>
        <p className="text-sm text-foreground-secondary">{workspaceName} · {row.type === 'VM' ? '가상머신' : 'LLM API 키'}</p>
      </div>
      {href && <Link to={href} className="shrink-0 text-sm font-medium text-primary-700 hover:underline">{row.nextAction === 'ISSUE_KEY' ? '키 발급하러 가기' : '리소스 상세 보기'}</Link>}
    </div>
    <p className="text-sm">신청: {REQUEST_STATUS_LABELS[row.requestStatus]} · 대상자: {status}</p>
    {target && <div className="space-y-1 text-sm">
      <p>리소스: {target.name}</p>
      {target.vmStatus && <p>VM 상태: {VM_STATUS_LABELS[target.vmStatus]}</p>}
      {target.llmStatus && <p>키 상태: {LLM_KEY_STATUS_LABELS[target.llmStatus]}</p>}
      {target.paidProvisioningState !== null && <p>유료 모델 연결: {target.paidProvisioningState === 'CONNECTED' ? '연결됨' : '연결되지 않음'}</p>}
    </div>}
    {row.requestStatus === 'APPROVED' && row.recipientStatus === 'CREATED' && <p className="text-xs text-foreground-secondary">
      {row.type === 'VM' ? '리소스 등록과 VM 생성 완료는 달라요. 상세에서 실제 상태를 확인해 주세요.' : '리소스 등록과 키 발급은 달라요. 키 상태와 연결 정보를 상세에서 확인해 주세요.'}
    </p>}
    {!row.resourceAccessible && row.recipientStatus === 'CREATED' && <p className="text-xs text-foreground-muted">현재 열 수 있는 리소스 상세가 없어요.</p>}
  </li>
}
