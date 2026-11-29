import { Suspense, lazy, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAdminNodes, updateAdminNode, type NodeSummary } from '../api/queries'
import { toApiError } from '../api/problem'
import { useAuth } from '../auth/auth-context'
import { isSysAdminOnly, isSysTier } from '../auth/permissions'
import { IpAllocationsSection } from '../components/IpAllocationsSection'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorBoundary,
  Modal,
  PageHeader,
  Select,
  Spinner,
  Table,
  TabPanel,
  Tabs,
  TBody,
  TD,
  TH,
  THead,
  TR,
  type BadgeVariant,
} from '../components/ui'
import { formatMemory } from '../lib/format'
import { isUuid } from '../lib/validation'

// 차트 화면은 uPlot을 끌어오므로 해당 탭·영역을 여는 사용자에게만 로드한다.
const NodeMetricsSection = lazy(
  () => import('../components/node-monitoring/NodeMetricsSection'),
)
const CapacityTrendSection = lazy(
  () => import('../components/capacity-trend/CapacityTrendSection'),
)

/** 탭 id는 기존 `?tab=` 링크가 계속 열리도록 유지한다. */
const SCREEN_TABS = [
  { id: 'nodes', label: '노드' },
  { id: 'ips', label: 'IP 할당' },
  { id: 'trend', label: '가상머신 할당 추이' },
]

const NODE_STATUS_LABELS: Record<NodeSummary['status'], string> = {
  ACTIVE: '활성',
  MAINTENANCE: '점검 중',
  OFFLINE: '오프라인',
}

const NODE_STATUS_VARIANTS: Record<NodeSummary['status'], BadgeVariant> = {
  ACTIVE: 'success',
  MAINTENANCE: 'warning',
  OFFLINE: 'danger',
}

export function AdminNodesPage() {
  const { user } = useAuth()
  // 상태 전환은 SYS_ADMIN 전용이지만, 할당 추이 조회·기관 좁혀 보기는 SYS 티어
  // 전체가 가진 권한이다 — 쓰기 게이트를 읽기 게이트로 돌려쓰지 않는다.
  const isSysAdmin = !!user && isSysAdminOnly(user.role)
  const canFilterTrendByOrg = !!user && isSysTier(user.role)
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab')
  const activeTab = SCREEN_TABS.some((tab) => tab.id === rawTab) ? rawTab! : 'nodes'
  const rawNodeId = searchParams.get('nodeId')
  const nodeId = isUuid(rawNodeId) ? rawNodeId.toLowerCase() : null
  const invalidNode = rawNodeId != null && nodeId == null
  const nodes = useQuery({ queryKey: ['admin', 'nodes'], queryFn: fetchAdminNodes, enabled: !invalidNode })
  const visibleNodes = (nodes.data ?? []).filter((node) => nodeId == null || node.id === nodeId)
  const unfilteredParams = new URLSearchParams(searchParams)
  unfilteredParams.delete('nodeId')
  const [message, setMessage] = useState<string | null>(null)
  const [statusTarget, setStatusTarget] = useState<NodeSummary | null>(null)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="운영"
        title="노드/IP"
        description="노드별 물리 용량과 VM 할당량, IP 풀 현황을 확인해요."
      />

      <Tabs
        aria-label="노드/IP 탭"
        tabs={SCREEN_TABS}
        value={activeTab}
        onChange={(id) => {
          const next = new URLSearchParams(searchParams)
          if (id === 'nodes') next.delete('tab')
          else {
            next.set('tab', id)
            next.delete('nodeId')
          }
          setSearchParams(next, { replace: true })
        }}
      />

      <TabPanel id="ips" active={activeTab === 'ips'}>
        <IpAllocationsSection />
      </TabPanel>

      <TabPanel id="trend" active={activeTab === 'trend'}>
        <ErrorBoundary label="할당 추이">
          <Suspense
            fallback={
              <div className="flex justify-center py-12">
                <Spinner label="할당 추이 불러오는 중" />
              </div>
            }
          >
            <CapacityTrendSection canFilterByOrg={canFilterTrendByOrg} />
          </Suspense>
        </ErrorBoundary>
      </TabPanel>

      <TabPanel id="nodes" active={activeTab === 'nodes'} className="space-y-6">
      {rawNodeId != null && <Link to={{ search: unfilteredParams.toString() }} className="text-sm text-primary-700 hover:underline">전체 노드 보기</Link>}
      {message && <Alert variant="info">{message}</Alert>}
      {invalidNode && <Alert variant="danger">노드 주소를 확인해 주세요.</Alert>}

      {!invalidNode && nodes.isPending && (
        <div className="flex justify-center py-12">
          <Spinner label="노드 현황 불러오는 중" />
        </div>
      )}
      {nodes.isError && <Alert variant="danger">{nodes.error.message}</Alert>}
      {!invalidNode && nodes.isSuccess && nodeId != null && visibleNodes.length === 0 && (
        <Alert variant="warning">선택한 노드를 찾지 못했어요.</Alert>
      )}
      {!invalidNode && nodes.isSuccess && (nodeId == null || visibleNodes.length > 0) && (
        <Card>
          <Table>
            <THead>
              <TR>
                <TH>노드</TH>
                <TH>상태</TH>
                <TH>실행 VM</TH>
                <TH>vCPU 할당</TH>
                <TH>메모리 할당</TH>
                <TH>IP 풀 여유</TH>
                <TH>브리지 / 스토리지</TH>
                {isSysAdmin && (
                  <TH>
                    <span className="sr-only">작업</span>
                  </TH>
                )}
              </TR>
            </THead>
            <TBody>
              {visibleNodes.map((node) => (
                <TR key={node.id}>
                  <TD className="font-medium text-neutral-900">{node.name}</TD>
                  <TD>
                    <Badge variant={NODE_STATUS_VARIANTS[node.status]}>
                      {NODE_STATUS_LABELS[node.status]}
                    </Badge>
                  </TD>
                  <TD>{node.runningVms}대</TD>
                  <TD className="whitespace-nowrap">
                    <RatioCell
                      allocated={`${node.allocatedVcpu} vCPU`}
                      capacity={`${node.cpuThreads} 스레드`}
                      ratio={node.cpuOvercommitRatio}
                      threshold={node.cpuWarnThreshold}
                    />
                  </TD>
                  <TD className="whitespace-nowrap">
                    <RatioCell
                      allocated={formatMemory(node.allocatedMemoryMb)}
                      capacity={formatMemory(node.memoryMb)}
                      ratio={node.memoryAllocRatio}
                      threshold={node.memoryWarnThreshold}
                    />
                  </TD>
                  <TD className="whitespace-nowrap">
                    {node.ipPool.freeCount.toLocaleString()}개
                    <span className="block text-xs text-neutral-500">
                      {node.ipPool.cidr} · 사용 {node.ipPool.allocatedCount.toLocaleString()}
                    </span>
                  </TD>
                  <TD className="whitespace-nowrap text-xs text-neutral-500">
                    {node.vmBridge} / {node.storage}
                    <span className="block">
                      풀 용량{' '}
                      {node.diskCapacityGb != null ? `${node.diskCapacityGb} GiB` : '미측정'}
                    </span>
                  </TD>
                  {isSysAdmin && (
                    <TD className="text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setStatusTarget(node)}
                      >
                        상태 전환
                      </Button>
                    </TD>
                  )}
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}

      {/* 노드별 실측 사용량 — 노드가 하나뿐인 지금은 항상 펼쳐 둔다. 오프라인으로
          지정된 노드는 물어볼 대상이 아니므로 폴링을 걸지 않고 사실만 적는다. */}
      {!invalidNode && nodes.isSuccess &&
        visibleNodes.map((node) =>
          node.status === 'OFFLINE' ? (
            <Card key={node.id}>
              <CardHeader>
                <CardTitle>{node.name} 사용량</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-neutral-500">
                  오프라인으로 지정되어 이 화면에서는 사용량을 조회하지 않아요.
                </p>
              </CardContent>
            </Card>
          ) : (
            <ErrorBoundary key={node.id} label={`${node.name} 사용량`}>
              <Suspense
                fallback={
                  <div className="flex justify-center py-8">
                    <Spinner label="노드 사용량 불러오는 중" />
                  </div>
                }
              >
                <NodeMetricsSection nodeId={node.id} nodeName={node.name} />
              </Suspense>
            </ErrorBoundary>
          ),
        )}

      {statusTarget && (
        <NodeStatusModal
          node={statusTarget}
          onClose={() => setStatusTarget(null)}
          onDone={(text) => {
            setStatusTarget(null)
            setMessage(text)
          }}
        />
      )}
      </TabPanel>
    </div>
  )
}

/* ─── 상태 전환 (SYS_ADMIN — 배치가 ACTIVE만 선택하므로 전환만으로 배치 제외) ─── */

function NodeStatusModal({
  node,
  onClose,
  onDone,
}: {
  node: NodeSummary
  onClose: () => void
  onDone: (message: string) => void
}) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<NodeSummary['status']>(node.status)
  const [error, setError] = useState<string | null>(null)

  const update = useMutation({
    mutationFn: () => updateAdminNode(node.id, { status }),
    onSuccess: async (updated) => {
      setError(null)
      onDone(`노드 ${updated.name}의 상태를 ${NODE_STATUS_LABELS[updated.status]}으로 변경했어요.`)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'nodes'] })
    },
    onError: (err) => setError(toApiError(err, '노드 상태를 변경하지 못했어요.').message),
  })

  return (
    <Modal
      open
      onClose={onClose}
      title={`노드 상태 전환: ${node.name}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            돌아가기
          </Button>
          <Button
            variant={status === 'ACTIVE' ? 'primary' : 'danger'}
            loading={update.isPending}
            disabled={status === node.status}
            onClick={() => update.mutate()}
          >
            전환
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-neutral-600">
          점검 중이나 오프라인으로 전환하면 새 VM 배치에서 제외돼요. 기존 게스트의 전원은 바뀌지 않아요.
        </p>
        <Select
          aria-label="노드 상태"
          value={status}
          onChange={(event) => setStatus(event.target.value as NodeSummary['status'])}
        >
          {(Object.keys(NODE_STATUS_LABELS) as NodeSummary['status'][]).map((value) => (
            <option key={value} value={value}>
              {NODE_STATUS_LABELS[value]}
            </option>
          ))}
        </Select>
        {status !== 'ACTIVE' && (
          <Alert variant="warning">
            이 노드가 유일한 활성 노드라면 전환 후 새 VM을 배치할 수 없어요.
          </Alert>
        )}
        {error && <Alert variant="danger">{error}</Alert>}
      </div>
    </Modal>
  )
}

/** 할당/용량과 비율을 표시하고, 경고 임계값을 넘으면 배지를 붙인다. */
function RatioCell({
  allocated,
  capacity,
  ratio,
  threshold,
}: {
  allocated: string
  capacity: string
  ratio: number
  threshold: number
}) {
  const over = ratio > threshold
  return (
    <div className="flex items-center gap-2">
      <div>
        <span>
          {allocated} / {capacity}
        </span>
        <span className="block text-xs text-neutral-500">
          비율 {ratio.toFixed(2)} (임계 {threshold})
        </span>
      </div>
      {over && <Badge variant="warning">임계 초과</Badge>}
    </div>
  )
}
