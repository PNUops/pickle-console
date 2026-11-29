import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { fetchAdminDomains, fetchAdminPortMappings, fetchAdminTasks, type AdminDomainView, type VmDetail } from '../../api/queries'
import { requestReaderKey } from '../../api/request-review'
import { useAuth } from '../../auth/auth-context'
import { canUseRowWork, SYS_READERS } from '../../auth/institution-authority'
import { formatDateTime } from '../../lib/format'
import { adminPaths } from '../../lib/paths'
import { PROVISIONING_KIND_LABELS } from '../../lib/status'
import { isUuid } from '../../lib/validation'
import { Alert, Badge, Button, Card, DomainDnsStatusBadge, PortMappingStatusBadge, RouteStatusBadge, Spinner, TaskStatusBadge } from '../ui'

const READ_PUBLICATION = ['vm.publication.read', 'vm.metadata.support.read']
const PAGE_SIZE = 5

function requireVmRows<T extends { vmId: string }>(rows: T[], vmId: string) {
  if (rows.some((row) => row.vmId !== vmId)) throw new Error('현재 VM의 결과를 확인하지 못했어요. 다시 조회해 주세요.')
  return rows
}

async function fetchVmDomains(vmId: string, workspaceId: string, orgId?: string): Promise<AdminDomainView[]> {
  const domains: AdminDomainView[] = []
  for (let page = 0; ; page += 1) {
    const result = await fetchAdminDomains({ workspaceId, orgId, page, size: 100 })
    if (result.page !== page) throw new Error('도메인 목록을 확인하지 못했어요. 다시 조회해 주세요.')
    domains.push(...result.content.filter((row) => row.vmId === vmId && row.workspaceId === workspaceId
      && (orgId == null || row.orgId === orgId)))
    if (page + 1 >= result.totalPages) return domains
  }
}

export function AdminVmOperations({ vm, orgId, system, canReadDomains }: {
  vm: VmDetail; orgId?: string; system: boolean; canReadDomains: boolean
}) {
  const { user } = useAuth()
  const reader = requestReaderKey(user)
  const workspaceId = isUuid(vm.workspaceId) ? vm.workspaceId : undefined
  const tasks = useQuery({
    queryKey: ['admin', 'tasks', 'vm-summary', vm.id, orgId, reader],
    queryFn: async () => {
      const page = await fetchAdminTasks({ vmId: vm.id, page: 0, size: PAGE_SIZE })
      return requireVmRows(page.content, vm.id)
    },
    enabled: system,
    refetchInterval: (query) => query.state.data?.some((task) => ['PENDING', 'RUNNING', 'RETRYING'].includes(task.status)) ? 5000 : false,
  })
  const domains = useQuery({
    queryKey: ['admin', 'domains', 'vm-operations', vm.id, workspaceId, orgId, reader],
    queryFn: () => fetchVmDomains(vm.id, workspaceId!, orgId),
    enabled: canReadDomains && !!workspaceId,
  })
  const mappings = useQuery({
    queryKey: ['admin', 'port-mappings', 'vm-summary', vm.id, orgId, reader],
    queryFn: async () => {
      const page = await fetchAdminPortMappings({ vmId: vm.id, page: 0, size: PAGE_SIZE })
      return { ...page, content: requireVmRows(page.content, vm.id) }
    },
    enabled: system,
  })
  const visibleDomains = (domains.data ?? []).filter((domain) => domain.metadataVisible
    && READ_PUBLICATION.some((work) => canUseRowWork(user, domain, work, SYS_READERS)))
  const reload = () => {
    if (system) { void tasks.refetch(); void mappings.refetch() }
    if (canReadDomains && workspaceId) void domains.refetch()
  }
  return (
    <div className="space-y-4">
      {(system || canReadDomains && workspaceId) && <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={reload}>운영 상태 다시 조회</Button>
      </div>}
      {system && <Card className="space-y-2 p-4 sm:p-5">
        <h2 className="font-semibold text-neutral-900">배치 노드</h2>
        {isUuid(vm.nodeId) && vm.nodeName ? <>
          <Link className="font-medium text-primary-700 hover:underline" to={adminPaths.nodeDetail(vm.nodeId, orgId)}>{vm.nodeName}</Link>
          <p className="text-xs text-neutral-500">VM에 기록된 배치 노드예요. 현재 연결 상태는 노드 화면에서 확인해 주세요.</p>
        </> : <p className="text-sm text-neutral-500">표시할 배치 노드 정보가 없어요.</p>}
      </Card>}
      {system && <Card className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-neutral-900">최근 작업</h2>
          <Link className="text-sm text-primary-700 hover:underline" to={adminPaths.vmTasks(vm.id, orgId)}>이 VM의 작업 큐 보기</Link>
        </div>
        {tasks.isPending ? <Spinner label="최근 작업 불러오는 중" /> : tasks.isError
          ? <Alert variant="warning">{tasks.error.message}</Alert> : tasks.data.length === 0
            ? <p className="text-sm text-neutral-500">이 VM에 기록된 작업이 없어요.</p> : (
              <ul className="divide-y divide-neutral-200">
                {tasks.data.map((task) => <li key={task.taskId} className="space-y-1 py-2.5 text-sm [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{PROVISIONING_KIND_LABELS[task.kind]}</span>
                    <TaskStatusBadge status={task.status} />
                  </div>
                  <p className="text-neutral-600">{task.stepLabel} · {formatDateTime(task.updatedAt)} 갱신</p>
                  {task.status !== 'DONE' && task.lastError && <p className="text-danger-700">마지막 오류: {task.lastError}</p>}
                </li>)}
              </ul>
            )}
      </Card>}
      {canReadDomains && <Card className="space-y-3 p-4 sm:p-5">
        <h2 className="font-semibold text-neutral-900">연결 도메인</h2>
        {!workspaceId ? <p className="text-sm text-neutral-500">연결된 워크스페이스를 확인할 수 없어요.</p>
          : domains.isPending ? <Spinner label="연결 도메인 불러오는 중" /> : domains.isError
            ? <Alert variant="warning">{domains.error.message}</Alert> : visibleDomains.length === 0
              ? <p className="text-sm text-neutral-500">조회할 수 있는 연결 도메인이 없어요.</p> : (
                <ul className="divide-y divide-neutral-200">
                  {visibleDomains.map((domain) => <li key={domain.id} className="space-y-1.5 py-2.5 text-sm [overflow-wrap:anywhere]">
                    <Link className="font-medium text-primary-700 hover:underline" to={adminPaths.domainDetail(domain.id, orgId, vm.id)}>{domain.fqdn}</Link>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {domain.releasedAt ? <Badge>연결 해제됨</Badge> : domain.routeStatus ? <RouteStatusBadge status={domain.routeStatus} /> : <Badge>라우트 없음</Badge>}
                      {domain.dnsStatus && domain.dnsStatus !== 'NONE' && <span className="inline-flex items-center gap-1 text-neutral-600">DNS <DomainDnsStatusBadge status={domain.dnsStatus} /></span>}
                    </div>
                  </li>)}
                </ul>
              )}
        <p className="text-xs text-neutral-500">라우트 상태는 플랫폼 반영 기록이에요. 외부 접속 성공을 확인한 값은 아니에요.</p>
      </Card>}
      {system && <Card className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-neutral-900">포트포워딩</h2>
          <Link className="text-sm text-primary-700 hover:underline" to={adminPaths.vmPortMappings(vm.id, orgId)}>이 VM의 포트 매핑 보기</Link>
        </div>
        {mappings.isPending ? <Spinner label="포트 매핑 불러오는 중" /> : mappings.isError
          ? <Alert variant="warning">{mappings.error.message}</Alert> : mappings.data.content.length === 0
            ? <p className="text-sm text-neutral-500">이 VM의 포트 매핑이 없어요.</p> : (
              <ul className="divide-y divide-neutral-200">
                {mappings.data.content.map((mapping) => <li key={mapping.id} className="space-y-1.5 py-2.5 text-sm [overflow-wrap:anywhere]">
                  <p className="font-medium">{mapping.relayName} · {mapping.publicPort} → {mapping.targetPort}/{mapping.proto}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <PortMappingStatusBadge status={mapping.status} />
                    <Badge variant={mapping.applyState === 'FAILED' ? 'danger' : mapping.applyState === 'ACTIVE' ? 'success' : 'info'}>
                      {mapping.applyState === 'FAILED' ? '릴레이 반영 실패' : mapping.applyState === 'ACTIVE' ? '릴레이 반영 보고됨' : '릴레이 보고 대기'}
                    </Badge>
                  </div>
                </li>)}
              </ul>
            )}
        <p className="text-xs text-neutral-500">반영 표시는 릴레이 보고 기준이에요. 외부 접속 성공을 확인한 값은 아니에요.</p>
      </Card>}
    </div>
  )
}
