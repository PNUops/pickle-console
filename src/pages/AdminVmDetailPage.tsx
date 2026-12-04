import { AdminResourceAccessLink } from '../components/resource/AdminResourceAccessLink'
import { requestReaderKey } from '../api/request-review'
import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  adminForceStopVm,
  adminRebootVm,
  adminShutdownVm,
  adminStartVm,
  fetchAdminVm,
  fetchAdminVmEvents,
  type MessageResponse,
  type VmDetail,
  type VmEvent,
} from '../api/queries'
import { VmGpuCard } from '../components/gpu/VmGpuCard'
import { toApiError } from '../api/problem'
import { useAuth } from '../auth/auth-context'
import { canReadSupportMetadata, isSysAdminOnly } from '../auth/permissions'
import { canQueryWork, canUseRowWork, projectionAvailable, SYS_ADMIN, SYS_OPERATORS, SYS_READERS } from '../auth/institution-authority'
import { AdminVmDeletionSections } from '../components/admin-vm/AdminVmDeletionSections'
import { AdminVmOperations } from '../components/admin-vm/AdminVmOperations'
import { ExtendVmPeriodModal } from '../components/ExtendVmPeriodModal'
import { VmGatewayBlockSection } from '../components/VmGatewayBlockSection'
import { VmNetworkPolicyPanel } from '../components/network-policy/VmNetworkPolicyPanel'
import {
  Alert,
  Badge,
  Button,
  Card,
  Modal,
  Pagination,
  Spinner,
  SplitButton,
  Table,
  TabPanel,
  Tabs,
  TBody,
  TD,
  TH,
  THead,
  TR,
  VmStatusBadge,
} from '../components/ui'
import { formatDateTime, formatSpec } from '../lib/format'
import { isUuid } from '../lib/validation'
import { VM_EVENT_LABELS, vmEventActorLabel, type VmEventType } from '../lib/status'
import { adminPaths } from '../lib/paths'
import { useAdminScope } from '../lib/use-admin-scope'
import { vmNetworkPolicyEnabled } from '../lib/vm-network-policy'
import { requestDetailReturn, withListReturn } from '../lib/list-url'
import { WorkspaceSourceReturnLink } from '../components/workspace/WorkspaceSourceReturnLink'
import { vmListReturn } from '../lib/vm-list-return'
import { clearStoredSelection } from '../lib/bulk-selection'

const TABS = [
  { id: 'overview', label: '개요' },
  { id: 'operations', label: '운영 상태' },
  { id: 'network-policy', label: '통신 정책' },
  { id: 'events', label: '이벤트' },
]

/**
 * 관리자 VM 상세 — 다탭(개요·이벤트) 상세라 드로어 대신 별도 라우트.
 * 전원 개입과 기간 연장은 운영 역할만(기관 계층은 자기가 운영하는 기관의 VM
 * 한정 — 서버 강제), 열람 역할은 조회만, 차단 토글은 SYS_ADMIN.
 */
export function AdminVmDetailPage() {
  const { vmId } = useParams()
  const { user } = useAuth()
  const { activeOrgId } = useAdminScope()
  return <AdminVmDetailPageContent key={`${vmId ?? 'none'}:${activeOrgId ?? 'all'}:${requestReaderKey(user)}`} />
}

function AdminVmDetailPageContent() {
  const { activeOrgId } = useAdminScope()
  const { vmId: vmIdParam } = useParams()
  const vmId = vmIdParam?.toLowerCase() ?? ''
  const idValid = isUuid(vmId)
  const { user } = useAuth()
  const location = useLocation()
  const listReturn = vmListReturn(location.state?.vmList, requestReaderKey(user), activeOrgId, !!user && canReadSupportMetadata(user.role))
  const isSysAdmin = !!user && isSysAdminOnly(user.role)
  const policyEnabled = vmNetworkPolicyEnabled()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab')
  const [message, setMessage] = useState<string | null>(null)

  const detail = useQuery({
    queryKey: ['admin', 'vms', 'detail', vmId, { orgId: activeOrgId ?? null, reader: requestReaderKey(user) }],
    queryFn: () => fetchAdminVm(vmId),
    enabled: idValid,
  })

  const canReadPolicy = canUseRowWork(user, detail.data, 'vm.network-policy.read', SYS_READERS)
    || canUseRowWork(user, detail.data, 'vm.network-policy.write', SYS_OPERATORS)
  const canReadSystemDetails = !!user && SYS_READERS.includes(user.role)
  const canReadDomains = canQueryWork(user, ['vm.publication.read', 'vm.metadata.support.read'],
    { orgId: activeOrgId, workspaceId: detail.data?.workspaceId }, SYS_READERS)
  const tabs = TABS.filter((tab) => (tab.id !== 'network-policy' || policyEnabled && canReadPolicy)
    && (tab.id !== 'operations' || canReadSystemDetails || canReadDomains)
    && (tab.id !== 'events' || canUseRowWork(user, detail.data, 'vm.metadata.read', SYS_READERS)
      || canUseRowWork(user, detail.data, 'vm.metadata.support.read', SYS_READERS)))
  const activeTab = tabs.some((tab) => tab.id === rawTab) ? rawTab! : 'overview'

  if (!idValid) {
    return <Alert variant="danger">VM 주소가 올바르지 않아요.</Alert>
  }
  if (detail.isPending) {
    return (
      <div className="flex justify-center py-12">
        <Spinner label="VM 상세 불러오는 중" />
      </div>
    )
  }
  if (detail.isError) {
    return <Alert variant="danger">{detail.error.message}</Alert>
  }

  const vm = detail.data
  if (vm.id !== vmId) return <Alert variant="danger">요청한 VM의 상세 정보를 확인하지 못했어요.</Alert>
  if (activeOrgId != null && vm.orgId !== activeOrgId) {
    return (
      <Alert variant="danger" title="선택한 관리 범위의 가상머신이 아니에요">
        <Link to={adminPaths.vms(activeOrgId)} className="font-medium underline">
          가상머신 목록으로 돌아가기
        </Link>
      </Alert>
    )
  }
  const canPower = canUseRowWork(user, vm, 'vm.power', SYS_OPERATORS)
  const canPeriod = canUseRowWork(user, vm, 'vm.period', SYS_OPERATORS)
  const canDelete = canUseRowWork(user, vm, 'vm.deletion.schedule', SYS_ADMIN)
  const metadataVisible = projectionAvailable(vm, 'metadataVisible')
  const proposedReturn = requestDetailReturn(searchParams.get('returnTo'), activeOrgId, !!user && canReadSupportMetadata(user.role))
  const returnedUrl = proposedReturn ? new URL(proposedReturn, 'https://pickle.invalid') : null
  const actualOrgId = vm.orgId && isUuid(vm.orgId) ? vm.orgId.toLowerCase() : undefined
  const returnedOrg = returnedUrl?.searchParams.get('org')
  const exactRequest = actualOrgId && returnedUrl?.pathname === `/admin/requests/${vm.requestId?.toLowerCase()}`
  const requestReturn = exactRequest && (returnedOrg === actualOrgId || !returnedOrg && !!user && canReadSupportMetadata(user.role))
    ? returnedOrg ? proposedReturn : withListReturn(adminPaths.requestDetail(vm.requestId!, actualOrgId), returnedUrl!.searchParams.get('returnTo')!) : null
  return (
    <div className="space-y-6">
      <div>
        <WorkspaceSourceReturnLink workspaceId={vm.workspaceId} admin />
        {requestReturn && <Link to={requestReturn} className="mb-2 block text-sm text-primary-700 hover:underline">← 신청 상세</Link>}
        <Link to={listReturn?.path ?? adminPaths.vms(activeOrgId)}
          state={listReturn ? { vmList: listReturn } : undefined}
          onClick={() => { if (location.state?.vmList != null && !listReturn) clearStoredSelection('vms') }}
          className="text-sm text-primary-700 hover:underline">
          ← VM 관리
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-neutral-900">{vm.displayName || vm.name}</h1>
          {vm.sshGatewayBlocked && <Badge variant="danger">SSH·터미널 차단됨</Badge>}
          <VmStatusBadge status={vm.status} />
          {(canUseRowWork(user, vm, 'vm.acl.support.read', SYS_READERS) || canUseRowWork(user, vm, 'vm.acl.support.manage', SYS_ADMIN)) && <AdminResourceAccessLink type="VM" resourceId={vm.id} orgId={vm.orgId} workspaceId={vm.workspaceId} />}
        </div>
        {vm.statusDetail && <p className="mt-1 text-sm text-neutral-500">{vm.statusDetail}</p>}
      </div>

      {message && <Alert variant="success">{message}</Alert>}

      <Tabs
        aria-label="VM 상세 탭"
        tabs={tabs}
        value={activeTab}
        onChange={(id) => {
          const next = new URLSearchParams(searchParams)
          if (id === 'overview') next.delete('tab')
          else next.set('tab', id)
          setSearchParams(next, { replace: true, state: location.state })
        }}
      />

      <TabPanel id="overview" active={activeTab === 'overview'} className="space-y-6">
        {!metadataVisible && <Alert>명령에 필요한 대상 정보만 보여 줘요. 전체 VM 정보를 보려면 별도 조회 업무가 필요해요.</Alert>}
        {metadataVisible && <Card className="p-5">
          <dl className="grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
            <Field label="이름" value={vm.name} />
            <Field label="호스트네임" value={vm.hostname} />
            <div>
              <dt className="text-neutral-500">워크스페이스</dt>
              <dd className="font-medium text-neutral-900">
                {vm.workspaceName}{' '}
                <Link
                  to={adminPaths.vms(activeOrgId, vm.workspaceId)}
                  className="text-sm font-normal text-primary-700 hover:underline"
                >
                  VM 보기
                </Link>
              </dd>
            </div>
            <Field label="기관" value={vm.orgName ?? '—'} />
            <Field label="사양" value={formatSpec(vm.vcpu, vm.memoryMb, vm.diskGb)} />
            <Field label="IP 주소" value={vm.ipAddress ?? '—'} />
            <Field label="게스트 계정" value={vm.sshUsername} />
            <Field
              label="사용 기간"
              value={`${vm.startDate ?? '—'} ~ ${vm.endDate ?? '—'}`}
            />
            <Field label="생성일" value={formatDateTime(vm.createdAt)} />
            <div><dt className="text-neutral-500">승인 신청</dt><dd className="font-medium text-neutral-900">
              {vm.requestId && isUuid(vm.requestId) ? <Link className="text-primary-700 hover:underline" to={adminPaths.requestDetail(vm.requestId, vm.orgId ?? undefined)}>정확한 신청 보기</Link> : '연결된 신청 기록 없음'}
            </dd></div>
          </dl>
        </Card>}

        {metadataVisible && <VmGpuCard gpu={vm.gpu} admin orgId={activeOrgId} />}
        {canPower && <PowerSection vm={vm} onDone={setMessage} />}
        {canPeriod &&
          vm.status !== 'DELETED' &&
          vm.status !== 'DELETING' &&
          vm.deletion == null && <PeriodSection vm={vm} onDone={setMessage} />}
        {isSysAdmin && vm.status !== 'DELETED' && (
          <VmGatewayBlockSection vm={vm} canManage onDone={setMessage} />
        )}
        <AdminVmDeletionSections vm={vm} canDelete={canDelete} canForceDelete={isSysAdmin} onDone={setMessage} />
      </TabPanel>

      {(canReadSystemDetails || canReadDomains) && <TabPanel id="operations" active={activeTab === 'operations'}>
        <AdminVmOperations vm={vm} orgId={activeOrgId} system={canReadSystemDetails} canReadDomains={canReadDomains} />
      </TabPanel>}

      {policyEnabled && canReadPolicy && (
        <TabPanel id="network-policy" active={activeTab === 'network-policy'} className="space-y-4">
          <VmNetworkPolicyPanel vmId={vm.id} canEdit={canUseRowWork(user, vm, 'vm.network-policy.write', SYS_OPERATORS)} surface="admin" />
        </TabPanel>
      )}

      <TabPanel id="events" active={activeTab === 'events'} className="space-y-4">
        <EventsSection vmId={vmId} />
      </TabPanel>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-neutral-500">{label}</dt>
      <dd className="font-medium text-neutral-900">{value ?? '제공되지 않음'}</dd>
    </div>
  )
}

/* ─── 전원 개입 (운영 역할만, 정지 보호 우회 — 서버 정책) ─── */

type PowerActionKey = 'start' | 'shutdown' | 'reboot' | 'forceStop'

const POWER_ACTIONS: {
  key: PowerActionKey
  label: string
  mutate: (vmId: string) => Promise<MessageResponse>
  enabledFor: (status: VmDetail['status']) => boolean
  /** A top-level button, or an item inside the shutdown button's menu. */
  placement: 'button' | 'menu'
  /** Variant of the confirm modal's action button. */
  variant: 'primary' | 'secondary' | 'danger'
  confirm: string
}[] = [
  {
    key: 'start',
    label: '시작',
    mutate: adminStartVm,
    enabledFor: (status) => status === 'STOPPED',
    placement: 'button',
    variant: 'primary',
    confirm: 'VM을 시작할까요? 만료된 VM은 먼저 기간을 연장해야 해요.',
  },
  {
    key: 'shutdown',
    label: '종료',
    mutate: adminShutdownVm,
    enabledFor: (status) => status === 'RUNNING',
    placement: 'button',
    variant: 'secondary',
    confirm: '정상 종료(ACPI)를 요청할까요? 중지 보호 설정이 켜져 있어도 요청할 수 있어요.',
  },
  {
    key: 'reboot',
    label: '재부팅',
    mutate: adminRebootVm,
    enabledFor: (status) => status === 'RUNNING',
    placement: 'button',
    variant: 'secondary',
    confirm: '재부팅을 요청할까요? 중지 보호 설정이 켜져 있어도 요청할 수 있어요.',
  },
  {
    key: 'forceStop',
    label: '강제 종료',
    mutate: adminForceStopVm,
    enabledFor: (status) => status === 'RUNNING' || status === 'REBOOTING',
    placement: 'menu',
    variant: 'danger',
    confirm:
      '전원을 강제로 차단할까요? 중지 보호 설정이 켜져 있어도 요청할 수 있고, 저장하지 않은 데이터는 유실될 수 있어요.',
  },
]

function PowerSection({
  vm,
  onDone,
}: {
  vm: VmDetail
  onDone: (message: string) => void
}) {
  const queryClient = useQueryClient()
  const [confirmTarget, setConfirmTarget] = useState<(typeof POWER_ACTIONS)[number] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const power = useMutation({
    mutationFn: (action: (typeof POWER_ACTIONS)[number]) => action.mutate(vm.id),
    onSuccess: async (data) => {
      setConfirmTarget(null)
      setError(null)
      onDone(data.message)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'vms'] })
    },
    onError: async (err) => {
      setConfirmTarget(null)
      setError(toApiError(err, '전원 요청을 접수하지 못했어요.').message)
      // 상태 불일치 409는 화면이 뒤처진 것일 수 있으니 상세를 다시 불러온다.
      await queryClient.invalidateQueries({ queryKey: ['admin', 'vms'] })
    },
  })

  const availableActions = POWER_ACTIONS.filter((action) => action.enabledFor(vm.status))
  const buttonActions = availableActions.filter((action) => action.placement === 'button')
  const menuActions = availableActions.filter((action) => action.placement === 'menu')
  const shutdown = POWER_ACTIONS.find((action) => action.key === 'shutdown')!
  // Same shape as the user's detail page: the shutdown split button also shows
  // when only a menu action is allowed (REBOOTING keeps force stop), with its
  // primary disabled, instead of a lone force-stop button.
  const controls =
    menuActions.length > 0 && !buttonActions.includes(shutdown)
      ? [shutdown, ...buttonActions]
      : buttonActions
  if (controls.length === 0) return null

  return (
    <section className="space-y-3 rounded-lg border border-neutral-200 p-4">
      <h3 className="text-sm font-semibold text-neutral-800">전원 제어 (관리자 개입)</h3>
      <p className="text-sm text-neutral-500">
        접수된 전원 요청은 감사 기록에 남아요.
      </p>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        {controls.map((action) =>
          action.key === 'shutdown' ? (
            <SplitButton
              key={action.key}
              label={action.label}
              variant="secondary"
              disabled={!action.enabledFor(vm.status)}
              onClick={() => setConfirmTarget(action)}
              menuLabel="종료 옵션"
              items={menuActions.map((item) => ({
                key: item.key,
                label: item.label,
                onSelect: () => setConfirmTarget(item),
                danger: item.variant === 'danger',
              }))}
            />
          ) : (
            <Button
              key={action.key}
              variant={action.variant}
              onClick={() => setConfirmTarget(action)}
            >
              {action.label}
            </Button>
          ),
        )}
      </div>
      <Modal
        open={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        title={`VM ${confirmTarget?.label ?? ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmTarget(null)}>
              돌아가기
            </Button>
            <Button
              variant={confirmTarget?.variant ?? 'primary'}
              loading={power.isPending}
              onClick={() => confirmTarget && power.mutate(confirmTarget)}
            >
              {confirmTarget?.label ?? ''}
            </Button>
          </>
        }
      >
        <p className="text-sm text-neutral-600">{confirmTarget?.confirm}</p>
      </Modal>
    </section>
  )
}

/* ─── 기간 연장 ─── */

function PeriodSection({
  vm,
  onDone,
}: {
  vm: VmDetail
  onDone: (message: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <section className="space-y-3 rounded-lg border border-neutral-200 p-4">
      <h3 className="text-sm font-semibold text-neutral-800">기간 연장</h3>
      <p className="text-sm text-neutral-500">
        만료로 중지된 VM은 기간을 연장한 뒤 다시 시작할 수 있어요.
      </p>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        기간 연장
      </Button>
      {open && (
        <ExtendVmPeriodModal
          key={vm.id}
          vm={vm}
          onClose={() => setOpen(false)}
          onDone={(text) => {
            setOpen(false)
            onDone(text)
          }}
        />
      )}
    </section>
  )
}

/* ─── 이벤트 이력 ─── */

const EVENTS_PAGE_SIZE = 20

/**
 * 관리자 화면의 수행자 한 칸. 사용자 화면과 달리 관리자 개입도 이름이 채워져
 * 오므로(누가 개입했는지는 관리자가 알아야 한다) 이름을 그대로 쓰고, 개입임을
 * 배지로 구분한다.
 *
 * 이름이 비어서 오는 경우가 있다. 감사 로그가 열리지 않는 역할(기관 열람자)에는
 * 서버가 관리자 행의 신원을 비우고, 수행 화면이 기록되기 전 행도 마찬가지다.
 * 그때는 사용자 화면과 같은 표기만 쓴다 — 이름 자리에 "사용자"를 채우고 배지를
 * 붙이면 "사용자 [관리자]"라는 없는 사람이 생긴다.
 */
function AdminEventActor({ event }: { event: VmEvent }) {
  if (event.actorKind === 'SYSTEM') return <span className="text-neutral-500">시스템</span>
  if (event.actorName == null) {
    return <span className="text-neutral-500">{vmEventActorLabel(event)}</span>
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      {event.actorName}
      {event.actorKind === 'ADMIN' && <Badge variant="warning">관리자</Badge>}
      {/* 이름은 알지만 어느 화면인지 모르는 행. 배지 없이 이름만 두면 동료가
          한 일과 화면상 구별이 안 되고, 그러면 서버가 거부한 추측을 화면이
          대신하게 된다. */}
      {event.actorKind === 'UNKNOWN' && <Badge variant="neutral">화면 미기록</Badge>}
    </span>
  )
}

function EventsSection({ vmId }: { vmId: string }) {
  const [page, setPage] = useState(0)
  const events = useQuery({
    queryKey: ['admin', 'vms', 'events', vmId, { page, size: EVENTS_PAGE_SIZE }],
    queryFn: () => fetchAdminVmEvents(vmId, { page, size: EVENTS_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })

  if (events.isPending) {
    return (
      <div className="flex justify-center py-12">
        <Spinner label="이벤트 불러오는 중" />
      </div>
    )
  }
  if (events.isError) {
    return <Alert variant="danger">{events.error.message}</Alert>
  }
  if (events.data.content.length === 0) {
    return <Card className="p-8 text-center text-sm text-neutral-500">표시할 이벤트가 없어요.</Card>
  }
  return (
    <>
      <Card>
        <Table>
          <THead>
            <TR>
              <TH>종류</TH>
              <TH>수행자</TH>
              <TH>내용</TH>
              <TH>시각</TH>
            </TR>
          </THead>
          <TBody>
            {events.data.content.map((event) => (
              <TR key={event.id}>
                <TD className="whitespace-nowrap">
                  {VM_EVENT_LABELS[event.type as VmEventType] ?? event.type}
                </TD>
                <TD className="whitespace-nowrap">
                  <AdminEventActor event={event} />
                </TD>
                <TD className="text-neutral-600">{event.detail ?? '—'}</TD>
                <TD className="whitespace-nowrap">{formatDateTime(event.createdAt)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
      <Pagination
        page={events.data.page}
        totalPages={events.data.totalPages}
        onPageChange={setPage}
      />
    </>
  )
}
