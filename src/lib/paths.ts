import type { Scope } from './scope-context'
import type { ResourceType } from '../api/queries'
import type { BulkFamily } from './bulk-change'
import { isUuid } from './validation'
import { parseGuidePath } from './docs-paths'

/**
 * Every console URL in one place.
 *
 * The scoped listings exist twice — once unscoped and once under a workspace —
 * and a literal typed at the call site is the one kind of link change the
 * compiler cannot catch.
 */
const scoped = (scope: Scope, path: string) =>
  scope == null ? `/console/${path}` : `/console/${scope}/${path}`

export const consolePaths = {
  dashboard: (scope: Scope) => (scope == null ? '/console' : `/console/${scope}`),
  resources: (scope: Scope) => scoped(scope, 'resources'),
  docs: (scope: Scope) => scoped(scope, 'docs'),
  vms: (scope: Scope) => scoped(scope, 'vms'),
  llmKeys: (scope: Scope) => scoped(scope, 'llm-keys'),
  gpus: (scope: Scope) => scoped(scope, 'gpus'),
  dnsDomains: (scope: Scope) => scoped(scope, 'domains'),
  requests: (scope: Scope) => scoped(scope, 'requests'),
  // 종류를 알고 들어오는 자리가 있다 — 가상머신 목록의 신청 버튼은 무엇을
  // 신청할지 이미 말하고 있으므로, 위저드가 그 종류로 열린다.
  newRequest: (scope: Scope, kind?: string) =>
    scoped(scope, kind ? `requests/new?kind=${kind}` : 'requests/new'),

  // Detail pages stay outside the scope: a resource belongs to exactly one
  // workspace, so the segment would carry no information, and every link that
  // already points here — a notification, a bookmark — keeps working.
  vmDetail: (vmId: string) => `/console/vms/${vmId}`,
  vmAccess: (vmId: string) => `/console/vms/${vmId}/access`,
  llmKeyDetail: (keyId: string) => `/console/llm-keys/${keyId}`,
  llmKeyAccess: (keyId: string) => `/console/llm-keys/${keyId}/access`,
  gpuDetail: (allocationId: string) => `/console/gpus/${allocationId}`,
  gpuAccess: (allocationId: string) => `/console/gpus/${allocationId}/access`,
  dnsDomainDetail: (domainId: string) => `/console/domains/${domainId}`,
  dnsDomainAccess: (domainId: string) => `/console/domains/${domainId}/access`,
  requestDetail: (requestId: string) => `/console/requests/${requestId}`,
  workspaces: '/console/workspaces',
  courseGuidance: '/console/course-guidance',
  resourceAccess: (type: ResourceType, resourceId: string, orgId?: string) => adminPath(`/admin/resource-access/${type}/${resourceId}`, orgId),
  workspaceDetail: (workspaceId: string) => `/console/workspaces/${workspaceId}`,
  account: '/console/account',
  notifications: '/console/notifications',
  activity: '/console/activity',
  notices: '/console/notices',
  noticeDetail: (noticeId: string) => `/console/notices/${noticeId}`,
} as const

/** 기존 query/hash를 보존하면서 관리자 URL에 전역 기관 scope를 적용한다. */
export function adminPath(path: string, orgId: string | undefined): string {
  const url = new URL(path, 'https://pickle.invalid')
  if (orgId == null) url.searchParams.delete('org')
  else url.searchParams.set('org', orgId)
  return `${url.pathname}${url.search}${url.hash}`
}

/** A notification's explicit target scope takes precedence over a resolved fallback. */
export function adminNotificationPath(path: string, targetOrgId?: string): string {
  const url = new URL(path, 'https://pickle.invalid')
  return adminPath(path, url.searchParams.get('org') ?? targetOrgId)
}

export const adminPaths = {
  dashboard: (orgId?: string) => adminPath('/admin', orgId),
  orgOperations: (orgId?: string) => adminPath('/admin/org-operations', orgId),
  resourceAccess: (type: ResourceType, resourceId: string, orgId?: string) => adminPath(`/admin/resource-access/${type}/${resourceId}`, orgId),
  users: (orgId?: string, userId?: string) => adminPath(userId ? `/admin/users?selected=${userId}` : '/admin/users', orgId),
  userSupport: (userId: string, orgId?: string) => adminPath(`/admin/users/${userId}`, orgId),
  workspaceDetail: (workspaceId: string, orgId?: string, tab?: string) => adminPath(`/admin/workspaces?${new URLSearchParams({ workspaceId, inspect: '1', ...(tab ? { tab } : {}) })}`, orgId),
  orgAudit: (orgId: string) => adminPath(`/admin/audit?targetOrgId=${orgId}`, orgId),
  auditTarget: (targetType: string, targetId: string) => `/admin/audit?${new URLSearchParams({ targetType, targetId })}`,
  announcementDetail: (announcementId: string) => `/admin/announcements?${new URLSearchParams({ selected: announcementId })}`,
  notices: (orgId?: string, page = 0, selected?: string) => {
    const query = new URLSearchParams()
    if (page > 0) query.set('page', String(page))
    if (selected) query.set('selected', selected)
    return adminPath(`/admin/notices${query.size ? `?${query}` : ''}`, orgId)
  },
  newNotice: (orgId?: string, returnTo?: string) => adminPath(`/admin/notices/new${returnTo ? `?${new URLSearchParams({ returnTo })}` : ''}`, orgId),
  editNotice: (noticeId: string, orgId?: string, returnTo?: string) => adminPath(`/admin/notices/${noticeId}/edit${returnTo ? `?${new URLSearchParams({ returnTo })}` : ''}`, orgId),
  requests: (orgId?: string, workspaceId?: string) => adminPath(workspaceId ? `/admin/requests?${new URLSearchParams({ status: 'all', workspaceId })}` : '/admin/requests', orgId),
  userRequests: (userId: string, orgId?: string) => adminPath(`/admin/requests?${new URLSearchParams({ status: 'all', relatedUserId: userId })}`, orgId),
  newRequest: (orgId?: string, kind?: string) =>
    adminPath(kind ? `/admin/requests/new?kind=${kind}` : '/admin/requests/new', orgId),
  requestDetail: (requestId: string, orgId?: string) =>
    adminPath(`/admin/requests/${requestId}`, orgId),
  vms: (orgId?: string, workspaceId?: string | null) =>
    adminPath(
      workspaceId == null ? '/admin/vms' : `/admin/vms?workspaceId=${workspaceId}`,
      orgId,
    ),
  vmDetail: (vmId: string, orgId?: string, tab?: 'operations') => adminPath(`/admin/vms/${vmId}${tab ? `?tab=${tab}` : ''}`, orgId),
  vmTasks: (vmId: string, orgId?: string) => adminPath(`/admin/tasks?${new URLSearchParams({ vmId })}`, orgId),
  vmPortMappings: (vmId: string, orgId?: string) => adminPath(`/admin/network?${new URLSearchParams({ tab: 'forwardings', vmId })}`, orgId),
  nodeDetail: (nodeId: string, orgId?: string) => adminPath(`/admin/nodes?${new URLSearchParams({ nodeId })}`, orgId),
  llmKeys: (orgId?: string, workspaceId?: string | null) =>
    adminPath(
      workspaceId == null ? '/admin/llm/keys' : `/admin/llm/keys?workspaceId=${workspaceId}`,
      orgId,
    ),
  courseReports: (orgId?: string, days?: number) => adminPath(days && days !== 7 ? `/admin/course-reports?days=${days}` : '/admin/course-reports', orgId),
  liveUsage: (orgId?: string) => adminPath('/admin/live-usage', orgId),
  courseReport: (workspaceId: string, orgId?: string, days?: number) => adminPath(`/admin/course-reports/${workspaceId}${days && days !== 7 ? `?days=${days}` : ''}`, orgId),
  llmKeyDetail: (keyId: string, orgId?: string) =>
    adminPath(`/admin/llm/keys/${keyId}`, orgId),
  // Bulk change screens: reached from a list's selection toolbar with the
  // targets in router state, never from the sidebar.
  bulkLlmKeys: (orgId?: string) => adminPath('/admin/bulk/llm-keys', orgId),
  bulkVms: (orgId?: string) => adminPath('/admin/bulk/vms', orgId),
  bulkDomains: (orgId?: string) => adminPath('/admin/bulk/domains', orgId),
  bulkPreview: (family: BulkFamily, previewId: string, orgId?: string) => adminPath(`/admin/bulk/${family}?${new URLSearchParams({ previewId })}`, orgId),
  bulkOperation: (family: BulkFamily, operationId: string, orgId?: string, previewId?: string) => adminPath(`/admin/bulk/${family}?${new URLSearchParams({ operationId, ...(previewId ? { previewId } : {}) })}`, orgId),
  bulkReceipt: (operationId: string, orgId?: string) => adminPath(`/admin/bulk/operations/${operationId}`, orgId),
  domains: (orgId?: string, workspaceId?: string) => adminPath(workspaceId ? `/admin/domains?workspaceId=${workspaceId}` : '/admin/domains', orgId),
  domainDetail: (id: string, orgId?: string, fromVmId?: string) => adminPath(`/admin/domains?${new URLSearchParams({ domainId: id, ...(fromVmId ? { fromVm: fromVmId } : {}) })}`, orgId),
  gpus: (orgId?: string, workspaceId?: string) => adminPath(workspaceId ? `/admin/gpus?workspaceId=${workspaceId}` : '/admin/gpus', orgId),
  gpuDetail: (allocationId: string, orgId?: string) => adminPath(`/admin/gpus/${allocationId}`, orgId),
  llmUsage: (orgId?: string, workspaceId?: string | null, days?: 7 | 30 | 90) => {
    const query = new URLSearchParams()
    if (workspaceId != null) query.set('workspaceId', workspaceId)
    if (days != null) query.set('days', String(days))
    const suffix = query.size > 0 ? `?${query}` : ''
    return adminPath(`/admin/llm/usage${suffix}`, orgId)
  },
  llmAccounts: (orgId?: string) => adminPath('/admin/llm/accounts', orgId),
  llmAccountDetail: (accountId: string, orgId?: string) =>
    adminPath(`/admin/llm/accounts/${accountId}`, orgId),
  llmStatus: (orgId?: string, tab?: 'status' | 'metrics') =>
    adminPath(tab === 'metrics' ? '/admin/llm/status?tab=metrics' : '/admin/llm/status', orgId),
  workspaces: (orgId?: string) => adminPath('/admin/workspaces', orgId),
  account: (orgId?: string) => adminPath('/admin/account', orgId),
  notifications: (orgId?: string) => adminPath('/admin/notifications', orgId),
  mailDeliveries: (filters: { requestId?: string; announcementId?: string; orgId?: string; selected?: string } = {}) => {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value)
    return `/admin/notification-log${query.size ? `?${query}` : ''}`
  },
} as const

/** The listings that exist under a workspace as well as unscoped. */
const SCOPED_SECTIONS = [
  'resources',
  'vms',
  'llm-keys',
  'gpus',
  'domains',
  'requests',
  'requests/new',
]

/**
 * The part of a console path that survives a scope change: the list you are
 * looking at, without the scope segment. Anything that is not a scoped list (a
 * VM's detail, the account screen) belongs to one workspace already, so it
 * drops back to that scope's dashboard.
 */
function consoleSection(pathname: string): string {
  const guide = parseGuidePath(pathname)
  if (guide?.surface === 'console') return guide.slug ? `docs/${guide.slug}` : 'docs'
  const rest = pathname.replace(/^\/console\/?/, '')
  const segments = rest.split('/').filter(Boolean)
  // The scope segment is a workspace UUID; a section name never looks like one.
  const withoutScope = isUuid(segments[0]) ? segments.slice(1) : segments
  const section = withoutScope.join('/')
  return SCOPED_SECTIONS.includes(section) ? section : ''
}

/**
 * The same screen read through another scope — where switching workspace lands,
 * and where a scope that is not mine falls back to.
 */
export function consolePathInScope(scope: Scope, pathname: string): string {
  const section = consoleSection(pathname)
  return section === '' ? consolePaths.dashboard(scope) : scoped(scope, section)
}

/**
 * 웹 터미널 팝업 창의 주소. `/console` 밖에 있는 것은 의도다 — 이 문서는 콘솔
 * 레이아웃도 인증 스택도 마운트하지 않는 별도 문서이고, 라우터를 타지 않는다.
 *
 * 브리지가 소유한 경로는 정확히 `/terminal/ws` 하나뿐이며(nginx `location =`),
 * 아래 파서가 UUID만 인정하므로 그 경로가 팝업 분기에 걸리는 일은 없다.
 */
export const terminalWindowPath = (vmId: string) => `/terminal/${vmId}`

/** VM마다 고정된 창 이름 — 같은 VM을 다시 열면 새 창 대신 기존 창이 뜬다. */
export const terminalWindowName = (vmId: string) => `pickle-terminal-${vmId}`

/** 이 주소가 터미널 팝업이면 대상 VM id, 아니면 null. */
export function parseTerminalWindowVmId(pathname: string): string | null {
  const id = /^\/terminal\/([^/]+)\/?$/.exec(pathname)?.[1]
  return isUuid(id) ? id : null
}
