import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import {
  fetchNotices,
  fetchRequests,
  fetchResources,
  fetchLlmKeys,
  fetchVms,
} from '../api/queries'
import {
  RESOURCE_TYPES,
  resourceTypeEntry,
  resourceTypesInDisplayOrder,
} from '../components/resource/registry'
import { consolePaths } from '../lib/paths'
import { useScope } from '../lib/use-scope'
import { useAuth } from '../auth/auth-context'
import { useNotificationList, useNotificationReader, useNotificationUnread } from '../lib/notification-reader'
import {
  Badge,
  Card,
  LinkButton,
  RequestStatusBadge,
  Spinner,
  StatTile,
} from '../components/ui'
import { formatDateTime, formatDday, kstDateString } from '../lib/format'
import { CourseGuidance } from '../components/course-guidance/CourseGuidance'


/** 만료 임박으로 취급하는 잔여 일수 상한. */
const EXPIRY_SOON_DAYS = 14

/** 대시보드에 세우는 공지 수. */
const NOTICE_PREVIEW_SIZE = 3

/**
 * 사용자 대시보드 — 별도 집계 API 없이 목록 API를 클라이언트에서 합성한다
 * (최대 50건 기준, 현 규모에서 충분).
 *
 * 목록은 종류를 가리지 않는 리소스 인벤토리에서 읽는다. 만료 타일은 종류별
 * 목록의 수명 필드를 합성한다. 남은 기간은 아직 리소스 공통 항목이 아니기 때문이다.
 */
export function ConsoleDashboardPage() {
  const { user } = useAuth()
  const scope = useScope()

  const resources = useQuery({
    queryKey: ['resources', { page: 0, size: 50, workspaceId: scope }],
    queryFn: () => fetchResources({ size: 50, workspaceId: scope ?? undefined }),
  })
  const vms = useQuery({
    queryKey: ['vms', { page: 0, size: 50, workspaceId: scope }],
    queryFn: () => fetchVms({ size: 50, workspaceId: scope ?? undefined }),
  })
  const llmKeys = useQuery({
    queryKey: ['llm-keys', { page: 0, size: 50, workspaceId: scope }],
    queryFn: () => fetchLlmKeys({ size: 50, workspaceId: scope ?? undefined }),
  })
  const pendingRequests = useQuery({
    queryKey: ['requests', { status: 'SUBMITTED', page: 0, size: 3, workspaceId: scope }],
    queryFn: () =>
      fetchRequests({ status: 'SUBMITTED', page: 0, size: 3, workspaceId: scope ?? undefined }),
  })
  const notificationReader = useNotificationReader()
  const unread = useNotificationUnread(notificationReader)
  const recentNotifications = useNotificationList(notificationReader, { page: 0, size: 5 })
  // 게시판과 같은 첫 페이지지만 크기가 다르다 — 키를 나누지 않으면 목록으로
  // 넘어간 사람이 세 건짜리 캐시를 한 페이지로 받아 본다.
  const notices = useQuery({
    queryKey: ['notices', 'dashboard'],
    queryFn: () => fetchNotices({ page: 0, size: NOTICE_PREVIEW_SIZE }),
  })

  const activeVms = (vms.data?.content ?? []).filter(
    (vm) => vm.status !== 'DELETED' && vm.status !== 'DELETING',
  )
  // 파기된 것은 인벤토리에서도 뺀다 — 종류별 상태 어휘를 대시보드가 알 필요가
  // 없도록, 판단은 종류 레지스트리가 한다.
  const activeResources = (resources.data?.content ?? []).filter((resource) =>
    resourceTypeEntry(resource.type).isActive(resource),
  )
  // Counted over every registered type rather than a list kept here: while this
  // screen knew three of them, the headline counted a domain the breakdown
  // beneath it left out. A type with none is left unsaid.
  const typeCounts = resourceTypesInDisplayOrder()
    .map((type) => ({
      label: RESOURCE_TYPES[type].label,
      count: activeResources.filter((resource) => resource.type === type).length,
    }))
    .filter((entry) => entry.count > 0)

  // 만료 임박: VM의 종료일과 LLM API 키의 만료 시각을 같은 KST 달력일로 비교한다.
  const expiring = [
    ...activeVms
      .filter((vm) => vm.endDate)
      .map((vm) => ({
        name: vm.displayName || vm.name,
        type: '가상머신',
        to: consolePaths.vmDetail(vm.id),
        dday: formatDday(vm.endDate!),
      })),
    ...(llmKeys.data?.content ?? [])
      .filter((key) => key.status !== 'REVOKED' && key.expiresAt)
      .map((key) => ({
        name: key.name,
        type: 'LLM API 키',
        to: consolePaths.llmKeyDetail(key.id),
        dday: formatDday(kstDateString(new Date(key.expiresAt!))),
      })),
  ]
    .filter(({ dday }) => dday.daysLeft <= EXPIRY_SOON_DAYS)
    .sort((a, b) => a.dday.daysLeft - b.dday.daysLeft)[0]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">대시보드</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {user?.name}님, 환영해요.
          </p>
        </div>
        <div className="flex gap-2">
          <LinkButton to={consolePaths.newRequest(scope)}>리소스 신청</LinkButton>
          <LinkButton to={consolePaths.workspaces} variant="secondary">
            워크스페이스 만들기
          </LinkButton>
        </div>
      </div>

      <CourseGuidance summary />

      {/* 지표 타일 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="리소스"
          value={resources.isPending ? '—' : `${activeResources.length}개`}
          hint={
            resources.isPending || typeCounts.length === 0
              ? undefined
              : typeCounts.map((entry) => `${entry.label} ${entry.count}개`).join(' · ')
          }
          to={consolePaths.resources(scope)}
        />
        <StatTile
          label="대기 중 신청"
          value={pendingRequests.isPending ? '—' : `${pendingRequests.data?.totalElements ?? 0}건`}
          to={consolePaths.requests(scope)}
        />
        <StatTile
          label="읽지 않은 알림"
          value={unread.count == null ? '—' : `${unread.count}건`}
          to={consolePaths.notifications}
        />
        <StatTile
          label="만료 임박"
          value={expiring ? expiring.dday.label : '—'}
          hint={
            expiring
              ? `${expiring.type} · ${expiring.name}`
              : vms.isPending || llmKeys.isPending
                ? undefined
                : `${EXPIRY_SOON_DAYS}일 내 만료 없음`
          }
          tone={expiring && expiring.dday.daysLeft <= 7 ? 'danger' : 'normal'}
          to={expiring?.to}
        />
      </div>

      {/* 공지사항 — 있을 때만. 없는 것이 정상이라 빈 카드를 상시로 두지 않는다.
          리소스 목록보다 먼저 오는 것은 장애 공지가 먼저 눈에 들어와야 해서다. */}
      {notices.isSuccess && notices.data.content.length > 0 && (
        <Card>
          <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
            <h2 className="font-semibold text-neutral-900">공지사항</h2>
            <Link
              to={consolePaths.notices}
              className="text-sm font-medium text-primary-700 hover:text-primary-800"
            >
              모두 보기 →
            </Link>
          </div>
          <ul className="divide-y divide-neutral-100">
            {notices.data.content.map((notice) => (
              <li key={notice.id}>
                <Link
                  to={consolePaths.noticeDetail(notice.id)}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-neutral-50"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {notice.pinned && <Badge variant="warning">고정</Badge>}
                    <span className="truncate text-sm font-medium text-neutral-900">
                      {notice.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs whitespace-nowrap text-neutral-400">
                    {formatDateTime(notice.startsAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* 리소스 */}
      <Card>
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
          <h2 className="font-semibold text-neutral-900">리소스</h2>
          <Link
            to={consolePaths.resources(scope)}
            className="text-sm font-medium text-primary-700 hover:text-primary-800"
          >
            모두 보기 →
          </Link>
        </div>
        {resources.isPending && (
          <div className="flex justify-center py-10">
            <Spinner label="리소스 불러오는 중" />
          </div>
        )}
        {resources.isError && (
          <p className="px-5 py-8 text-center text-sm text-neutral-500">
            리소스 목록을 불러오지 못했어요.
          </p>
        )}
        {resources.isSuccess && activeResources.length === 0 && (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-neutral-500">아직 사용 중인 리소스가 없어요.</p>
            <Link
              to={consolePaths.newRequest(scope)}
              className="mt-3 inline-flex h-9 items-center rounded-lg bg-brand-fill px-4 text-sm font-medium text-white hover:bg-brand-fill-hover"
            >
              첫 리소스 신청하기
            </Link>
          </div>
        )}
        {resources.isSuccess && activeResources.length > 0 && (
          <ul className="divide-y divide-neutral-100">
            {activeResources.slice(0, 5).map((resource) => {
              const entry = resourceTypeEntry(resource.type)
              return (
                <li key={`${resource.type}-${resource.id}`}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {/* 목록과 같은 규칙 — 접근 권한이 없거나 상세 화면이 없는
                            종류면 링크를 걸지 않는다 (열면 403인 링크는 없다). */}
                        {resource.accessLimited || !entry.detailPath ? (
                          <span className="truncate font-medium text-neutral-500">
                            {resource.displayName || resource.name}
                          </span>
                        ) : (
                          <Link
                            to={entry.detailPath(resource.id)}
                            className="truncate font-medium text-neutral-900 hover:text-primary-700 hover:underline"
                          >
                            {resource.displayName || resource.name}
                          </Link>
                        )}
                        {entry.statusBadge(resource)}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-neutral-500">
                        {entry.label} · {resource.workspaceName}
                      </p>
                    </div>
                    {entry.rowAction?.(resource)}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {/* 진행 중 신청 — 있을 때만 */}
      {pendingRequests.isSuccess && pendingRequests.data.content.length > 0 && (
        <Card>
          <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
            <h2 className="font-semibold text-neutral-900">진행 중 신청</h2>
            <Link
              to={consolePaths.requests(scope)}
              className="text-sm font-medium text-primary-700 hover:text-primary-800"
            >
              모두 보기 →
            </Link>
          </div>
          <ul className="divide-y divide-neutral-100">
            {pendingRequests.data.content.map((request) => (
              <li key={request.id}>
                <Link
                  to={consolePaths.requestDetail(request.id)}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-neutral-50"
                >
                  <span className="min-w-0">
                    {/* 신청을 가리키는 것은 이름이다 — 종류를 가리지 않고 모든
                        신청이 갖는 값이라, VM 사양 한 줄보다 이것이 맞다. */}
                    <span className="block truncate text-sm font-medium text-neutral-900">
                      {request.workspaceName} · {request.displayName}
                    </span>
                    <span className="mt-0.5 block text-xs text-neutral-500">
                      {formatDateTime(request.createdAt)} 제출
                    </span>
                  </span>
                  <RequestStatusBadge status={request.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* 최근 알림 */}
      <Card>
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
          <h2 className="font-semibold text-neutral-900">최근 알림</h2>
          <Link
            to={consolePaths.notifications}
            className="text-sm font-medium text-primary-700 hover:text-primary-800"
          >
            알림함 →
          </Link>
        </div>
        {/* 로딩·실패 갈래가 없으면 제목만 남은 카드가 서고, 그것이 「알림이
            없습니다」와 구별되지 않는다. 위 「리소스」 카드와 같은 두 갈래다. */}
        {recentNotifications.showingLegacySnapshot && <p className="px-5 py-2 text-xs text-neutral-500">일부 알림은 이전 조회 결과예요.</p>}
        {recentNotifications.isPending && (
          <div className="flex justify-center py-10">
            <Spinner label="알림 불러오는 중" />
          </div>
        )}
        {recentNotifications.isError && (
          <p className="px-5 py-8 text-center text-sm text-neutral-500">
            알림을 불러오지 못했어요.
          </p>
        )}
        {recentNotifications.currentResponse && recentNotifications.data?.content.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-neutral-500">알림이 없어요.</p>
        )}
        {recentNotifications.data && recentNotifications.data.content.length > 0 && (
          <ul className="divide-y divide-neutral-100">
            {recentNotifications.data.content.slice(0, 3).map((notification) => (
              <li key={notification.id} className="px-5 py-3">
                <p
                  className={
                    notification.readAt == null
                      ? 'text-sm font-semibold text-neutral-900'
                      : 'text-sm text-neutral-700'
                  }
                >
                  {notification.title}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500">
                  {notification.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
