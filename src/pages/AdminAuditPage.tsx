import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { fetchAuditLogsByCursor, type AuditLogView } from '../api/queries'
import { useAuth } from '../auth/auth-context'
import { hasAnyWork, hasWork, SYS_READERS } from '../auth/institution-authority'
import { FilterBar } from '../components/FilterBar'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Spinner,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  type BadgeVariant,
} from '../components/ui'
import { USER_ROLE_LABELS, type UserRole } from '../lib/labels'
import { formatDateTime } from '../lib/format'
import { useDebouncedValue } from '../lib/use-debounced-value'
import { AUDIT_ACTION_LABELS, labelForAuditAction } from '../lib/status'
import { useAdminScope } from '../lib/use-admin-scope'
import { useListUrl } from '../lib/use-list-url'
import { adminPaths } from '../lib/paths'
import { isUuid } from '../lib/validation'

const PAGE_SIZE = 20

const ROLE_VARIANTS: Record<UserRole, BadgeVariant> = {
  USER: 'neutral',
  ORG_VIEWER: 'info',
  ORG_MANAGER: 'info',
  ORG_ADMIN: 'info',
  SYS_VIEWER: 'primary',
  SYS_MANAGER: 'primary',
  SYS_ADMIN: 'primary',
}

/**
 * 계약(v0.5.x): actorRole은 열린 문자열 — sshgw 등 UserRole 밖 값(예 'SSHGW')이
 * 올 수 있어, 아는 역할만 한국어 라벨·색을 쓰고 나머지는 원문 그대로 보여준다.
 */
function isKnownRole(role: string): role is UserRole {
  return role in ROLE_VARIANTS
}

/** 감사 로그 — 관리자가 행위자·동작·기간으로 활동 기록을 추적한다. */
export function AdminAuditPage() {
  const { user } = useAuth()
  const { activeOrgId, tier, options } = useAdminScope()
  const canReadActive = activeOrgId == null ? hasAnyWork(user, ['institution.audit.read'], SYS_READERS)
    : hasWork(user, 'institution.audit.read', { orgId: activeOrgId }, SYS_READERS)
  // Audit sources are evaluated against the verified immutable target institution.
  const [params, change] = useListUrl()
  const action = params.get('action') || undefined
  const actorEmail = params.get('actorEmail') ?? ''
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const rawTargetOrgId = params.get('targetOrgId') || undefined
  const targetOrgId = rawTargetOrgId && isUuid(rawTargetOrgId) ? rawTargetOrgId.toLowerCase() : rawTargetOrgId
  const targetType = params.get('targetType') || undefined
  const targetId = params.get('targetId') || undefined
  const [selected, setSelected] = useState<AuditLogView | null>(null)
  const targetAllowed = !targetOrgId || isUuid(targetOrgId) && hasWork(user, 'institution.audit.read', { orgId: targetOrgId }, SYS_READERS)

  // 입력은 즉시 에코하되 쿼리 키는 디바운스된 값으로만 바꿔 타이핑마다
  // 요청이 나가지 않게 한다.
  const debouncedActorEmail = useDebouncedValue(actorEmail)
  const filters = {
    action: action ?? null,
    actorEmail: debouncedActorEmail || null,
    from: from || null,
    to: to || null,
    orgId: activeOrgId ?? null,
    targetOrgId: targetOrgId ?? null, targetType: targetType ?? null, targetId: targetId ?? null,
  }
  // The log keeps growing, so pages are positions, not numbers: each entry is the
  // cursor that opened that page (the first page has none). The trail lives in
  // memory and starts over whenever a filter changes; a page number in the URL
  // could not name the same rows a minute later.
  const filterKey = JSON.stringify(filters)
  const [trail, setTrail] = useState<{ filterKey: string; cursors: (string | undefined)[] }>({ filterKey, cursors: [undefined] })
  // Drop the old trail as soon as the filters change, so returning to the earlier
  // filters starts from the newest record instead of reviving the old position.
  if (trail.filterKey !== filterKey) setTrail({ filterKey, cursors: [undefined] })
  const cursors = trail.filterKey === filterKey ? trail.cursors : [undefined]
  const cursor = cursors[cursors.length - 1]

  const logs = useQuery({
    queryKey: ['admin', 'audit', 'cursor', filters, cursor ?? null],
    queryFn: () =>
      fetchAuditLogsByCursor({
        action,
        actorEmail: debouncedActorEmail || undefined,
        from: from || undefined,
        to: to || undefined,
        orgId: activeOrgId,
        targetOrgId, targetType, targetId,
        cursor,
        size: PAGE_SIZE,
      }),
    enabled: canReadActive && targetAllowed,
    // Moving between pages keeps the current rows on screen until the next page
    // arrives; a filter change does not, because those rows no longer match.
    placeholderData: (previous, previousQuery) =>
      JSON.stringify(previousQuery?.queryKey[3]) === filterKey ? previous : undefined,
  })
  const moving = logs.isFetching && logs.isPlaceholderData
  const goNext = (next: string) => setTrail({ filterKey, cursors: [...cursors, next] })
  const goBack = () => setTrail({ filterKey, cursors: cursors.slice(0, -1) })
  const goFirst = () => setTrail({ filterKey, cursors: [undefined] })

  if (!canReadActive || !targetAllowed) {
    return (
      <EmptyState
        title="이 기관의 감사 로그를 볼 수 없어요"
        description="조회할 기관 범위와 대상 조건을 확인해 주세요."
      />
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">감사 로그</h1>
      </div>

      <FilterBar
        tabs={[]}
        status={undefined}
        onStatus={() => {}}
        showOrgFilter={false}
        orgId={activeOrgId}
        onOrg={() => {}}
        orgs={[]}
      >
        <label className="flex items-center gap-2 text-sm text-neutral-600">
          동작
          <Select
            aria-label="동작 필터"
            className="w-44"
            value={action ?? ''}
            onChange={(event) => {
              change({ action: event.target.value }, true)
            }}
          >
            <option value="">전체 동작</option>
            {Object.entries(AUDIT_ACTION_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </Select>
        </label>
        <Input
          aria-label="행위자 이메일 필터"
          placeholder="행위자 이메일"
          className="w-52"
          value={actorEmail}
          onChange={(event) => {
            change({ actorEmail: event.target.value }, true)
          }}
        />
        <label className="flex items-center gap-2 text-sm text-neutral-600">
          기간
          <Input
            type="date"
            aria-label="조회 시작일"
            className="w-40"
            value={from}
            onChange={(event) => {
              change({ from: event.target.value }, true)
            }}
          />
          ~
          <Input
            type="date"
            aria-label="조회 종료일"
            className="w-40"
            value={to}
            onChange={(event) => {
              change({ to: event.target.value }, true)
            }}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">변경 대상 기관
          <Select aria-label="변경 대상 기관" value={targetOrgId ?? ''} onChange={(event) => change({ targetOrgId: event.target.value }, true)}>
            <option value="">모든 대상 기관</option>{options.filter((org) => tier === 'system' || org.id === activeOrgId).map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
          </Select>
        </label>
        <Input aria-label="감사 대상 종류" placeholder="대상 종류 (org, user 등)" value={targetType ?? ''} onChange={(event) => change({ targetType: event.target.value }, true)} className="w-44" />
        <Input aria-label="감사 대상 ID" placeholder="대상 ID" value={targetId ?? ''} onChange={(event) => change({ targetId: event.target.value }, true)} className="w-52" />
      </FilterBar>

      {logs.isPending && (
        <div className="flex justify-center py-12">
          <Spinner label="감사 로그 불러오는 중" />
        </div>
      )}
      {logs.isError && <Alert variant="danger">{logs.error.message}</Alert>}
      {logs.isSuccess && logs.data.content.length === 0 && (
        <Card className="p-8 text-center text-sm text-neutral-500">
          조건에 맞는 기록이 없어요.
        </Card>
      )}
      {logs.isSuccess && logs.data.content.length > 0 && (
        <>
          <Card>
            <Table>
              <THead>
                <TR>
                  <TH>시각</TH>
                  <TH>행위자</TH>
                  <TH>행위자 현재 기관</TH>
                  <TH>변경 대상 기관</TH>
                  <TH>동작</TH>
                  <TH>대상</TH>
                  <TH>IP</TH>
                  <TH>상세</TH>
                </TR>
              </THead>
              <TBody>
                {logs.data.content.map((log) => (
                  <TR key={log.id}>
                    <TD className="whitespace-nowrap text-xs text-neutral-500">
                      {formatDateTime(log.createdAt)}
                    </TD>
                    <TD>
                      {log.actorId == null ? (
                        <Badge variant="neutral">시스템</Badge>
                      ) : (
                        <>
                          <span className="font-medium text-neutral-900">
                            {log.actorName}
                          </span>
                          {log.actorRole && (
                            <Badge
                              variant={
                                isKnownRole(log.actorRole)
                                  ? ROLE_VARIANTS[log.actorRole]
                                  : 'neutral'
                              }
                              className="ml-1.5"
                            >
                              {isKnownRole(log.actorRole)
                                ? USER_ROLE_LABELS[log.actorRole]
                                : log.actorRole}
                            </Badge>
                          )}
                          <span className="block text-xs text-neutral-500">
                            {log.actorEmail}
                          </span>
                        </>
                      )}
                    </TD>
                    <TD className="text-sm text-neutral-600">{log.orgName ?? '—'}</TD>
                    <TD>{log.targetOrgId ? <Link className="text-primary-700 hover:underline" to={adminPaths.orgOperations(log.targetOrgId)}>{log.targetOrgName ?? log.targetOrgId}</Link> : '—'}</TD>
                    <TD>{labelForAuditAction(log.action)}</TD>
                    <TD className="font-mono text-xs">
                      {log.targetType ? `${log.targetType}:${log.targetId ?? '—'}` : '—'}
                    </TD>
                    <TD className="font-mono text-xs">{log.ip ?? '—'}</TD>
                    <TD><Button size="sm" variant="secondary" onClick={() => setSelected(log)}>상세 보기</Button></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Card>
        </>
      )}
      {/* Past the first page the controls stay even when a page fails, so the reader can go back. */}
      {(cursors.length > 1 || (logs.isSuccess && logs.data.hasNext)) && (
        <nav aria-label="감사 로그 쪽 이동" className="flex flex-wrap items-center justify-end gap-2">
          <span className="text-sm text-neutral-500">{cursors.length}쪽</span>
          <Button size="sm" variant="secondary" disabled={moving || cursors.length === 1} onClick={goFirst}>최신 기록으로</Button>
          <Button size="sm" variant="secondary" disabled={moving || cursors.length === 1} onClick={goBack}>이전</Button>
          <Button size="sm" variant="secondary" disabled={moving || !logs.data?.hasNext || !logs.data?.nextCursor} onClick={() => { if (logs.data?.nextCursor) goNext(logs.data.nextCursor) }}>다음</Button>
        </nav>
      )}
      {selected && <Modal open title="감사 기록 상세" onClose={() => setSelected(null)} className="max-w-3xl"><div className="space-y-4">
        <p className="text-sm">{formatDateTime(selected.createdAt)} · {labelForAuditAction(selected.action)} · {selected.actorName ?? '시스템'}</p>
        <p className="break-all text-sm">대상: {selected.targetType ?? '—'} {selected.targetId ?? ''} · 변경 대상 기관: {selected.targetOrgName ?? selected.targetOrgId ?? '—'}</p>
        {selected.targetOrgId && <Link className="text-primary-700 hover:underline" to={adminPaths.orgOperations(selected.targetOrgId)}>기관 운영으로 이동</Link>}
        <AuditDetail detail={selected.detail} orgId={selected.targetOrgId ?? activeOrgId} />
      </div></Modal>}
    </div>
  )
}

function AuditDetail({ detail, orgId }: { detail: unknown; orgId?: string | null }) {
  if (detail == null) return <p className="text-sm text-neutral-500">추가 기록이 없어요.</p>
  const object = typeof detail === 'object' && detail !== null ? detail as Record<string, unknown> : null
  return <div className="space-y-4">{object && typeof object.reason === 'string' && <p className="text-sm">변경 사유: {object.reason || '기록 없음'}</p>}
    {object && ['before', 'after'].map((key) => {
      const value = object[key]
      if (typeof value !== 'object' || value === null) return null
      const snapshot = value as Record<string, unknown>
      return <section key={key} className="space-y-2"><h3 className="font-semibold">{key === 'before' ? '변경 전' : '변경 후'}</h3>
        <p className="text-sm">메일 방식: {String(snapshot.mailMode ?? '—')}</p>
        {Array.isArray(snapshot.members) && <Table><THead><TR><TH>사용자 ID</TH><TH>기관 역할</TH><TH>메일 지정</TH></TR></THead><TBody>{snapshot.members.map((member, index) => {
          const row = member as Record<string, unknown>
          const userId = typeof row.userId === 'string' ? row.userId : ''
          return <TR key={userId || index}><TD className="break-all">{isUuid(userId) ? <Link className="text-primary-700 hover:underline" to={adminPaths.users(orgId ?? undefined, userId)}>{userId}</Link> : userId || '—'}</TD><TD>{USER_ROLE_LABELS[row.role as UserRole] ?? String(row.role ?? '—')}</TD><TD>{row.requestMail === true ? '지정됨' : '미지정'}</TD></TR>
        })}</TBody></Table>}
      </section>
    })}
    <details><summary className="cursor-pointer text-sm">전체 기록 값</summary><pre className="whitespace-pre-wrap break-all rounded bg-neutral-50 p-3 text-xs">{typeof detail === 'string' ? detail : JSON.stringify(detail, null, 2)}</pre></details>
  </div>
}
