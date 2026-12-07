import { invalidateAdminDeadlines } from '../lib/admin-deadline-cache'
import type { AccessConfirmation } from './resource-access'
import type { QueryClient } from '@tanstack/react-query'

import { api } from './client'
import { ApiError, toApiError } from './problem'
import type { components, operations } from './schema'

type Schemas = components['schemas']

export type WorkspaceSummary = Schemas['WorkspaceSummaryResponse']
export type WorkspaceDetail = Schemas['WorkspaceDetailResponse']
export type WorkspaceMember = Schemas['WorkspaceMemberResponse']
export type WorkspaceMemberRole = Schemas['WorkspaceMemberRole']
export type WorkspaceInvitation = Schemas['WorkspaceInvitationResponse']
export type WorkspaceInvitationEntry = Schemas['WorkspaceInvitationEntry']
export type WorkspaceInvitationResult = Schemas['WorkspaceInvitationResult']
export type RosterResolution = Schemas['RosterEntryResult']
export type ResourceRole = Schemas['ResourceRole']
export type OrgSummary = Schemas['OrgSummaryResponse']
export type OsImage = Schemas['OsImageResponse']
export type VmFlavor = Schemas['VmFlavorResponse']
export type RequestPeriod = Schemas['RequestPeriodResponse']
export type AdminRequestPeriod = Schemas['AdminRequestPeriodResponse']
export type CreateRequestPeriod = Schemas['CreateRequestPeriodRequest']
export type UpdateRequestPeriod = Schemas['UpdateRequestPeriodRequest']
export type CreateVmFlavor = Schemas['CreateVmFlavorRequest']
export type UpdateVmFlavor = Schemas['UpdateVmFlavorRequest']
export type CreateRequest = Schemas['CreateRequestRequest']
export type RequestDetail = Schemas['RequestDetailResponse']
export type RequestPage = Schemas['PageResponseRequestDetailResponse']
export type RequestStatus = Schemas['RequestStatus']
export type RequestRecipient = Schemas['RequestRecipientResponse']
export type RequestRecipientStatus = Schemas['RequestRecipientStatus']
export type CreateRequestRecipient = Schemas['CreateRequestRecipient']
export type ResourceType = Schemas['ResourceType']
export type VmSummary = Schemas['VmSummaryResponse']
export type VmDetail = Schemas['VmDetailResponse']
export type VmPage = Schemas['PageResponseVmSummaryResponse']
/** GET /admin/vms sort 화이트리스트 (계약 v0.6.1) */
export type AdminVmSort = NonNullable<
  operations['listAdminVms']['parameters']['query']
>['sort']
export type ApprovalContext = Schemas['ApprovalContextResponse']
export type ApproveRequest = Schemas['ApproveRequestRequest']
export type OrgDetail = Schemas['OrgDetailResponse']
export type OrgOperations = Schemas['AdminOrgOperationsResponse']
export type OrgOperationsMember = Schemas['AdminOrgRoleMemberView']
export type OrgOperationsPreview = Schemas['OrgOperationsPreviewResponse']
export type SaveOrgOperations = Schemas['SaveOrgOperationsRequest']
export type OrgStatus = Schemas['OrgStatus']
export type UserSummary = Schemas['UserSummaryResponse']
export type UserRole = Schemas['UserRole']
export type AdminGlobalRole = Schemas['AdminGlobalRole']
export type UserStatus = Schemas['UserStatus']
export type AuthTokenResponse = Schemas['AuthTokenResponse']
/* ─── 계정 수명주기 ─── */
export type UserAdminView = Schemas['UserAdminViewResponse']
export type UserAdminDetail = Schemas['UserAdminDetailResponse']
export type UserAdminPage = Schemas['PageResponseUserAdminViewResponse']
export type UserStatusChange = Schemas['UserStatusChangeResponse']
/** GET /admin/users sort 화이트리스트 (계약 v0.9.0) */
export type AdminUserSort = NonNullable<
  operations['listUsers']['parameters']['query']
>['sort']
export type VmStatus = Schemas['VmStatus']
export type VmDeletion = Schemas['VmDeletionResponse']
export type VmEvent = Schemas['VmEventResponse']
export type VmEventPage = Schemas['PageResponseVmEventResponse']
export type ProvisioningTaskView = Schemas['ProvisioningTaskResponse']
export type VmPasswordResponse = Schemas['VmPasswordResponse']
export type NodeSummary = Schemas['NodeSummaryResponse']
export type AdminOsImage = Schemas['AdminOsImageResponse']
export type CatalogStatus = Schemas['CatalogStatus']

/* ─── SSH 키·VM 설정 ─── */
export type VmSshKeyView = Schemas['VmSshKeyView']
export type VmSshKeyStatus = Schemas['VmSshKeyStatus']
export type VmSshKeyIssueResponse = Schemas['VmSshKeyIssueResponse']
export type VmSettingView = Schemas['VmSettingView']
export type VmSettingValueType = Schemas['VmSettingValueType']
export type VmSettingsUpdateRequest = Schemas['VmSettingsUpdateRequest']
export type IpPoolSummary = Schemas['IpPoolSummaryResponse']
export type MessageResponse = Schemas['MessageResponse']

/* ─── 웹 터미널 ─── */
export type TerminalSessionTicket = Schemas['TerminalTicketResponse']
export type TerminalSessionView = Schemas['TerminalSessionView']

/* ─── 2FA·약관 동의 ─── */
export type MfaSetupResponse = Schemas['MfaSetupResponse']
export type MfaRecoveryCodesResponse = Schemas['MfaRecoveryCodesResponse']
export type TermsDocType = Schemas['TermsDocType']
export type TermsVersionView = Schemas['TermsVersionView']
export type TermsDocumentView = Schemas['TermsDocumentView']
export type ConsentView = Schemas['ConsentView']
export type ConsentInput = Schemas['ConsentInput']

/* ─── HTTP 공개·도메인·인증서 ─── */
export type PublicationView = Schemas['PublicationView']
export type CreateVmDomainRequest = Schemas['CreateVmDomainRequest']
export type UpdateDomainRequest = Schemas['UpdateDomainRequest']
export type RouteView = Schemas['RouteView']
export type CertificateView = Schemas['CertificateView']
export type DomainSummary = Schemas['DomainSummaryView']
export type DomainDetail = Schemas['DomainDetailView']
export type DomainVerification = Schemas['DomainVerificationView']
export type DomainPage = Schemas['PageResponseDomainSummaryView']
export type DomainStatus = Schemas['DomainStatus']
export type DomainKind = Schemas['DomainKind']
export type DomainDnsStatus = Schemas['DomainDnsStatus']
export type RouteStatus = Schemas['RouteStatus']
export type CertificateStatus = Schemas['CertificateStatus']
export type AdminRouteView = Schemas['AdminRouteView']
export type AdminRoutePage = Schemas['PageResponseAdminRouteView']
export type AdminDomainView = Schemas['AdminDomainView']
export type AdminDomainPage = Schemas['PageResponseAdminDomainView']
export type AdminDomainRootView = Schemas['AdminDomainRootView']
export type AdminCertificateView = Schemas['AdminCertificateView']
export type AdminCertificatePage = Schemas['PageResponseAdminCertificateView']

/* ─── 포트포워딩·릴레이·캠퍼스 IP (v0.27.0) ─── */
export type PortForwardingView = Schemas['PortForwardingView']
export type CreatePortForwardingRequest = Schemas['CreatePortForwardingRequest']
export type PortMappingProto = Schemas['PortMappingProto']
export type PortForwardApplyState = Schemas['PortForwardApplyState']
export type PortMappingStatus = Schemas['PortMappingStatus']
export type CampusIpRequestView = Schemas['CampusIpRequestView']
export type CampusIpRequestStatus = Schemas['CampusIpRequestStatus']
export type CreateCampusIpRequest = Schemas['CreateCampusIpRequest']
export type AdminRelayView = Schemas['AdminRelayView']
export type RelayTokenResponse = Schemas['RelayTokenResponse']
export type AdminPortMappingView = Schemas['AdminPortMappingResponse']
export type AdminPortMappingPage = Schemas['PageResponseAdminPortMappingResponse']
export type UpdatePortMappingGuardsRequest = Schemas['UpdatePortMappingGuardsRequest']
export type SourcePolicyView = Schemas['SourcePolicyView']
export type SourcePolicyPresetView = Schemas['SourcePolicyPresetView']
export type SourcePolicyTarget = Schemas['SourcePolicyTarget']
export type UpdateSourcePolicyRequest = Schemas['UpdateSourcePolicyRequest']
export type VmNetworkPolicyView = Schemas['VmNetworkPolicyView']
export type VmNetworkPolicyRuleView = Schemas['VmNetworkPolicyRuleView']
export type VmNetworkSystemRuleView = Schemas['VmNetworkSystemRuleView']
export type UpdateVmNetworkPolicyRequest = Schemas['UpdateVmNetworkPolicyRequest']
export type AdminCampusIpRequestView = Schemas['AdminCampusIpRequestView']
export type AdminCampusIpRequestPage = Schemas['PageResponseAdminCampusIpRequestView']
export type UpdateCampusIpRequestStatusRequest =
  Schemas['UpdateCampusIpRequestStatusRequest']

/* ─── 알림·운영 콘솔 ─── */
export type NotificationView = Schemas['NotificationView']
export type NotificationPreferences = Schemas['NotificationPreferencesView']
export type UpdateNotificationPreferences = Schemas['UpdateNotificationPreferencesRequest']
export type NotificationPage = Schemas['PageResponseNotificationView']
export type UnreadCountResponse = Schemas['UnreadCountResponse']
export type VmPeriodUpdateRequest = Schemas['VmPeriodUpdateRequest']
export type AdminTaskView = Schemas['AdminTaskResponse']
export type AdminTaskPage = Schemas['PageResponseAdminTaskResponse']
export type ProvisioningTaskKind = Schemas['ProvisioningTaskKind']
export type ProvisioningTaskStatus = Schemas['ProvisioningTaskStatus']
export type AuditLogView = Schemas['AuditLogViewResponse']
export type AuditLogPage = Schemas['PageResponseAuditLogViewResponse']
export type AuditLogCursorPage = Schemas['CursorPageResponseAuditLogViewResponse']
export type ActivityEntry = Schemas['ActivityEntryResponse']
export type ActivityPage = Schemas['PageResponseActivityEntryResponse']
export type SettingView = Schemas['SettingView']
export type DriftFindingView = Schemas['DriftFindingResponse']
export type DriftFindingPage = Schemas['PageResponseDriftFindingResponse']
export type DriftFindingStatus = Schemas['DriftFindingStatus']
export type IpAllocationView = Schemas['IpAllocationResponse']
export type IpAllocationPage = Schemas['PageResponseIpAllocationResponse']
export type IpAllocationStatus = Schemas['AllocationStatus']
export type AdminNotificationView = Schemas['AdminNotificationResponse']
export type MailDelivery = Schemas['MailDeliveryView']
export type MailDeliveryDetail = Schemas['MailDeliveryDetailResponse']
export type MailDeliveryPage = Schemas['PageResponseMailDeliveryView']
export type RequestMailSelection = Schemas['RequestMailSelectionView']
export type RequestMailSelectionResponse = Schemas['RequestMailSelectionResponse']
export type AdminNotificationPage = Schemas['PageResponseAdminNotificationResponse']
export type NotificationDeliveryStatus = Schemas['NotificationStatus']
export type AdminWorkspaceOption = Schemas['AdminWorkspaceOptionResponse']
export type AdminWorkspaceDetail = Schemas['AdminWorkspaceDetailResponse']
export type AnnouncementScope = Schemas['AnnouncementScope']
export type AnnouncementCreateRequest = Schemas['AnnouncementCreateRequest']
export type AnnouncementView = Schemas['AnnouncementView']
export type AnnouncementPage = Schemas['PageResponseAnnouncementView']
export type AnnouncementPreview = Schemas['AnnouncementPreviewResponse']
export type AnnouncementDetail = Schemas['AnnouncementDetailResponse']
export type OrgDashboardSummary = Schemas['OrgDashboardSummaryResponse']
export type SystemDashboardSummary = Schemas['SystemDashboardSummaryResponse']
export type NodeLive = Schemas['NodeLiveResponse']
export type LiveCoverage = Schemas['LiveCoverage']
/** 시스템 요약이 함께 싣는 노드별 할당 비율·운영 상태. */
export type NodeRatio = Schemas['NodeRatio']

/* ─── 사용량·할당 추이 (계약 v0.35.0) ─── */
/** 조회 구간 — HOUR/DAY/WEEK/MONTH/YEAR (구간이 길수록 해상도가 거칠어진다). */
export type MetricsTimeframe = Schemas['RrdTimeframe']
export type VmMetrics = Schemas['VmMetricsResponse']
export type VmMetricPoint = Schemas['VmMetricPointResponse']
export type NodeMetrics = Schemas['NodeMetricsResponse']
export type NodeMetricPoint = Schemas['NodeMetricPointResponse']
export type CapacityTrend = Schemas['CapacityTrendResponse']
export type CapacityTrendPoint = Schemas['CapacityTrendPointResponse']

export interface RequestOptions {
  allowedRootDomains: string[]
  reservedSubdomains: string[]
  /** SSH 게이트웨이 접속 호스트 — 신청서의 `ssh <슬러그>@<host>` 미리보기용 (0.12.0). */
  sshHost: string
}

/* ─── 점검 모드·배너·문의처 (GET /meta/status) ─── */
export type SystemStatus = Schemas['SystemStatusResponse']

/**
 * fetch 단계 예외(네트워크 단절 등)를 한국어 ApiError로 변환한다.
 * openapi-fetch는 HTTP 오류는 `error`로 돌려주지만, 요청 자체가 실패하면
 * 영문 TypeError("Failed to fetch")를 그대로 던지므로 여기서 감싼다.
 */
export async function guardNetwork<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(
      null,
      '요청을 처리하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.',
    )
  }
}

/* ─── query functions (throw ApiError so useQuery surfaces Korean messages) ─── */

export function fetchWorkspaces(): Promise<WorkspaceSummary[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/workspaces')
    if (!data) throw toApiError(error, '워크스페이스 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchWorkspace(workspaceId: string): Promise<WorkspaceDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/workspaces/{workspaceId}', {
      params: { path: { workspaceId } },
    })
    if (!data) throw toApiError(error, '워크스페이스 정보를 불러오지 못했어요.')
    return data
  })
}

export function fetchWorkspaceInvitations(workspaceId: string): Promise<WorkspaceInvitation[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/workspaces/{workspaceId}/invitations', {
      params: { path: { workspaceId } },
    })
    if (!data) throw toApiError(error, '대기 중인 초대를 불러오지 못했어요.')
    return data
  })
}

/**
 * What the server knows about each pasted student number, in the order they
 * were sent. An approver names the organisation the request goes to; a
 * workspace owner sends none.
 */
export function resolveWorkspaceRoster(
  workspaceId: string,
  studentNos: string[],
  orgId?: string | null,
  type?: ResourceType,
): Promise<RosterResolution[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/workspaces/{workspaceId}/roster/resolve', {
      params: { path: { workspaceId } },
      body: { studentNos, orgId: orgId ?? null, ...(type ? { type } : {}) },
    })
    if (!data) throw toApiError(error, '명단을 확인하지 못했어요.')
    return data.results
  })
}

/** Pending invitations as an approver of the workspace's organisation sees them. */
export function fetchAdminWorkspaceInvitations(workspaceId: string): Promise<WorkspaceInvitation[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/workspaces/{workspaceId}/invitations', {
      params: { path: { workspaceId } },
    })
    if (!data) throw toApiError(error, '대기 중인 초대를 불러오지 못했어요.')
    return data
  })
}

export function fetchOrgs(): Promise<OrgSummary[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/orgs')
    if (!data) throw toApiError(error, '기관 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchOsImages(): Promise<OsImage[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/os-images')
    if (!data) throw toApiError(error, 'OS 이미지 목록을 불러오지 못했어요.')
    return data
  })
}

/** 신청 위저드의 사양 축 — ACTIVE 행만 서버가 정한 표시 순서로 온다. */
export function fetchVmFlavors(): Promise<VmFlavor[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vm-flavors')
    if (!data) throw toApiError(error, '사양 목록을 불러오지 못했어요.')
    return data
  })
}

/**
 * 신청 화면이 제공할 사용 기간. 서버가 오늘 기준으로 아직 끝나지 않은 것만 준다.
 * 비어 있는 것은 정상이고, 그때 사용자는 날짜를 직접 적는다.
 */
export function fetchRequestPeriods(): Promise<RequestPeriod[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/request-periods')
    if (!data) throw toApiError(error, '사용 기간 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchRequestOptions(): Promise<RequestOptions> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/meta/request-options')
    if (!data) throw toApiError(error, '신청 선택지를 불러오지 못했어요.')
    return data
  })
}

/** 공개 시스템 상태(점검 모드·배너·문의처). 로그인 화면·인증 셸이 주기 폴링한다. */
export function fetchSystemStatus(): Promise<SystemStatus> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/meta/status')
    if (!data) throw toApiError(error, '시스템 상태를 불러오지 못했어요.')
    return data
  })
}

export function fetchRequests(params: {
  status?: RequestStatus
  page?: number
  size?: number
  workspaceId?: string
}): Promise<RequestPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/requests', { params: { query: params } })
    if (!data) throw toApiError(error, '신청 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchRequest(requestId: string): Promise<RequestDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/requests/{requestId}', {
      params: { path: { requestId } },
    })
    if (!data) throw toApiError(error, '신청 정보를 불러오지 못했어요.')
    return data
  })
}

export function fetchVms(params: {
  page?: number
  size?: number
  workspaceId?: string
}): Promise<VmPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms', { params: { query: params } })
    if (!data) throw toApiError(error, 'VM 목록을 불러오지 못했어요.')
    return data
  })
}

/**
 * Every list that shows a resource, invalidated together.
 *
 * A VM appears twice now — under its own kind at /vms and in the type-agnostic
 * inventory at /resources — and a mutation that refreshes only the first leaves
 * the second showing a machine that is already gone. Callers that changed one
 * resource's existence or state invalidate through here, so a second kind of
 * resource joins the set by editing this function and nothing else.
 */
export function invalidateResourceLists(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    invalidateAdminDeadlines(queryClient),
    queryClient.invalidateQueries({ queryKey: ['vms'] }),
    queryClient.invalidateQueries({ queryKey: ['llm-keys'] }),
    queryClient.invalidateQueries({ queryKey: ['gpu-allocations'] }),
    queryClient.invalidateQueries({ queryKey: ['resources'] }),
  ])
}

export type ResourceSummary = Schemas['ResourceSummaryResponse']
export type ResourcePage = Schemas['PageResponseResourceSummaryResponse']

/** The type-agnostic inventory: what this person has, whatever kind it is. */
export function fetchResources(params: {
  page?: number
  size?: number
  workspaceId?: string
  type?: ResourceSummary['type']
}): Promise<ResourcePage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/resources', { params: { query: params } })
    if (!data) throw toApiError(error, '리소스 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchVm(vmId: string): Promise<VmDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}', { params: { path: { vmId } } })
    if (!data) throw toApiError(error, 'VM 정보를 불러오지 못했어요.')
    return data
  })
}

/* ─── admin ─── */

export function fetchAdminRequests(params: {
  workspaceId?: string
  q?: string
  requestedEndFrom?: string
  requestedEndTo?: string
  reqIndefinite?: boolean
  relatedUserId?: string
  status?: RequestStatus
  type?: ResourceType
  orgId?: string
  page?: number
  size?: number
}): Promise<RequestPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/requests', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '신청 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminRequest(requestId: string): Promise<RequestDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/requests/{requestId}', {
      params: { path: { requestId } },
    })
    if (!data) throw toApiError(error, '신청 정보를 불러오지 못했어요.')
    return data
  })
}

export function fetchApprovalContext(requestId: string): Promise<ApprovalContext> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/requests/{requestId}/context', {
      params: { path: { requestId } },
    })
    if (!data) throw toApiError(error, '승인 참고 정보를 불러오지 못했어요.')
    return data
  })
}

/* ─── vm lifecycle ─── */

export function startVm(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/start', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM을 시작하지 못했어요.')
    return data
  })
}

export function shutdownVm(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/shutdown', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM을 종료하지 못했어요.')
    return data
  })
}

export function rebootVm(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/reboot', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM을 재부팅하지 못했어요.')
    return data
  })
}

export function forceStopVm(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/force-stop', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM을 강제 종료하지 못했어요.')
    return data
  })
}

export function deleteVm(vmId: string): Promise<VmDeletion> {
  return guardNetwork(async () => {
    const { data, error } = await api.DELETE('/vms/{vmId}', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 삭제를 접수하지 못했어요.')
    return data
  })
}

export function revealVmPassword(vmId: string): Promise<VmPasswordResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/password', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, '비밀번호를 열람하지 못했어요.')
    return data
  })
}

/** VM 비밀번호 재생성 (시스템 생성, EDITOR 이상) — 즉시 적용된 새 비밀번호를 돌려받는다. */
export function regenerateVmPassword(vmId: string): Promise<VmPasswordResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/password/regenerate', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, '비밀번호를 재생성하지 못했어요.')
    return data
  })
}

/* ─── VM별 설정 (EDITOR 이상) ─── */

export function fetchVmSettings(vmId: string): Promise<VmSettingView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/settings', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 설정을 불러오지 못했어요.')
    return data
  })
}

/** 설정 키의 부분 맵을 원자적으로 변경한다 — 갱신된 전체 설정 목록을 돌려받는다. */
export function updateVmSettings(
  vmId: string,
  settings: Record<string, unknown>,
): Promise<VmSettingView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/vms/{vmId}/settings', {
      params: { path: { vmId } },
      body: { settings },
    })
    if (!data) throw toApiError(error, 'VM 설정을 변경하지 못했어요.')
    return data
  })
}

/* ─── VM 접근 권한 (리소스 소유자·워크스페이스 소유자) ─── */

export type VmAccessGrant = Schemas['ResourceAccessGrantView']
export type VmAccessList = Schemas['ResourceAccessListResponse']

/**
 * 목록과 함께 어느 VM의 것인지도 받는다 — 이 화면을 여는 사람은 그 VM의 상세를
 * 못 여는 경우가 있어(워크스페이스 소유자), 이름을 다른 데서 가져올 수 없다.
 */
export function fetchVmAccessGrants(vmId: string): Promise<VmAccessList> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/access', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, '접근 권한을 불러오지 못했어요.')
    return data
  })
}

/** 사용자 지정 부여 또는 워크스페이스 전체 부여. */
export function addVmAccessGrant(
  vmId: string,
  body: { granteeType: 'USER' | 'WORKSPACE'; userId?: string; role: ResourceRole; confirmation?: AccessConfirmation },
): Promise<VmAccessGrant> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/access', {
      params: { path: { vmId } },
      body,
    })
    if (!data) throw toApiError(error, '접근 권한을 부여하지 못했어요.')
    return data
  })
}

export function updateVmAccessGrant(
  vmId: string,
  grantId: string,
  role: ResourceRole,
  confirmation?: AccessConfirmation,
): Promise<VmAccessGrant> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/vms/{vmId}/access/{grantId}', {
      params: { path: { vmId, grantId } },
      body: { role, ...(confirmation ? { confirmation } : {}) },
    })
    if (!data) throw toApiError(error, '등급을 변경하지 못했어요.')
    return data
  })
}

export function removeVmAccessGrant(vmId: string, grantId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.DELETE('/vms/{vmId}/access/{grantId}', {
      params: { path: { vmId, grantId } },
    })
    if (error) throw toApiError(error, '접근 권한을 회수하지 못했어요.')
  })
}

/* ─── LLM API 키 ─── */

export type LlmKeySummary = Schemas['LlmKeySummaryResponse']
export type LlmKeyDetail = Schemas['LlmKeyDetailResponse']
export type LlmKeyPage = Schemas['PageResponseLlmKeySummaryResponse']

export type DnsDomain = Schemas['DnsDomainView']
export type DnsDomainPage = Schemas['PageResponseDnsDomainView']
export type DnsRecordSet = Schemas['DnsRecordSetView']
export type DesiredRecordSet = Schemas['DesiredRecordSet']
export type DnsRecordType = Schemas['DnsRecordType']
export type LlmApiKeyStatus = Schemas['LlmApiKeyStatus']
export type IssuedLlmKey = Schemas['IssuedLlmKeyResponse']
export type UpdateLlmKey = Schemas['UpdateLlmKeyRequest']
export type AdminLlmKeySummary = Schemas['AdminLlmKeySummaryResponse']
export type AdminLlmKeyDetail = Schemas['AdminLlmKeyDetailResponse']
export type AdminLlmKeyPage = Schemas['PageResponseAdminLlmKeySummaryResponse']
export type AdminLlmKeyLimits = Schemas['AdminLlmKeyLimitsRequest']
export type LlmKeyBrief = Schemas['LlmKeyBrief']
export type LlmKeyModels = Schemas['LlmKeyModelsResponse']
export type PaidModels = Schemas['PaidModels']
export type PaidModel = Schemas['PaidModel']
export type SelfServedModel = Schemas['SelfServedModel']
export type AdminLlmStatus = Schemas['LlmStatusResponse']
export type LlmGatewayStatus = Schemas['LlmGatewayStatusResponse']
export type LlmUpstreamStatus = Schemas['LlmUpstreamStatusResponse']
export type GatewayReportState = Schemas['LlmGatewayReportState']
export type UpstreamReportState = Schemas['LlmUpstreamReportState']
export type UpstreamAvailability = Schemas['LlmUpstreamAvailability']
export type ActiveProbeStatus = Schemas['LlmActiveProbeStatus']
export type LlmCatalogStatus = Schemas['LlmCatalogStatus']
export type AdminLlmMetrics = Schemas['LlmMetricsResponse']
export type AdminLlmCapacity = Schemas['AdminLlmCapacityResponse']
export type InferenceDevice = NonNullable<AdminLlmCapacity['telemetry']['device']>
export type LlmCapacityQuery = NonNullable<import('./schema').operations['getAdminLlmCapacity']['parameters']['query']>
export type LlmUpstreamMetric = Schemas['LlmUpstreamMetricResponse']
export type LlmLocalRejection = Schemas['LlmLocalRejectionMetricResponse']
export type AdminLlmUsage = Schemas['AdminLlmUsageResponse']
export type AdminLlmPerformance = Schemas['AdminLlmPerformanceResponse']
export type AdminPerformanceOverview = Schemas['AdminPerformanceOverviewResponse']
export type LlmUsageConsumer = Schemas['LlmUsageConsumerResponse']
export type LlmUsageConsumerLevel = Schemas['LlmUsageConsumerLevel']
export type LlmUsageDailyPoint = Schemas['LlmUsageDailyPointResponse']
export type LlmUsageWindow = Schemas['LlmUsageWindowResponse']
export type LlmLimitReview = Schemas['LlmLimitReviewResponse']
export type LlmLimitPressure = Schemas['LlmLimitPressureResponse']
export type LlmUsageQuality = Schemas['LlmUsageQualityResponse']
export type AdminLlmUsageDays = 7 | 30 | 90
export type AdminLlmKeysQuery = NonNullable<import('./schema').operations['listAdminLlmKeys']['parameters']['query']>
export type AdminLlmUsageQuery = NonNullable<import('./schema').operations['getAdminLlmUsage']['parameters']['query']>
export type AdminLiveUsage = Schemas['AdminLiveUsageResponse']
export type AdminLiveLlmMinute = Schemas['LiveLlmMinute']
export type AdminLiveLlmConsumer = Schemas['LiveLlmConsumer']
export type AdminLiveVm = Schemas['LiveVm']
export type AdminLiveRequest = Schemas['LiveRequest']
export type AdminLiveRequests = Schemas['AdminLiveRequestsResponse']
export type AdminCourseReportList = Schemas['AdminCourseReportListResponse']
export type AdminCourseReportSummary = Schemas['CourseReportSummary']
export type AdminCourseReport = Schemas['AdminCourseReportResponse']
export type AdminCourseReportStudent = Schemas['CourseReportStudent']
export type AdminCourseReportDay = Schemas['CourseReportDay']
export type AdminLlmAccountUsageQuery = NonNullable<import('./schema').operations['getAdminLlmAccountUsage']['parameters']['query']>
export type AdminLlmKeyProjectionQuery = NonNullable<import('./schema').operations['getAdminLlmKey']['parameters']['query']>
export type LlmAccountImpactProjection = Schemas['LlmAccountImpactProjection']
export type LlmKeyLimitsProjection = Schemas['LlmKeyLimitsProjection']
export type OpenRouterAccount = Schemas['OpenRouterAccountResponse']
export type OpenRouterAccountStatus = Schemas['OpenRouterAccountStatus']
export type OpenRouterCredentialState = Schemas['OpenRouterCredentialStateResponse']
export type OpenRouterCredentialStatus = Schemas['OpenRouterCredentialStatus']
export type OpenRouterAccountCredits = Schemas['OpenRouterAccountCreditsResponse']
export type OpenRouterAccountAllocation = Schemas['OpenRouterAccountAllocationResponse']
export type OpenRouterCreditsFreshness = Schemas['OpenRouterCreditsFreshness']
export type OpenRouterForecastUnavailableReason = Schemas['OpenRouterForecastUnavailableReason']
export type OpenRouterUnmanagedSpendUnavailableReason =
  Schemas['OpenRouterUnmanagedSpendUnavailableReason']
export type CreateOpenRouterAccount = Schemas['CreateOpenRouterAccountRequest']
export type UpdateOpenRouterAccount = Schemas['UpdateOpenRouterAccountRequest']

export type OpenRouterCatalogue = Schemas['OpenRouterCatalogueResponse']
export type OpenRouterCatalogueModel = Schemas['OpenRouterCatalogueModel']
export type ModelPricing = Schemas['ModelPricing']
export type ModelPriceAxis = Schemas['ModelPriceAxis']
export type ModelPriceTier = Schemas['ModelPriceTier']

/**
 * 유료 모델 카탈로그 캐시. 서버가 캐시만 읽으므로 이 호출은 벤더를 부르지 않는다.
 * 실패해도 승인이 막히면 안 되므로 호출부는 `retry: false` 로 두고 자유 입력으로
 * 떨어뜨린다.
 */
export function fetchOpenRouterCatalogue(): Promise<OpenRouterCatalogue> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/openrouter-models', {})
    if (!data) throw toApiError(error, '유료 모델 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchOpenRouterAccounts(orgId?: string): Promise<OpenRouterAccount[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/accounts', {
      params: { query: { orgId } },
    })
    if (!data) throw toApiError(error, 'OpenRouter 사업 계정 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchOpenRouterAccount(accountId: string): Promise<OpenRouterAccount> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/accounts/{accountId}', {
      params: { path: { accountId } },
    })
    if (!data) throw toApiError(error, 'OpenRouter 사업 계정 정보를 불러오지 못했어요.')
    return data
  })
}

export function createOpenRouterAccount(
  body: CreateOpenRouterAccount,
): Promise<OpenRouterAccount> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/llm/accounts', { body })
    if (!data) throw toApiError(error, 'OpenRouter 사업 계정을 등록하지 못했어요.')
    return data
  })
}

export function updateOpenRouterAccount(
  accountId: string,
  body: UpdateOpenRouterAccount,
): Promise<OpenRouterAccount> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/llm/accounts/{accountId}', {
      params: { path: { accountId } },
      body,
    })
    if (!data) throw toApiError(error, 'OpenRouter 사업 계정 정보를 변경하지 못했어요.')
    return data
  })
}

/**
 * The first management key on an account that has none. It lands ACTIVE in
 * this one request; the staged flow below is the rotation path and rejects an
 * account with nothing to replace. Same plaintext handling as staging.
 */
export function registerOpenRouterCredential(
  accountId: string,
  managementKey: string,
  confirmName: string,
): Promise<OpenRouterAccount> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/llm/accounts/{accountId}/credentials', {
      params: { path: { accountId } },
      body: { managementKey, confirmName },
    })
    if (!data) throw toApiError(error, '관리용 키를 확인하지 못했어요.')
    return data
  })
}

/**
 * managementKey는 TanStack mutation 변수로 넘기지 않는다. 호출 화면이 입력 state를
 * 먼저 비운 뒤 이 직접 요청을 기다려, mutation cache·toast·snapshot 어느 곳에도
 * credential 평문이 남지 않게 한다.
 */
export function stageOpenRouterCredential(
  accountId: string,
  managementKey: string,
  confirmName: string,
): Promise<OpenRouterAccount> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST(
      '/admin/llm/accounts/{accountId}/credentials/staged',
      {
        params: { path: { accountId } },
        body: { managementKey, confirmName },
      },
    )
    if (!data) throw toApiError(error, '관리용 키를 확인하지 못했어요.')
    return data
  })
}

type ConfirmCredentialAction = 'activate' | 'cancel' | 'rollback'

export function confirmOpenRouterCredentialAction(
  accountId: string,
  action: ConfirmCredentialAction,
  confirmName: string,
): Promise<OpenRouterAccount> {
  return guardNetwork(async () => {
    const request = action === 'activate'
      ? api.POST('/admin/llm/accounts/{accountId}/credentials/staged/activate', {
          params: { path: { accountId } },
          body: { confirmName },
        })
      : action === 'cancel'
        ? api.POST('/admin/llm/accounts/{accountId}/credentials/staged/cancel', {
            params: { path: { accountId } },
            body: { confirmName },
          })
        : api.POST('/admin/llm/accounts/{accountId}/credentials/retiring/rollback', {
            params: { path: { accountId } },
            body: { confirmName },
          })
    const { data, error } = await request
    if (!data) throw toApiError(error, 'OpenRouter credential 상태를 변경하지 못했어요.')
    return data
  })
}

type RevokeCredentialAction = 'finalize' | 'delete'

export function revokeOpenRouterCredential(
  accountId: string,
  action: RevokeCredentialAction,
  confirmName: string,
): Promise<OpenRouterAccount> {
  return guardNetwork(async () => {
    const body = { confirmName, vendorRevocationConfirmed: true }
    const request =
      action === 'finalize'
        ? api.POST('/admin/llm/accounts/{accountId}/credentials/retiring/finalize', {
            params: { path: { accountId } },
            body,
          })
        : api.POST('/admin/llm/accounts/{accountId}/credentials/active/delete', {
            params: { path: { accountId } },
            body,
          })
    const { data, error } = await request
    if (!data) throw toApiError(error, 'OpenRouter credential을 정리하지 못했어요.')
    return data
  })
}

export function fetchAdminLlmKeys(params: AdminLlmKeysQuery): Promise<AdminLlmKeyPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/keys', { params: { query: params } })
    if (!data) throw toApiError(error, '관리자 LLM API 키 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminLlmStatus(orgId?: string): Promise<AdminLlmStatus> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/status', {
      params: { query: { orgId } },
    })
    if (!data) throw toApiError(error, 'LLM 서비스 상태를 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminLlmMetrics(orgId?: string, days = 7): Promise<AdminLlmMetrics> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/metrics', {
      params: { query: { orgId, days } },
    })
    if (!data) throw toApiError(error, 'LLM 서비스 지표를 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminLlmCapacity(params: LlmCapacityQuery): Promise<AdminLlmCapacity> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/capacity', { params: { query: params } })
    if (!data) throw toApiError(error, 'LLM 수요 비교 자료를 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminLlmUsage(params: AdminLlmUsageQuery): Promise<AdminLlmUsage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/usage', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '관리자 LLM 사용량을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminCourseReports(params: { orgId?: string; days: AdminLlmUsageDays }): Promise<AdminCourseReportList> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/course-reports', { params: { query: params } })
    if (!data) throw toApiError(error, '수업 리포트 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminCourseReport(workspaceId: string, params: { orgId?: string; days: AdminLlmUsageDays }): Promise<AdminCourseReport> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/course-reports/{workspaceId}', {
      params: { path: { workspaceId }, query: params },
    })
    if (!data) throw toApiError(error, '수업 리포트를 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminLiveUsage(params: { orgId?: string }): Promise<AdminLiveUsage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/live-usage', { params: { query: params } })
    if (!data) throw toApiError(error, '실시간 현황을 불러오지 못했어요.')
    return data
  })
}

/** 실시간 현황 상세 패널: 범위 안 VM의 최근 1시간 사용량. */
export function fetchAdminLiveVmMetrics(vmId: string, orgId?: string): Promise<VmMetrics> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/live-usage/vms/{vmId}/metrics', {
      params: { path: { vmId }, query: { orgId } },
    })
    if (!data) throw toApiError(error, '서버 사용량을 불러오지 못했어요.')
    return data
  })
}

/** 실시간 현황 상세 패널: 한 사람이 한 워크스페이스에서 최근 60분 동안 보낸 요청. */
export function fetchAdminLiveRequests(params: {
  workspaceId: string
  userId?: string
  orgId?: string
}): Promise<AdminLiveRequests> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/live-usage/requests', { params: { query: params } })
    if (!data) throw toApiError(error, '최근 요청을 불러오지 못했어요.')
    return data
  })
}

/** Query of the CSV export: inclusive KST dates plus the screen's own scope filters. */
export type AdminLlmUsageExportQuery = {
  from: string
  to: string
  orgId?: string
  workspaceId?: string
  model?: string
}

/**
 * Downloads the daily usage rows as CSV. The request goes through the API client
 * so the bearer token and session refresh apply; a plain link could not carry them.
 */
export function downloadAdminLlmUsageCsv(params: AdminLlmUsageExportQuery): Promise<Blob> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/usage/export', {
      params: { query: params },
      parseAs: 'blob',
    })
    if (!data) throw toApiError(error, 'LLM 사용량 CSV를 내려받지 못했어요.')
    return data
  })
}

export function fetchAdminLlmPerformance(params: { orgId?: string; days?: 7 | 30 | 90 }): Promise<AdminLlmPerformance> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/usage/performance', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '활용 성과를 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminPerformanceOverview(): Promise<AdminPerformanceOverview> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/performance/overview')
    if (!data) throw toApiError(error, '플랫폼 현황을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminLlmKey(keyId: string, query?: AdminLlmKeyProjectionQuery): Promise<AdminLlmKeyDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/keys/{keyId}', {
      params: { path: { keyId }, query },
    })
    if (!data) throw toApiError(error, '관리자 LLM API 키 정보를 불러오지 못했어요.')
    return data
  })
}

export function replaceAdminLlmKeyLimits(
  keyId: string,
  body: AdminLlmKeyLimits,
): Promise<AdminLlmKeyDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/admin/llm/keys/{keyId}/limits', {
      params: { path: { keyId } },
      body,
    })
    if (!data) throw toApiError(error, 'LLM API 키 한도를 변경하지 못했어요.')
    return data
  })
}

export function suspendAdminLlmKey(
  keyId: string,
  reason: string,
): Promise<AdminLlmKeyDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/llm/keys/{keyId}/suspend', {
      params: { path: { keyId } },
      body: { reason },
    })
    if (!data) throw toApiError(error, 'LLM API 키를 정지하지 못했어요.')
    return data
  })
}

export function resumeAdminLlmKey(keyId: string): Promise<AdminLlmKeyDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/llm/keys/{keyId}/resume', {
      params: { path: { keyId } },
    })
    if (!data) throw toApiError(error, 'LLM API 키 정지를 해제하지 못했어요.')
    return data
  })
}

export function updateAdminLlmKeyExpiry(
  keyId: string,
  endDate: string,
): Promise<AdminLlmKeyDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/llm/keys/{keyId}/expiry', {
      params: { path: { keyId } },
      body: { endDate },
    })
    if (!data) throw toApiError(error, 'LLM API 키 만료일을 변경하지 못했어요.')
    return data
  })
}

export type AdminBulkChangeRequest = Schemas['AdminBulkChangeRequest']
export type AdminBulkChangeSpec = Schemas['AdminBulkChangeSpec']
export type AdminBulkChangeKind = Schemas['AdminBulkChangeKind']
export type AdminBulkChangeTargetType = Schemas['AdminBulkChangeTargetType']
export type AdminBulkChangePreview = Schemas['AdminBulkChangePreviewResponse']
export type AdminBulkChangePreviewItem = Schemas['AdminBulkChangePreviewItem']
export type AdminBulkChangeApply = Schemas['AdminBulkChangeApplyResponse']
export type AdminBulkChangeApplyItem = Schemas['AdminBulkChangeApplyItem']
export type AdminBulkChangeFieldDiff = Schemas['AdminBulkChangeFieldDiff']
export type AdminBulkChangeReason = Schemas['AdminBulkChangeReason']
export type AdminBulkChangeResult = Schemas['AdminBulkChangeResult']
export type AdminBulkListOp = Schemas['AdminBulkListOp']
export type AdminBulkAccessAction = Schemas['AdminBulkAccessAction']
export type AdminBulkLlmKeyStatusAction = Schemas['AdminBulkLlmKeyStatusAction']
export type VmPowerAction = Schemas['VmPowerAction']

/** What one change would do to each target. Writes nothing. */
export function previewAdminBulkChange(
  body: AdminBulkChangeRequest,
): Promise<AdminBulkChangePreview> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/bulk-changes/preview', { body })
    if (!data) throw toApiError(error, '일괄 변경 미리보기를 불러오지 못했어요.')
    return data
  })
}

/** Applies the previewed change; `body.fingerprints` must carry every target's value. */
export function applyAdminBulkChange(
  body: AdminBulkChangeRequest,
): Promise<AdminBulkChangeApply> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/bulk-changes', { body })
    if (!data) throw toApiError(error, '일괄 변경을 적용하지 못했어요.')
    return data
  })
}

/**
 * The names issued on their own, with no VM behind them.
 *
 * A row no grant opens comes back too, carrying its name, state and owners.
 * Hiding it would leave the reader no way to learn whom to ask, which is the
 * rule the VM and LLM key lists follow as well.
 */
export function fetchDnsDomains(params: {
  page?: number
  size?: number
  workspaceId?: string
}): Promise<DnsDomainPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/dns-domains', { params: { query: params } })
    if (!data) throw toApiError(error, '도메인 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchDnsDomain(domainId: string): Promise<DnsDomain> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/dns-domains/{domainId}', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '도메인 정보를 불러오지 못했어요.')
    return data
  })
}

/**
 * Takes back a name this workspace is holding in reserve.
 *
 * <p>Issuing a name goes through `createRequest` like every other resource;
 * this is the one door left on the domain itself, because the reservation
 * expires and a recovery that waited in an approval queue could outlive the
 * thing it was recovering.</p>
 */
export function reviveDnsDomain(domainId: string): Promise<DnsDomain> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/dns-domains/{domainId}/revive', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '도메인을 되살리지 못했어요.')
    return data
  })
}

export function deleteDnsDomain(domainId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.DELETE('/dns-domains/{domainId}', {
      params: { path: { domainId } },
    })
    if (error) throw toApiError(error, '도메인을 해제하지 못했어요.')
  })
}

export function renewDnsDomain(domainId: string): Promise<DnsDomain> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/dns-domains/{domainId}/renew', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '사용 기간을 연장하지 못했어요.')
    return data
  })
}

export function fetchDnsRecordSets(domainId: string): Promise<DnsRecordSet[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/dns-domains/{domainId}/records', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '레코드를 불러오지 못했어요.')
    return data
  })
}

/**
 * Sends every record set this name should have.
 *
 * Not a call that adds one set: a set missing from the list is removed from the
 * zone, so the caller must send the whole of what the screen is holding.
 */
export function replaceDnsRecordSets(
  domainId: string,
  records: DesiredRecordSet[],
): Promise<DnsRecordSet[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/dns-domains/{domainId}/records', {
      params: { path: { domainId } },
      body: { records },
    })
    if (!data) throw toApiError(error, '레코드를 저장하지 못했어요.')
    return data
  })
}

export function fetchLlmKeys(params: {
  page?: number
  size?: number
  workspaceId?: string
}): Promise<LlmKeyPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/llm-keys', { params: { query: params } })
    if (!data) throw toApiError(error, 'LLM API 키 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchLlmKey(keyId: string): Promise<LlmKeyDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/llm-keys/{keyId}', {
      params: { path: { keyId } },
    })
    if (!data) throw toApiError(error, 'LLM API 키 정보를 불러오지 못했어요.')
    return data
  })
}

/**
 * 키 평문을 만든다 — 이 응답이 평문이 존재하는 유일한 자리다.
 *
 * 서버에는 해시만 남아 다시 조회할 수 없고, 이미 발급된 키에 다시 부르면 이전
 * 값은 그 자리에서 무효가 된다. 호출부는 받은 값을 컴포넌트 상태로 옮기지 말고
 * 뮤테이션 상태에만 두었다가 `reset()`으로 버려야 한다 (릴레이 토큰과 같은 규칙).
 */
/**
 * 이 키로 부를 수 있는 모델.
 *
 * 부여가 아니라 후보 목록이다. 최종 판정은 호출 시점의 게이트웨이가 하고, 서버가
 * 알 수 없는 것이 하나 남는다 — 이 키 뒤의 계정에 공급자가 그 모델을 실제로
 * 서빙하는지. 그래서 화면은 「쓸 수 있다」가 아니라 「이 이름을 넣을 수 있다」를
 * 말한다.
 */
export function fetchLlmKeyModels(keyId: string): Promise<LlmKeyModels> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/llm-keys/{keyId}/models', {
      params: { path: { keyId } },
    })
    if (!data) throw toApiError(error, '호출할 수 있는 모델을 불러오지 못했어요.')
    return data
  })
}

/**
 * 같은 답을 승인자 자리에서. 인가만 다르고 계산은 서버에서 하나를 공유한다.
 *
 * 소유자 경로는 리소스 부여로, 이쪽은 기관 스코프로 연다. 부여를 우회하도록
 * 소유자 경로를 넓히지 않고 경로를 따로 둔 것이라, 화면도 둘을 섞지 않는다.
 */
export function fetchAdminLlmKeyModels(keyId: string): Promise<Schemas['InstitutionAdminLlmModelsResponse']> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/keys/{keyId}/models', {
      params: { path: { keyId } },
    })
    if (!data) throw toApiError(error, '호출할 수 있는 모델을 불러오지 못했어요.')
    return data
  })
}

export function issueLlmKeyToken(keyId: string): Promise<IssuedLlmKey> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/llm-keys/{keyId}/token', {
      params: { path: { keyId } },
    })
    if (!data) throw toApiError(error, 'LLM API 키를 발급하지 못했어요.')
    return data
  })
}

export function revokeLlmKey(keyId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.POST('/llm-keys/{keyId}/revoke', {
      params: { path: { keyId } },
    })
    if (error) throw toApiError(error, 'LLM API 키를 폐기하지 못했어요.')
  })
}

/** 생략한 항목은 서버가 그대로 둔다 — 보내지 않은 필드는 지워지지 않는다. */
export function updateLlmKey(keyId: string, body: UpdateLlmKey): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.PATCH('/llm-keys/{keyId}', {
      params: { path: { keyId } },
      body,
    })
    if (error) throw toApiError(error, 'LLM API 키를 수정하지 못했어요.')
  })
}

export type LlmKeyUsageTrend = Schemas['LlmKeyUsageTrendResponse']
export type LlmKeyUsagePoint = Schemas['LlmKeyUsagePointResponse']
export type LlmKeyModelUsage = Schemas['LlmKeyModelUsageResponse']
export type LlmKeyErrorType = Schemas['LlmKeyErrorTypeResponse']
export type LlmKeyLatency = Schemas['LlmKeyLatencyResponse']
export type LlmKeyHourlyUsage = Schemas['LlmKeyHourlyUsageResponse']
export type LlmKeyBudget = Schemas['LlmKeyBudgetResponse']

/**
 * 일별 사용량. 하루는 KST 기준이고, 호출이 없던 날도 0으로 채워 온다 — 빠진 날이
 * 아니라 0인 날이므로 화면도 그 둘을 다르게 그려야 한다.
 */
export function fetchLlmKeyUsage(keyId: string, days: number): Promise<LlmKeyUsageTrend> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/llm-keys/{keyId}/usage', {
      params: { path: { keyId }, query: { days } },
    })
    if (!data) throw toApiError(error, '사용량을 불러오지 못했어요.')
    return data
  })
}

export type AdminLlmKeyUsage = Schemas['AdminLlmKeyUsageResponse']
export type AdminLlmAccountUsage = Schemas['AdminLlmAccountUsageResponse']
export type LlmUsageCostPoint = Schemas['LlmUsageCostPointResponse']
export type LlmEndpointKindUsage = Schemas['InstitutionAdminLlmEndpointUsageResponse']
export type LlmServedModelUsage = Schemas['LlmServedModelUsageResponse']

/**
 * 같은 답을 승인자 자리에서, 그리고 소유자에게는 없는 분해 셋과 함께.
 *
 * `trend`는 소유자가 받는 것과 **같은 서버 계산**이다. 관리자 쪽에서 다시 세면
 * 두 화면이 다른 숫자를 내고, 그것을 처음 보는 사람은 학생이 아니라 관리자다.
 */
export function fetchAdminLlmKeyUsage(keyId: string, days: number): Promise<AdminLlmKeyUsage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/keys/{keyId}/usage', {
      params: { path: { keyId }, query: { days } },
    })
    if (!data) throw toApiError(error, '사용량을 불러오지 못했어요.')
    return data
  })
}

/**
 * 사업 계정이 무엇에 얼마를 썼는지.
 *
 * **공급자가 말하는 지출액이나 잔액이 아니다** — 그쪽은 계정 상세의 credits가
 * 답하고 기간도 다르다. 이 값은 이미 아는 총액이 어디로 갔는지만 말하므로 잔액에서
 * 빼지 않는다.
 */
export function fetchAdminLlmAccountUsage(
  accountId: string,
  days: number,
  query?: Omit<AdminLlmAccountUsageQuery, 'days'>,
): Promise<AdminLlmAccountUsage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/llm/accounts/{accountId}/usage', {
      params: { path: { accountId }, query: { days, ...query } },
    })
    if (!data) throw toApiError(error, '계정 사용량을 불러오지 못했어요.')
    return data
  })
}

export type LlmKeyBodySummary = Schemas['LlmKeyBodySummaryResponse']
export type LlmKeyBodyDetail = Schemas['LlmKeyBodyDetailResponse']
export type LlmKeyBodyPage = Schemas['PageResponseLlmKeyBodySummaryResponse']

/**
 * 기록된 본문 목록. 각 줄은 앞부분만 담고 전문은 개별 조회에 있다.
 *
 * 이 키에 접근 권한이 있는 사람은 모두 읽는다 — 게이트웨이가 키를 인증할 뿐
 * 보낸 사람이 누구인지 모르므로 열람 단위가 사람이 아니라 키다. 화면은 그
 * 사실을 목록에 상시로 적는다.
 */
export function fetchLlmKeyBodies(
  keyId: string,
  page: number,
  size: number,
): Promise<LlmKeyBodyPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/llm-keys/{keyId}/bodies', {
      params: { path: { keyId }, query: { page, size } },
    })
    if (!data) throw toApiError(error, '기록된 본문을 불러오지 못했어요.')
    return data
  })
}

/** 기록 한 건의 전문. 저장된 본문을 그대로 돌려준다. */
export function fetchLlmKeyBody(keyId: string, bodyId: string): Promise<LlmKeyBodyDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/llm-keys/{keyId}/bodies/{bodyId}', {
      params: { path: { keyId, bodyId } },
    })
    if (!data) throw toApiError(error, '기록된 본문을 불러오지 못했어요.')
    return data
  })
}

/* ─── LLM API 키 접근 권한 (VM과 같은 목록·같은 규칙, 경로만 다르다) ─── */

export function fetchLlmKeyAccessGrants(keyId: string): Promise<VmAccessList> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/llm-keys/{keyId}/access', {
      params: { path: { keyId } },
    })
    if (!data) throw toApiError(error, '접근 권한을 불러오지 못했어요.')
    return data
  })
}

export function addLlmKeyAccessGrant(
  keyId: string,
  body: { granteeType: 'USER' | 'WORKSPACE'; userId?: string; role: ResourceRole; confirmation?: AccessConfirmation },
): Promise<VmAccessGrant> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/llm-keys/{keyId}/access', {
      params: { path: { keyId } },
      body,
    })
    if (!data) throw toApiError(error, '접근 권한을 부여하지 못했어요.')
    return data
  })
}

export function updateLlmKeyAccessGrant(
  keyId: string,
  grantId: string,
  role: ResourceRole,
  confirmation?: AccessConfirmation,
): Promise<VmAccessGrant> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/llm-keys/{keyId}/access/{grantId}', {
      params: { path: { keyId, grantId } },
      body: { role, ...(confirmation ? { confirmation } : {}) },
    })
    if (!data) throw toApiError(error, '등급을 변경하지 못했어요.')
    return data
  })
}

export function removeLlmKeyAccessGrant(keyId: string, grantId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.DELETE('/llm-keys/{keyId}/access/{grantId}', {
      params: { path: { keyId, grantId } },
    })
    if (error) throw toApiError(error, '접근 권한을 회수하지 못했어요.')
  })
}

export function fetchDnsDomainAccessGrants(domainId: string): Promise<VmAccessList> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/dns-domains/{domainId}/access', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '접근 권한을 불러오지 못했어요.')
    return data
  })
}

export function addDnsDomainAccessGrant(
  domainId: string,
  body: { granteeType: 'USER' | 'WORKSPACE'; userId?: string; role: ResourceRole; confirmation?: AccessConfirmation },
): Promise<VmAccessGrant> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/dns-domains/{domainId}/access', {
      params: { path: { domainId } },
      body,
    })
    if (!data) throw toApiError(error, '접근 권한을 부여하지 못했어요.')
    return data
  })
}

export function updateDnsDomainAccessGrant(
  domainId: string,
  grantId: string,
  role: ResourceRole,
  confirmation?: AccessConfirmation,
): Promise<VmAccessGrant> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/dns-domains/{domainId}/access/{grantId}', {
      params: { path: { domainId, grantId } },
      body: { role, ...(confirmation ? { confirmation } : {}) },
    })
    if (!data) throw toApiError(error, '등급을 변경하지 못했어요.')
    return data
  })
}

export function removeDnsDomainAccessGrant(domainId: string, grantId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.DELETE('/dns-domains/{domainId}/access/{grantId}', {
      params: { path: { domainId, grantId } },
    })
    if (error) throw toApiError(error, '접근 권한을 회수하지 못했어요.')
  })
}

/* ─── VM별 SSH 키 ─── */

/** 이 VM에 나에게 발급된 키가 있는지 (미발급이면 key: null). */
export function fetchVmSshKey(vmId: string): Promise<VmSshKeyStatus> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/ssh-key', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'SSH 키 정보를 불러오지 못했어요.')
    return data
  })
}

/** 발급 — 이미 있으면 409 SSH_KEY_ALREADY_ISSUED. */
export function issueVmSshKey(vmId: string): Promise<VmSshKeyIssueResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/ssh-key', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'SSH 키를 발급하지 못했어요.')
    return data
  })
}

/** 재발급 — 기존 키는 즉시 무효화된다(사용자가 스스로 폐기하는 수단). */
export function reissueVmSshKey(vmId: string): Promise<VmSshKeyIssueResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/ssh-key/reissue', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'SSH 키를 재발급하지 못했어요.')
    return data
  })
}

/** 개인키 다시 받기 (매 다운로드 감사, 접근 등급 매회 재확인). */
export function downloadVmSshKey(vmId: string): Promise<VmSshKeyIssueResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/ssh-key/private-key', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, '개인키를 다운로드하지 못했어요.')
    return data
  })
}

export function deleteVmSshKey(vmId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error, response } = await api.DELETE('/vms/{vmId}/ssh-key', {
      params: { path: { vmId } },
    })
    if (!response.ok) throw toApiError(error, 'SSH 키를 삭제하지 못했어요.')
  })
}


export function fetchVmEvents(
  vmId: string,
  params: { page?: number; size?: number } = {},
): Promise<VmEventPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/events', {
      params: { path: { vmId }, query: params },
    })
    if (!data) throw toApiError(error, 'VM 이벤트 이력을 불러오지 못했어요.')
    return data
  })
}

/**
 * VM 사용량 시계열 (GET /vms/{vmId}/metrics).
 * 하이퍼바이저에 물어볼 수 없으면 503 METRICS_UNAVAILABLE이 오고, 아직
 * 프로비저닝되지 않은 VM은 200 + available=false로 온다.
 */
export function fetchVmMetrics(
  vmId: string,
  timeframe: MetricsTimeframe,
): Promise<VmMetrics> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/metrics', {
      params: { path: { vmId }, query: { timeframe } },
    })
    if (!data) throw toApiError(error, '사용량 데이터를 불러오지 못했어요.')
    return data
  })
}

/* ─── 웹 터미널 ─── */

/**
 * 웹 터미널 1회용 접속 티켓 발급 (POST /vms/{vmId}/terminal-sessions).
 * 실패는 ApiError로 던져 호출부(훅)가 Problem code로 한국어 메시지를 분기한다.
 */
export function createTerminalSession(vmId: string): Promise<TerminalSessionTicket> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/terminal-sessions', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, '터미널 연결을 준비하지 못했어요.')
    return data
  })
}

/** 라이브 웹 터미널 세션 목록 (관리자). 배열 반환 — 페이지 없음. */
export function fetchAdminTerminalSessions(): Promise<TerminalSessionView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/terminal-sessions')
    if (!data) throw toApiError(error, '터미널 세션 목록을 불러오지 못했어요.')
    return data
  })
}

/** 웹 터미널 세션 강제 종료 (SYS_ADMIN, 멱등 204). */
export function terminateTerminalSession(sessionId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error, response } = await api.POST(
      '/admin/terminal-sessions/{sessionId}/terminate',
      { params: { path: { sessionId } } },
    )
    if (!response.ok) throw toApiError(error, '터미널 세션을 종료하지 못했어요.')
  })
}

/* ─── HTTP 공개·도메인 (사용자) ─── */

/** VM에 도메인 연결 접수 — 플랫폼 서브도메인 또는 커스텀 도메인 (동시 지정 422). */
export function createVmDomain(
  vmId: string,
  body: CreateVmDomainRequest,
): Promise<PublicationView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/domains', {
      params: { path: { vmId } },
      body,
    })
    if (!data) throw toApiError(error, '도메인 연결을 접수하지 못했어요.')
    return data
  })
}

/** 도메인별 공개 포트 변경 — 라우트 재적용은 비동기. */
export function updateDomainPort(
  domainId: string,
  body: UpdateDomainRequest,
): Promise<PublicationView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/domains/{domainId}', {
      params: { path: { domainId } },
      body,
    })
    if (!data) throw toApiError(error, '공개 포트 변경을 접수하지 못했어요.')
    return data
  })
}

export function fetchDomainSourcePolicy(domainId: string): Promise<SourcePolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/domains/{domainId}/source-policy', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '도메인 출발지 정책을 불러오지 못했어요.')
    return data
  })
}

export function fetchVmNetworkPolicy(vmId: string): Promise<VmNetworkPolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/network-policy', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 통신 정책을 불러오지 못했어요.')
    return data
  })
}

export function updateVmNetworkPolicy(
  vmId: string,
  body: UpdateVmNetworkPolicyRequest,
): Promise<VmNetworkPolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/vms/{vmId}/network-policy', {
      params: { path: { vmId } }, body,
    })
    if (!data) throw toApiError(error, 'VM 통신 정책을 저장하지 못했어요.')
    return data
  })
}

export function fetchAdminVmNetworkPolicy(vmId: string): Promise<VmNetworkPolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/vms/{vmId}/network-policy', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 통신 정책을 불러오지 못했어요.')
    return data
  })
}

export function updateAdminVmNetworkPolicy(
  vmId: string,
  body: UpdateVmNetworkPolicyRequest,
): Promise<VmNetworkPolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/admin/vms/{vmId}/network-policy', {
      params: { path: { vmId } }, body,
    })
    if (!data) throw toApiError(error, 'VM 통신 정책을 저장하지 못했어요.')
    return data
  })
}

export function updateDomainSourcePolicy(
  domainId: string,
  body: UpdateSourcePolicyRequest,
): Promise<SourcePolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/domains/{domainId}/source-policy', {
      params: { path: { domainId } }, body,
    })
    if (!data) throw toApiError(error, '도메인 출발지 정책을 저장하지 못했어요.')
    return data
  })
}

export function fetchCampusSourcePolicyPreset(
  target: SourcePolicyTarget,
): Promise<SourcePolicyPresetView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/source-policy-presets/campus', {
      params: { query: { target } },
    })
    if (!data) throw toApiError(error, '교내 출발지 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchDomains(params: {
  vmId?: string
  status?: DomainStatus
  page?: number
  size?: number
} = {}): Promise<DomainPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/domains', { params: { query: params } })
    if (!data) throw toApiError(error, '도메인 목록을 불러오지 못했어요.')
    return data
  })
}

/**
 * 도메인 해제 — 서빙 중이면 접근이 중단되고(플랫폼 서브도메인은 이름이 일정
 * 기간 예약), 이미 예약 중인 행이면 이름을 즉시 반납한다.
 */
export function deleteDomain(domainId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.DELETE('/domains/{domainId}', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '도메인 해제를 접수하지 못했어요.')
    return data
  })
}

export function verifyDomain(domainId: string): Promise<DomainDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/domains/{domainId}/verify', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '도메인 검증 재시도를 접수하지 못했어요.')
    return data
  })
}

/* ─── 포트포워딩·캠퍼스 IP (사용자) ─── */

export function fetchVmPortForwardings(vmId: string): Promise<PortForwardingView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/port-forwardings', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, '포트포워딩 목록을 불러오지 못했어요.')
    return data
  })
}

export function createVmPortForwarding(
  vmId: string,
  body: CreatePortForwardingRequest,
): Promise<PortForwardingView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/port-forwardings', {
      params: { path: { vmId } },
      body,
    })
    if (!data) throw toApiError(error, '포트포워딩을 만들지 못했어요.')
    return data
  })
}

export function deleteVmPortForwarding(
  vmId: string,
  portForwardingId: string,
): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.DELETE(
      '/vms/{vmId}/port-forwardings/{portForwardingId}',
      { params: { path: { vmId, portForwardingId } } },
    )
    if (!data) throw toApiError(error, '포트포워딩 삭제를 접수하지 못했어요.')
    return data
  })
}

export function fetchVmCampusIpRequests(vmId: string): Promise<CampusIpRequestView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/vms/{vmId}/campus-ip-requests', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, '캠퍼스 IP 신청 이력을 불러오지 못했어요.')
    return data
  })
}

export function createVmCampusIpRequest(
  vmId: string,
  body: CreateCampusIpRequest,
): Promise<CampusIpRequestView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/vms/{vmId}/campus-ip-requests', {
      params: { path: { vmId } },
      body,
    })
    if (!data) throw toApiError(error, '캠퍼스 IP 신청을 접수하지 못했어요.')
    return data
  })
}

/** REQUESTED 상태의 신청만 취소할 수 있다 (그 외 409, 멱등 아님 — 204). */
export function cancelVmCampusIpRequest(vmId: string, requestId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error, response } = await api.DELETE(
      '/vms/{vmId}/campus-ip-requests/{requestId}',
      { params: { path: { vmId, requestId } } },
    )
    if (!response.ok) throw toApiError(error, '캠퍼스 IP 신청을 취소하지 못했어요.')
  })
}

/* ─── admin: 릴레이·포트 매핑·캠퍼스 IP ─── */

export function fetchAdminRelays(): Promise<AdminRelayView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/relays')
    if (!data) throw toApiError(error, '릴레이 목록을 불러오지 못했어요.')
    return data
  })
}

/** 릴레이 동기화 토큰 발급 — 평문 토큰은 이 응답에서만 확인할 수 있다. */
export function issueAdminRelayToken(relayId: string): Promise<RelayTokenResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/relays/{relayId}/token', {
      params: { path: { relayId } },
    })
    if (!data) throw toApiError(error, '릴레이 토큰을 발급하지 못했어요.')
    return data
  })
}

export function fetchAdminPortMappings(params: {
  relayId?: string
  vmId?: string
  status?: PortMappingStatus
  page?: number
  size?: number
} = {}): Promise<AdminPortMappingPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/port-mappings', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '포트 매핑 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchPortForwardingSourcePolicy(
  vmId: string,
  portForwardingId: string,
): Promise<SourcePolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET(
      '/vms/{vmId}/port-forwardings/{portForwardingId}/source-policy',
      { params: { path: { vmId, portForwardingId } } },
    )
    if (!data) throw toApiError(error, '포트포워딩 출발지 정책을 불러오지 못했어요.')
    return data
  })
}

export function updatePortForwardingSourcePolicy(
  vmId: string,
  portForwardingId: string,
  body: UpdateSourcePolicyRequest,
): Promise<SourcePolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT(
      '/vms/{vmId}/port-forwardings/{portForwardingId}/source-policy',
      { params: { path: { vmId, portForwardingId } }, body },
    )
    if (!data) throw toApiError(error, '포트포워딩 출발지 정책을 저장하지 못했어요.')
    return data
  })
}

export function fetchAdminPortMappingSourcePolicy(mappingId: string): Promise<SourcePolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/port-mappings/{mappingId}/source-policy', {
      params: { path: { mappingId } },
    })
    if (!data) throw toApiError(error, '포트 매핑 출발지 정책을 불러오지 못했어요.')
    return data
  })
}

export function updateAdminPortMappingSourcePolicy(
  mappingId: string,
  body: UpdateSourcePolicyRequest,
): Promise<SourcePolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/admin/port-mappings/{mappingId}/source-policy', {
      params: { path: { mappingId } }, body,
    })
    if (!data) throw toApiError(error, '포트 매핑 출발지 정책을 저장하지 못했어요.')
    return data
  })
}

/** 매핑 정지 — 갱신된 매핑(정지 사유 포함)을 돌려받는다. 릴레이 반영은 비동기. */
export function suspendAdminPortMapping(
  mappingId: string,
  reason: string,
): Promise<AdminPortMappingView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/port-mappings/{mappingId}/suspend', {
      params: { path: { mappingId } },
      body: { reason },
    })
    if (!data) throw toApiError(error, '포트 매핑을 정지하지 못했어요.')
    return data
  })
}

export function unsuspendAdminPortMapping(
  mappingId: string,
): Promise<AdminPortMappingView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST(
      '/admin/port-mappings/{mappingId}/unsuspend',
      { params: { path: { mappingId } } },
    )
    if (!data) throw toApiError(error, '포트 매핑 정지를 해제하지 못했어요.')
    return data
  })
}

export function deleteAdminPortMapping(mappingId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.DELETE('/admin/port-mappings/{mappingId}', {
      params: { path: { mappingId } },
    })
    if (!data) throw toApiError(error, '포트 매핑 삭제를 접수하지 못했어요.')
    return data
  })
}

/** 매핑별 연결 가드 조정 (SYS_ADMIN) — null = 기본값 복귀, 0 = 해당 가드 해제. */
export function updateAdminPortMappingGuards(
  mappingId: string,
  body: UpdatePortMappingGuardsRequest,
): Promise<AdminPortMappingView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/port-mappings/{mappingId}/guards', {
      params: { path: { mappingId } },
      body,
    })
    if (!data) throw toApiError(error, '연결 가드를 조정하지 못했어요.')
    return data
  })
}

export function fetchAdminCampusIpRequests(params: {
  status?: CampusIpRequestStatus
  vmId?: string
  page?: number
  size?: number
} = {}): Promise<AdminCampusIpRequestPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/campus-ip-requests', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '캠퍼스 IP 신청 목록을 불러오지 못했어요.')
    return data
  })
}

export function updateAdminCampusIpRequestStatus(
  requestId: string,
  body: UpdateCampusIpRequestStatusRequest,
): Promise<AdminCampusIpRequestView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST(
      '/admin/campus-ip-requests/{requestId}/status',
      { params: { path: { requestId } }, body },
    )
    if (!data) throw toApiError(error, '신청 상태를 전환하지 못했어요.')
    return data
  })
}

/* ─── admin ─── */

export function fetchAdminNodes(): Promise<NodeSummary[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/nodes')
    if (!data) throw toApiError(error, '노드 현황을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminVms(params: {
  orgId?: string
  workspaceId?: string
  status?: VmStatus
  expiringInDays?: number
  expired?: boolean
  q?: string
  sort?: AdminVmSort
  page?: number
  size?: number
}): Promise<VmPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/vms', { params: { query: params } })
    if (!data) throw toApiError(error, 'VM 목록을 불러오지 못했어요.')
    return data
  })
}

/** VM 사용 기간 변경(만료 연장) — 동기 반영이라 갱신된 VM 상세를 돌려받는다. */
export function updateVmPeriod(
  vmId: string,
  body: VmPeriodUpdateRequest,
): Promise<VmDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/vms/{vmId}/period', {
      params: { path: { vmId } },
      body,
    })
    if (!data) throw toApiError(error, '사용 기간을 변경하지 못했어요.')
    return data
  })
}

export function scheduleVmDeletion(
  vmId: string,
  body: { scheduledFor: string; reason: string },
): Promise<VmDeletion> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/vms/{vmId}/schedule-delete', {
      params: { path: { vmId } },
      body,
    })
    if (!data) throw toApiError(error, '삭제 예약을 접수하지 못했어요.')
    return data
  })
}

export function cancelScheduledVmDeletion(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/vms/{vmId}/cancel-scheduled-delete', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, '접수된 삭제를 취소하지 못했어요.')
    return data
  })
}

export function forceDeleteVm(
  vmId: string,
  confirmName: string,
): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/vms/{vmId}/force-delete', {
      params: { path: { vmId } },
      body: { confirmName },
    })
    if (!data) throw toApiError(error, '강제 삭제를 접수하지 못했어요.')
    return data
  })
}

/* ─── admin: 도메인·라우트·인증서 ─── */

export function fetchAdminRoutes(params: {
  orgId?: string
  status?: RouteStatus
  page?: number
  size?: number
} = {}): Promise<AdminRoutePage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/routes', { params: { query: params } })
    if (!data) throw toApiError(error, '라우트 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminDomains(params: {
  workspaceId?: string
  orgId?: string
  kind?: DomainKind
  status?: DomainStatus
  page?: number
  size?: number
} = {}): Promise<AdminDomainPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/domains', { params: { query: params } })
    if (!data) throw toApiError(error, '도메인 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminDomain(domainId: string): Promise<AdminDomainView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/domains/{domainId}', { params: { path: { domainId } } })
    if (!data) throw toApiError(error, '도메인 상세를 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminRouteSourcePolicy(routeId: string): Promise<SourcePolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/routes/{routeId}/source-policy', {
      params: { path: { routeId } },
    })
    if (!data) throw toApiError(error, '라우트 출발지 정책을 불러오지 못했어요.')
    return data
  })
}

export function updateAdminRouteSourcePolicy(
  routeId: string,
  body: UpdateSourcePolicyRequest,
): Promise<SourcePolicyView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/admin/routes/{routeId}/source-policy', {
      params: { path: { routeId } }, body,
    })
    if (!data) throw toApiError(error, '라우트 출발지 정책을 저장하지 못했어요.')
    return data
  })
}

export function fetchAdminCertificates(params: {
  orgId?: string
  status?: CertificateStatus
  expiringInDays?: number
  page?: number
  size?: number
} = {}): Promise<AdminCertificatePage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/certificates', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '인증서 목록을 불러오지 못했어요.')
    return data
  })
}

export function resyncRoutes(): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/routes/resync')
    if (!data) throw toApiError(error, '라우트 재동기화를 접수하지 못했어요.')
    return data
  })
}

/* ─── 작업 큐 (SYS_ADMIN) ─── */

export function fetchAdminTasks(params: {
  status?: ProvisioningTaskStatus
  kind?: ProvisioningTaskKind
  vmId?: string
  page?: number
  size?: number
} = {}): Promise<AdminTaskPage> {
  return guardNetwork(async () => {
    // 계약 v0.9.0에서 status가 다중값(배열)이 됐다 — 화면은 아직 단일 선택이라
    // 여기서 배열로 감싼다 (다중 선택 UI가 생기면 시그니처를 배열로 올린다).
    const { status, ...rest } = params
    const { data, error } = await api.GET('/admin/tasks', {
      params: { query: { ...rest, status: status ? [status] : undefined } },
    })
    if (!data) throw toApiError(error, '작업 목록을 불러오지 못했어요.')
    return data
  })
}

export function retryAdminTask(taskId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/tasks/{taskId}/retry', {
      params: { path: { taskId } },
    })
    if (!data) throw toApiError(error, '작업 재시도를 접수하지 못했어요.')
    return data
  })
}

/* ─── 운영 설정 (SYS_ADMIN) ─── */

export function fetchSettings(): Promise<SettingView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/settings')
    if (!data) throw toApiError(error, '운영 설정을 불러오지 못했어요.')
    return data
  })
}

export function updateSetting(key: string, value: unknown): Promise<SettingView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/admin/settings/{key}', {
      params: { path: { key } },
      body: { value },
    })
    if (!data) throw toApiError(error, '설정을 수정하지 못했어요.')
    return data
  })
}

/* ─── 대시보드 요약 ─── */

export function fetchAdminSummary(params: { orgId?: string } = {}): Promise<OrgDashboardSummary> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/summary', { params: { query: params } })
    if (!data) throw toApiError(error, '대시보드 요약을 불러오지 못했어요.')
    return data
  })
}

export function fetchSystemSummary(): Promise<SystemDashboardSummary> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/system-summary')
    if (!data) throw toApiError(error, '시스템 요약을 불러오지 못했어요.')
    return data
  })
}

/** 노드 사용량 시계열 (GET /admin/nodes/{nodeId}/metrics — 시스템 관리자 전용). */
export function fetchAdminNodeMetrics(
  nodeId: string,
  timeframe: MetricsTimeframe,
): Promise<NodeMetrics> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/nodes/{nodeId}/metrics', {
      params: { path: { nodeId }, query: { timeframe } },
    })
    if (!data) throw toApiError(error, '노드 사용량 데이터를 불러오지 못했어요.')
    return data
  })
}

/**
 * 할당 추이 (GET /admin/capacity-trend).
 * 기관 관리자는 자기 기관으로 고정되고, 시스템 관리자는 orgId를 지정하거나
 * 생략해 플랫폼 전체를 본다.
 */
export function fetchCapacityTrend(
  params: { days?: number; orgId?: string } = {},
): Promise<CapacityTrend> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/capacity-trend', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '할당 추이를 불러오지 못했어요.')
    return data
  })
}

/* ─── 알림 발송 로그·알림 보내기 ─── */

export function fetchMailDeliveries(params: {
  sourceKind?: string; status?: string; queueState?: string; event?: string; email?: string
  requestId?: string; announcementId?: string; orgId?: string; page?: number; size?: number
} = {}): Promise<MailDeliveryPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/mail-deliveries', { params: { query: params } })
    if (!data) throw toApiError(error, '메일 발송 이력을 불러오지 못했어요.')
    return data
  })
}

export function fetchMailDelivery(deliveryId: string): Promise<MailDeliveryDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/mail-deliveries/{deliveryId}', { params: { path: { deliveryId } } })
    if (!data) throw toApiError(error, '메일 발송 상세를 불러오지 못했어요.')
    return data
  })
}

export function resendMailDelivery(deliveryId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/mail-deliveries/{deliveryId}/resend', { params: { path: { deliveryId } } })
    if (!data) throw toApiError(error, '메일 재발송을 접수하지 못했어요.')
    return data
  })
}

export function fetchRequestMailSelection(requestId: string): Promise<RequestMailSelectionResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/requests/{requestId}/notification-selection', { params: { path: { requestId } } })
    if (!data) throw toApiError(error, '신청 알림 선정 기록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminNotifications(params: {
  status?: NotificationDeliveryStatus
  event?: string
  email?: string
  page?: number
  size?: number
} = {}): Promise<AdminNotificationPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/notifications', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '알림 발송 로그를 불러오지 못했어요.')
    return data
  })
}

export function resendAdminNotification(notificationId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/notifications/{notificationId}/resend', {
      params: { path: { notificationId } },
    })
    if (!data) throw toApiError(error, '알림 재발송을 접수하지 못했어요.')
    return data
  })
}

/** Moves a failed recipient of a bulk request back into the creation queue. */
export function retryRequestRecipient(requestId: string, recipientId: string): Promise<RequestDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/requests/{requestId}/recipients/{recipientId}/retry', {
      params: { path: { requestId, recipientId } },
    })
    if (!data) throw toApiError(error, '다시 시도하지 못했어요.')
    return data
  })
}

export function fetchAdminWorkspaces(
  params: { orgId?: string; all?: boolean } = {},
): Promise<AdminWorkspaceOption[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/workspaces', { params: { query: params } })
    if (!data) throw toApiError(error, '워크스페이스 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminWorkspace(workspaceId: string): Promise<AdminWorkspaceDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/workspaces/{workspaceId}', {
      params: { path: { workspaceId } },
    })
    if (!data) throw toApiError(error, '워크스페이스 정보를 불러오지 못했어요.')
    return data
  })
}

export function fetchAnnouncements(params: {
  page?: number
  size?: number
} = {}): Promise<AnnouncementPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/announcements', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '발송한 알림 목록을 불러오지 못했어요.')
    return data
  })
}

export function createAnnouncement(
  body: AnnouncementCreateRequest,
): Promise<AnnouncementView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/announcements', { body })
    if (!data) throw toApiError(error, '알림을 발송하지 못했어요.')
    return data
  })
}

export function previewAnnouncement(body: AnnouncementCreateRequest): Promise<AnnouncementPreview> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/announcements/preview', { body })
    if (!data) throw toApiError(error, '알림 발송 대상을 확인하지 못했어요.')
    return data
  })
}

export function fetchAnnouncement(announcementId: string): Promise<AnnouncementDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/announcements/{announcementId}', { params: { path: { announcementId } } })
    if (!data) throw toApiError(error, '발송건을 불러오지 못했어요.')
    return data
  })
}

/* ─── 드리프트·IP 할당 (SYS_ADMIN) ─── */

export function fetchDriftFindings(params: {
  status?: DriftFindingStatus
  kind?: Schemas['DriftFindingKind']
  page?: number
  size?: number
} = {}): Promise<DriftFindingPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/drift-findings', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, '드리프트 목록을 불러오지 못했어요.')
    return data
  })
}

export function resolveDriftFinding(
  findingId: string,
  note?: string,
): Promise<DriftFindingView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/drift-findings/{findingId}/resolve', {
      params: { path: { findingId } },
      body: note ? { note } : {},
    })
    if (!data) throw toApiError(error, '드리프트를 해결 처리하지 못했어요.')
    return data
  })
}

export function fetchIpAllocations(params: {
  poolId?: string
  status?: IpAllocationStatus
  page?: number
  size?: number
} = {}): Promise<IpAllocationPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/ip-allocations', {
      params: { query: params },
    })
    if (!data) throw toApiError(error, 'IP 할당 현황을 불러오지 못했어요.')
    return data
  })
}

/* ─── 감사 로그·내 활동 ─── */

export function fetchAuditLogs(params: {
  actorEmail?: string
  action?: string
  targetType?: string
  targetId?: string
  targetOrgId?: string
  from?: string
  to?: string
  orgId?: string
  page?: number
  size?: number
} = {}): Promise<AuditLogPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/audit', { params: { query: params } })
    if (!data) throw toApiError(error, '감사 로그를 불러오지 못했어요.')
    return data
  })
}

/** Keyset reading of the audit log: same filters as {@link fetchAuditLogs}, no total count. */
export function fetchAuditLogsByCursor(params: {
  actorEmail?: string
  action?: string
  targetType?: string
  targetId?: string
  targetOrgId?: string
  from?: string
  to?: string
  orgId?: string
  cursor?: string
  size?: number
} = {}): Promise<AuditLogCursorPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/audit/cursor', { params: { query: params } })
    if (!data) throw toApiError(error, '감사 로그를 불러오지 못했어요.')
    return data
  })
}

export function fetchMyActivity(params: {
  action?: string
  from?: string
  to?: string
  page?: number
  size?: number
} = {}): Promise<ActivityPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/me/activity', { params: { query: params } })
    if (!data) throw toApiError(error, '활동 이력을 불러오지 못했어요.')
    return data
  })
}

/* ─── 알림 ─── */

export function fetchNotifications(params: {
  unreadOnly?: boolean
  page?: number
  size?: number
} = {}): Promise<NotificationPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/notifications', { params: { query: params } })
    if (!data) throw toApiError(error, '알림 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchUnreadCount(): Promise<UnreadCountResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/notifications/unread-count')
    if (!data) throw toApiError(error, '읽지 않은 알림 수를 불러오지 못했어요.')
    return data
  })
}

export function markNotificationRead(notificationId: string): Promise<NotificationView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/notifications/{notificationId}/read', {
      params: { path: { notificationId } },
    })
    if (!data) throw toApiError(error, '알림을 읽음 처리하지 못했어요.')
    return data
  })
}

export function markAllNotificationsRead(): Promise<{ updatedCount: number }> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/notifications/read-all')
    if (!data) throw toApiError(error, '알림을 모두 읽음 처리하지 못했어요.')
    return data
  })
}

/** The personal flag is unknown until a successful current-reader response. */
export function fetchMyNotificationPreferences(signal?: AbortSignal): Promise<NotificationPreferences> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/me/notification-preferences', { signal })
    if (!data) throw toApiError(error, '메일 설정을 불러오지 못했어요.')
    if (typeof data.usageMailEnabled !== 'boolean') throw new ApiError(null, '메일 설정 응답을 확인하지 못했어요.')
    return data
  })
}

export function updateMyNotificationPreferences(body: UpdateNotificationPreferences): Promise<NotificationPreferences> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/me/notification-preferences', { body })
    if (!data) throw toApiError(error, '메일 설정을 저장하지 못했어요.')
    if (typeof data.usageMailEnabled !== 'boolean') throw new ApiError(null, '메일 설정 응답을 확인하지 못했어요.')
    return data
  })
}

/* ─── 계정 수명주기 ─── */

export function changeMyPassword(body: {
  currentPassword: string
  newPassword: string
}): Promise<AuthTokenResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/me/password', { body })
    if (!data) throw toApiError(error, '비밀번호를 변경하지 못했어요.')
    return data
  })
}

// 비밀번호가 없는 계정의 최초 설정은 여기에 없다. 물을 현재 비밀번호가 없어 세션만으로
// 비밀번호를 심을 수 있게 되므로 서버가 엔드포인트를 폐지했고, 그런 계정은
// `requestPasswordReset` 이 보내는 메일로 설정한다.

export function withdrawMyAccount(body: {
  password: string
  totpCode?: string
  recoveryCode?: string
}): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/me/withdraw', { body })
    if (!data) throw toApiError(error, '회원 탈퇴를 처리하지 못했어요.')
    return data
  })
}

/* ─── 2FA ─── */

export function beginMfaSetup(password: string): Promise<MfaSetupResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/me/mfa/totp', { body: { password } })
    if (!data) throw toApiError(error, '2단계 인증 등록을 시작하지 못했어요.')
    return data
  })
}

export function activateMfa(code: string): Promise<MfaRecoveryCodesResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/me/mfa/totp/activate', { body: { code } })
    if (!data) throw toApiError(error, '2단계 인증을 활성화하지 못했어요.')
    return data
  })
}

export function disableMfa(body: {
  password: string
  code?: string
  recoveryCode?: string
}): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/me/mfa/disable', { body })
    if (!data) throw toApiError(error, '2단계 인증을 해제하지 못했어요.')
    return data
  })
}

export function regenerateRecoveryCodes(body: {
  password: string
  code: string
}): Promise<MfaRecoveryCodesResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/me/mfa/recovery-codes', { body })
    if (!data) throw toApiError(error, '복구 코드를 재발급하지 못했어요.')
    return data
  })
}

export function resetUserMfa(userId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/users/{userId}/mfa-reset', {
      params: { path: { userId } },
    })
    if (!data) throw toApiError(error, '2단계 인증을 초기화하지 못했어요.')
    return data
  })
}

/* ─── 프로필 카탈로그 ─── */

export type ProfileOptionsResponse = Schemas['ProfileOptionsResponse']
export type PositionView = Schemas['PositionView']
export type DepartmentView = Schemas['DepartmentView']

/**
 * 직책과 소속 카탈로그. 계정이 생기기 전에도 읽으므로 무인증이다.
 * 직책마다 `requiresStudentNo`가 함께 오므로 학번 필드를 띄울지는 그 값만 보면 된다.
 * 여기서 코드로 다시 유도하면 서버가 집행하는 규칙의 두 번째 사본이 생긴다.
 */
export function fetchProfileOptions(): Promise<ProfileOptionsResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/meta/profile-options')
    if (!data) throw toApiError(error, '직책과 소속 목록을 불러오지 못했어요.')
    return data
  })
}

export function updateMyProfile(
  body: Schemas['UpdateProfileRequest'],
): Promise<Schemas['UserProfileResponse']> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/me/profile', { body })
    if (!data) throw toApiError(error, '프로필을 저장하지 못했어요.')
    return data
  })
}

/* ─── 연동 계정 ─── */

export type LinkedIdentity = Schemas['LinkedIdentity']

/** 외부 로그인 연동 해제. */
export function unlinkIdentity(provider: Schemas['IdentityProvider']): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.DELETE('/me/identities/{provider}', {
      params: { path: { provider } },
    })
    if (error) throw toApiError(error, '연동을 해제하지 못했어요.')
  })
}

/* ─── 약관·동의 ─── */

export function fetchCurrentTerms(): Promise<TermsVersionView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/meta/terms')
    if (!data) throw toApiError(error, '동의할 문서를 불러오지 못했어요.')
    return data
  })
}

export function fetchTermsDocument(docType: TermsDocType): Promise<TermsDocumentView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/meta/terms/{docType}', {
      params: { path: { docType } },
    })
    if (!data) throw toApiError(error, '문서를 불러오지 못했어요.')
    return data
  })
}

export function fetchMyConsents(): Promise<ConsentView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/me/consents')
    if (!data) throw toApiError(error, '동의 이력을 불러오지 못했어요.')
    return data
  })
}

export function acceptConsents(consents: ConsentInput[]): Promise<ConsentView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/me/consents', { body: { consents } })
    if (!data) throw toApiError(error, '동의 내용을 저장하지 못했어요.')
    return data
  })
}

export function requestPasswordReset(email: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/auth/password-reset', { body: { email } })
    if (!data) throw toApiError(error, '비밀번호 재설정 요청을 처리하지 못했어요.')
    return data
  })
}

export function confirmPasswordReset(body: {
  token: string
  newPassword: string
}): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/auth/password-reset/confirm', { body })
    if (!data) throw toApiError(error, '비밀번호를 변경하지 못했어요.')
    return data
  })
}

export function fetchAdminUsers(params: {
  q?: string
  status?: UserStatus
  role?: UserRole
  orgId?: string
  sort?: AdminUserSort
  page?: number
  size?: number
}): Promise<UserAdminPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/users', { params: { query: params } })
    if (!data) throw toApiError(error, '사용자 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminUser(userId: string): Promise<UserAdminDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/users/{userId}', {
      params: { path: { userId } },
    })
    if (!data) throw toApiError(error, '사용자 정보를 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminOsImages(): Promise<AdminOsImage[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/os-images')
    if (!data) throw toApiError(error, 'OS 이미지 목록을 불러오지 못했어요.')
    return data
  })
}

export function updateAdminOsImage(
  imageId: string,
  body: { status: CatalogStatus },
): Promise<AdminOsImage> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/os-images/{imageId}', {
      params: { path: { imageId } },
      body,
    })
    if (!data) throw toApiError(error, 'OS 이미지 상태를 변경하지 못했어요.')
    return data
  })
}

/** 관리자 목록은 은퇴한 것과 이미 지난 것까지 담는다. 그 비대칭이 이 화면의 쓸모다. */
export function fetchAdminRequestPeriods(): Promise<AdminRequestPeriod[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/request-periods')
    if (!data) throw toApiError(error, '사용 기간 목록을 불러오지 못했어요.')
    return data
  })
}

export function createAdminRequestPeriod(
  body: CreateRequestPeriod,
): Promise<AdminRequestPeriod> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/request-periods', { body })
    if (!data) throw toApiError(error, '사용 기간을 만들지 못했어요.')
    return data
  })
}

export function updateAdminRequestPeriod(
  periodId: string,
  body: UpdateRequestPeriod,
): Promise<AdminRequestPeriod> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/request-periods/{periodId}', {
      params: { path: { periodId } },
      body,
    })
    if (!data) throw toApiError(error, '사용 기간을 수정하지 못했어요.')
    return data
  })
}

/** 사양 인벤토리 (전 상태 — 공개 /vm-flavors와 달리 은퇴한 행 포함). */
export function fetchAdminVmFlavors(): Promise<VmFlavor[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/vm-flavors')
    if (!data) throw toApiError(error, '사양 목록을 불러오지 못했어요.')
    return data
  })
}

export function createAdminVmFlavor(body: CreateVmFlavor): Promise<VmFlavor> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/vm-flavors', { body })
    if (!data) throw toApiError(error, '사양을 만들지 못했어요.')
    return data
  })
}

export function updateAdminVmFlavor(
  flavorId: string,
  body: UpdateVmFlavor,
): Promise<VmFlavor> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/vm-flavors/{flavorId}', {
      params: { path: { flavorId } },
      body,
    })
    if (!data) throw toApiError(error, '사양을 수정하지 못했어요.')
    return data
  })
}

export function updateAdminNode(
  nodeId: string,
  body: { status: NodeSummary['status'] },
): Promise<NodeSummary> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/nodes/{nodeId}', {
      params: { path: { nodeId } },
      body,
    })
    if (!data) throw toApiError(error, '노드 상태를 변경하지 못했어요.')
    return data
  })
}

export function fetchAdminOrgs(): Promise<OrgDetail[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/orgs')
    if (!data) throw toApiError(error, '기관 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchSupportOrgs(): Promise<{ id: string; name: string; status: 'ACTIVE' | 'DISABLED' }[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/support-orgs')
    if (!data) throw toApiError(error, '지원 조회 기관 목록을 불러오지 못했어요.')
    return data
  })
}

export function createOrg(body: {
  name: string
  description: string | null
}): Promise<OrgDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/orgs', { body })
    if (!data) throw toApiError(error, '기관을 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
    return data
  })
}

export function updateOrg(
  orgId: string,
  body: { name?: string; description?: string | null; status?: OrgStatus; hidden?: boolean },
): Promise<OrgDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/orgs/{orgId}', {
      params: { path: { orgId } },
      body,
    })
    if (!data) throw toApiError(error, '기관 정보를 수정하지 못했어요.')
    return data
  })
}

export function forceReleaseDomain(domainId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/domains/{domainId}/force-release', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '도메인을 강제 해제하지 못했어요.')
    return data
  })
}

/**
 * 루트 도메인과 그 승인 정책.
 *
 * 기관으로 좁히지 않는다. 루트는 몇 개 되지 않고, 어느 기관이 어느 루트를
 * 가졌는지는 관리자에게 가려야 할 사실이 아니다 — 바꿀 수 있는 것은 자기 기관의
 * 루트뿐이고 그 판정은 서버가 한다.
 */
export function fetchAdminDomainRoots(): Promise<AdminDomainRootView[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/domain-roots')
    if (!data) throw toApiError(error, '루트 도메인 목록을 불러오지 못했어요.')
    return data
  })
}

export function updateAdminDomainRoot(
  rootDomain: string,
  body: Schemas['UpdateDomainRootRequest'],
): Promise<AdminDomainRootView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/domain-roots/{rootDomain}', {
      params: { path: { rootDomain } },
      body,
    })
    if (!data) throw toApiError(error, '승인 정책을 바꾸지 못했어요.')
    return data
  })
}

/** 이 이름이 지금 무엇을 가리키는지 — 관리자에게는 읽기 전용이다. */
export function fetchAdminDomainRecords(domainId: string): Promise<DnsRecordSet[]> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/domains/{domainId}/records', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '레코드를 불러오지 못했어요.')
    return data
  })
}

export function updateAdminDomainRenewal(
  domainId: string,
  body: Schemas['UpdateDomainRenewalRequest'],
): Promise<AdminDomainView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/domains/{domainId}/renewal', {
      params: { path: { domainId } },
      body,
    })
    if (!data) throw toApiError(error, '사용 기한을 바꾸지 못했어요.')
    return data
  })
}

export function verifyAdminDomain(domainId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/domains/{domainId}/verify', {
      params: { path: { domainId } },
    })
    if (!data) throw toApiError(error, '재검증을 접수하지 못했어요.')
    return data
  })
}

export function applyAdminRoute(routeId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/routes/{routeId}/apply', {
      params: { path: { routeId } },
    })
    if (!data) throw toApiError(error, '라우트 재적용을 접수하지 못했어요.')
    return data
  })
}

export function fetchAdminVm(vmId: string): Promise<VmDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/vms/{vmId}', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 정보를 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminVmEvents(
  vmId: string,
  params: { page?: number; size?: number } = {},
): Promise<VmEventPage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/vms/{vmId}/events', {
      params: { path: { vmId }, query: params },
    })
    if (!data) throw toApiError(error, 'VM 이벤트를 불러오지 못했어요.')
    return data
  })
}

export function adminStartVm(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/vms/{vmId}/start', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 시작 요청을 접수하지 못했어요.')
    return data
  })
}

export function adminShutdownVm(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/vms/{vmId}/shutdown', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 종료 요청을 접수하지 못했어요.')
    return data
  })
}

export function adminRebootVm(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/vms/{vmId}/reboot', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 재부팅 요청을 접수하지 못했어요.')
    return data
  })
}

export function adminForceStopVm(vmId: string): Promise<MessageResponse> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/vms/{vmId}/force-stop', {
      params: { path: { vmId } },
    })
    if (!data) throw toApiError(error, 'VM 강제 종료 요청을 접수하지 못했어요.')
    return data
  })
}

export function updateVmGatewayBlock(
  vmId: string,
  body: { blocked: boolean; reason?: string },
): Promise<VmDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/vms/{vmId}/gateway-block', {
      params: { path: { vmId } },
      body,
    })
    if (!data) throw toApiError(error, '차단 상태를 변경하지 못했어요.')
    return data
  })
}

export function updateUserRole(
  userId: string,
  body: { role: AdminGlobalRole },
): Promise<UserSummary> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/users/{userId}', {
      params: { path: { userId } },
      body,
    })
    if (!data) throw toApiError(error, '사용자 역할을 변경하지 못했어요.')
    return data
  })
}

/**
 * 다른 계정의 직책·학번·소속 정정. SYS_ADMIN 전용이다.
 *
 * 본인은 이 세 값을 한 번만 쓸 수 있으므로(`PUT /me/profile`이 422로 거절), 그 뒤의
 * 변경은 이 경로가 맡는다. 본인 경로와 달리 **명시적 null 로 값을 비울 수 있다** —
 * 애초에 들어가면 안 됐던 값은 교체가 아니라 제거가 필요하다.
 */
export function updateUserProfile(
  userId: string,
  body: Schemas['AdminUpdateProfileRequest'],
): Promise<UserAdminDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/users/{userId}/profile', {
      params: { path: { userId } },
      body,
    })
    if (!data) throw toApiError(error, '프로필을 정정하지 못했어요.')
    return data
  })
}

/** 한 기관에서의 역할 부여 또는 변경. 다른 기관에서 가진 역할은 건드리지 않는다. */
export function grantOrgRole(
  userId: string,
  orgId: string,
  permission: Schemas['InstitutionPermissionInput'],
  expectedRevision: number,
): Promise<UserSummary> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/admin/users/{userId}/org-roles/{orgId}', {
      params: { path: { userId, orgId } },
      body: { permission, expectedRevision },
    })
    if (!data) throw toApiError(error, '기관 역할을 부여하지 못했어요.')
    return data
  })
}

/**
 * Marks or clears an account as one of an org's request-mail recipients.
 * Unlike the role grant it may target the caller; only approving roles
 * (ORG_ADMIN, ORG_MANAGER) may turn it on.
 */
export function updateOrgRequestMail(
  userId: string,
  orgId: string,
  enabled: boolean,
  expectedRevision: number,
): Promise<Schemas['ManagedOrgResponse']> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT(
      '/admin/users/{userId}/org-roles/{orgId}/request-mail',
      {
        params: { path: { userId, orgId } },
        body: { enabled, expectedRevision },
      },
    )
    if (!data) throw toApiError(error, '신청 접수 메일 설정을 바꾸지 못했어요.')
    return data
  })
}

/** 한 기관에서의 역할 회수. 마지막 기관이었다면 계정은 일반 사용자가 된다. */
export function revokeOrgRole(userId: string, orgId: string, expectedRevision: number, expectedPermissionRevision: number): Promise<UserSummary> {
  return guardNetwork(async () => {
    const { data, error } = await api.DELETE('/admin/users/{userId}/org-roles/{orgId}', {
      params: { path: { userId, orgId }, query: { expectedRevision, expectedPermissionRevision } },
    })
    if (!data) throw toApiError(error, '기관 역할을 회수하지 못했어요.')
    return data
  })
}

export function fetchOrgOperations(orgId: string, requesterId?: string): Promise<OrgOperations> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/orgs/{orgId}/operations', {
      params: { path: { orgId }, query: { requesterId } },
    })
    if (!data) throw toApiError(error, '기관 운영 설정을 불러오지 못했어요.')
    return data
  })
}

export function previewOrgOperations(orgId: string, body: SaveOrgOperations): Promise<OrgOperationsPreview> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/orgs/{orgId}/operations/preview', {
      params: { path: { orgId } }, body,
    })
    if (!data) throw toApiError(error, '기관 운영 변경안을 확인하지 못했어요.')
    return data
  })
}

export function saveOrgOperations(orgId: string, body: SaveOrgOperations): Promise<OrgOperations> {
  return guardNetwork(async () => {
    const { data, error } = await api.PUT('/admin/orgs/{orgId}/operations', {
      params: { path: { orgId } }, body,
    })
    if (!data) throw toApiError(error, '기관 운영 설정을 저장하지 못했어요.')
    return data
  })
}

export function disableUser(userId: string, reason: string): Promise<UserAdminDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/users/{userId}/disable', {
      params: { path: { userId } },
      body: { reason },
    })
    if (!data) throw toApiError(error, '사용자를 비활성화하지 못했어요.')
    return data
  })
}

export function enableUser(userId: string): Promise<UserAdminDetail> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/users/{userId}/enable', {
      params: { path: { userId } },
    })
    if (!data) throw toApiError(error, '사용자를 활성화하지 못했어요.')
    return data
  })
}

/**
 * 구글 인가 왕복을 연다.
 *
 * 주소 파라미터를 받지 않는다. 서버가 `login_hint` 를 거절하므로 여기서 실을 것도 없고,
 * 없는 편이 이 경로가 주소 존재 여부를 답하지 않는다는 사실을 코드로 남긴다.
 */
export function startGoogleOauth(
  body: components['schemas']['OauthStartRequest'],
): Promise<components['schemas']['OauthStartResponse']> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/auth/oauth/google/start', { body })
    if (!data) throw toApiError(error, '구글 로그인을 시작하지 못했어요.')
    return data
  })
}

/* ─── 공지사항 ─── */

export type NoticeView = Schemas['NoticeView']
export type NoticeImageView = Schemas['NoticeImageView']
export type NoticePage = Schemas['PageResponseNoticeView']
export type AdminNoticeView = Schemas['AdminNoticeView']
export type AdminNoticePage = Schemas['PageResponseAdminNoticeView']
export type NoticeCreateRequest = Schemas['NoticeCreateRequest']
export type NoticeUpdateRequest = Schemas['NoticeUpdateRequest']

/** Active notices retain server visibility; popup=true only narrows that result. */
export function fetchNotices(params: { page?: number; size?: number; popup?: boolean }): Promise<NoticePage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/notices', { params: { query: params } })
    if (!data) throw toApiError(error, '공지사항을 불러오지 못했어요.')
    return data
  })
}

export function fetchNotice(noticeId: string): Promise<NoticeView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/notices/{noticeId}', {
      params: { path: { noticeId } },
    })
    if (!data) throw toApiError(error, '공지사항을 불러오지 못했어요.')
    return data
  })
}

/** 관리 목록 — 게시 전·만료분까지 포함하고, 각 행이 지금 게시 중인지(active)를 함께 싣는다. */
export function fetchAdminNotices(params: {
  page?: number
  size?: number
}): Promise<AdminNoticePage> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/notices', { params: { query: params } })
    if (!data) throw toApiError(error, '공지사항 목록을 불러오지 못했어요.')
    return data
  })
}

export function fetchAdminNotice(noticeId: string): Promise<AdminNoticeView> {
  return guardNetwork(async () => {
    const { data, error } = await api.GET('/admin/notices/{noticeId}', { params: { path: { noticeId } } })
    if (!data) throw toApiError(error, '관리 공지 상세를 불러오지 못했어요.')
    return data
  })
}

export function createAdminNotice(body: NoticeCreateRequest): Promise<AdminNoticeView> {
  return guardNetwork(async () => {
    const { data, error } = await api.POST('/admin/notices', { body })
    if (!data) throw toApiError(error, '공지사항을 등록하지 못했어요.')
    return data
  })
}

export function updateAdminNotice(
  noticeId: string,
  body: NoticeUpdateRequest,
): Promise<AdminNoticeView> {
  return guardNetwork(async () => {
    const { data, error } = await api.PATCH('/admin/notices/{noticeId}', {
      params: { path: { noticeId } },
      body,
    })
    if (!data) throw toApiError(error, '공지사항을 수정하지 못했어요.')
    return data
  })
}

export function deleteAdminNotice(noticeId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.DELETE('/admin/notices/{noticeId}', {
      params: { path: { noticeId } },
    })
    if (error) throw toApiError(error, '공지사항을 삭제하지 못했어요.')
  })
}

/**
 * 첨부 이미지 업로드 — 콘솔에서 유일한 multipart 호출.
 *
 * 생성 타입은 multipart 본문을 필드 객체로 적지만(binary는 문자열로 내려온다)
 * 실제로 보내야 하는 것은 `FormData`다. 본문을 그대로 통과시키는 직렬화기를 주면
 * openapi-fetch가 Content-Type을 비워 두고, 브라우저가 boundary와 함께 붙인다.
 */
export function uploadAdminNoticeImage(
  noticeId: string,
  file: File,
): Promise<NoticeImageView> {
  return guardNetwork(async () => {
    const form = new FormData()
    form.append('file', file)
    const { data, error } = await api.POST('/admin/notices/{noticeId}/images', {
      params: { path: { noticeId } },
      body: form as never,
      bodySerializer: (body: unknown) => body as FormData,
    })
    if (!data) throw toApiError(error, '이미지를 업로드하지 못했어요.')
    return data
  })
}

export function deleteAdminNoticeImage(noticeId: string, imageId: string): Promise<void> {
  return guardNetwork(async () => {
    const { error } = await api.DELETE('/admin/notices/{noticeId}/images/{imageId}', {
      params: { path: { noticeId, imageId } },
    })
    if (error) throw toApiError(error, '이미지를 삭제하지 못했어요.')
  })
}
