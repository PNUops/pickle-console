import { requestReaderKey } from '../api/request-review'
import {
  AppsListDetail24Regular,
  ClipboardTaskListLtr24Regular,
  Clock24Regular,
  DataUsage24Regular,
  Desktop24Regular,
  DocumentCheckmark24Regular,
  Globe24Regular,
  HatGraduation24Regular,
  Pulse24Regular,
  Home24Regular,
  Key24Regular,
  Megaphone24Regular,
  Organization24Regular,
  People24Regular,
  Server24Regular,
  Settings24Regular,
  Shield24Regular,
  Wrench24Regular,
} from '@fluentui/react-icons'
import { useAuth } from '../auth/auth-context'
import { isSysAdminOnly, isSysTier } from '../auth/permissions'
import { AdminScopeSelector } from '../components/AdminScopeSelector'
import { MfaNudgeBanner } from '../components/MfaNudgeBanner'
import { Button, EmptyState, LoadingBlock } from '../components/ui'
import { useAdminScope } from '../lib/use-admin-scope'
import { AppShell, type NavSection } from './AppShell'
import { Outlet, useLocation } from 'react-router'
import { parseGuidePath } from '../lib/docs-paths'
import { canVisitAdministration } from '../auth/admin-navigation'
import { authorityKey, hasAnyWork, SYS_READERS } from '../auth/institution-authority'

const iconClass = 'size-4 shrink-0'

export function AdminLayout() {
  const location = useLocation()
  const { user } = useAuth()
  const scope = useAdminScope()
  const sysTier = !!user && isSysTier(user.role)
  const sysAdmin = !!user && isSysAdminOnly(user.role)
  const auditAllowed = hasAnyWork(user, ['institution.audit.read'], SYS_READERS)
  const path = scope.path

  const sections: NavSection[] = [
    {
      heading: '개요',
      items: [
        { to: path('/admin/performance'), label: '활용 성과', icon: <DataUsage24Regular className={iconClass} /> },
        { to: path('/admin'), label: '대시보드', end: true, icon: <Home24Regular className={iconClass} /> },
        { to: path('/admin/live-usage'), label: '실시간 현황', icon: <Pulse24Regular className={iconClass} /> },
      ],
    },
    {
      heading: '신청',
      items: [
        {
          to: path('/admin/requests'),
          label: '신청 검토',
          icon: <DocumentCheckmark24Regular className={iconClass} />,
        },
      ],
    },
    {
      heading: '리소스',
      items: [
        {
          to: path('/admin/vms'),
          label: '가상머신',
          icon: <Server24Regular className={iconClass} />,
        },
        {
          to: path('/admin/llm/keys'),
          label: 'LLM API 키',
          icon: <Key24Regular className={iconClass} />,
        },
        {
          to: path('/admin/llm/usage'),
          label: 'LLM 사용량',
          icon: <DataUsage24Regular className={iconClass} />,
        },
        {
          to: path('/admin/course-reports'),
          label: '수업 리포트',
          icon: <HatGraduation24Regular className={iconClass} />,
        },
        { to: path('/admin/llm/models'), label: 'LLM 모델과 가격', icon: <Key24Regular className={iconClass} /> },
        {
          to: path('/admin/llm/accounts'),
          label: 'OpenRouter 사업 계정',
          icon: <Organization24Regular className={iconClass} />,
        },
      ],
    },
    {
      heading: '사용자·워크스페이스',
      items: [
        { to: path('/admin/org-operations'), label: '기관 운영', icon: <Organization24Regular className={iconClass} /> },
        { to: path('/admin/users'), label: '사용자', icon: <People24Regular className={iconClass} /> },
        {
          to: path('/admin/workspaces'),
          label: '워크스페이스',
          icon: <AppsListDetail24Regular className={iconClass} />,
        },
      ],
    },
    {
      heading: '운영',
      items: [
        {
          to: path('/admin/llm/status'),
          label: 'LLM 서비스',
          icon: <Server24Regular className={iconClass} />,
        },
        { to: path('/admin/expiry'), label: '만료 관리', icon: <Clock24Regular className={iconClass} /> },
        {
          to: path('/admin/terminal-sessions'),
          label: '웹 터미널 세션',
          icon: <Desktop24Regular className={iconClass} />,
        },
        {
          to: path('/admin/domains'),
          label: '도메인·인증서',
          icon: <Globe24Regular className={iconClass} />,
        },
        ...(sysTier
          ? [
              { to: path('/admin/nodes'), label: '노드·IP', icon: <Server24Regular className={iconClass} /> },
              { to: path('/admin/network'), label: '네트워크', icon: <Globe24Regular className={iconClass} /> },
              {
                to: path('/admin/os-images'),
                label: 'OS 이미지',
                icon: <Desktop24Regular className={iconClass} />,
              },
              {
                to: path('/admin/tasks'),
                label: '작업',
                icon: <ClipboardTaskListLtr24Regular className={iconClass} />,
              },
              {
                to: path('/admin/settings'),
                label: '플랫폼 설정',
                icon: <Settings24Regular className={iconClass} />,
              },
              { to: path('/admin/drift'), label: '드리프트', icon: <Wrench24Regular className={iconClass} /> },
              {
                to: path('/admin/notification-log'),
                label: '알림 발송 이력',
                icon: <Megaphone24Regular className={iconClass} />,
              },
            ]
          : []),
      ],
    },
    {
      heading: '소통',
      items: [
        {
          to: path('/admin/announcements'),
          label: '알림 보내기',
          icon: <Megaphone24Regular className={iconClass} />,
        },
        { to: path('/admin/notices'), label: '공지사항', icon: <ClipboardTaskListLtr24Regular className={iconClass} /> },
      ],
    },
    {
      heading: '거버넌스',
      items: [
        ...(auditAllowed
          ? [{ to: path('/admin/audit'), label: '감사 로그', icon: <Shield24Regular className={iconClass} /> }]
          : []),
        ...(sysAdmin
          ? [{ to: path('/admin/orgs'), label: '기관 관리', icon: <Organization24Regular className={iconClass} /> }]
          : []),
      ],
    },
  ].map((section) => ({ ...section, items: section.items.filter((item) => canVisitAdministration(user, item.to)) }))
    .filter((section) => section.items.length > 0)

  const scopeBlock = !scope.ready
    ? scope.error
      ? (
          <EmptyState
            title="관리 범위를 불러오지 못했어요"
            action={<Button onClick={scope.retry}>관리 범위 다시 시도</Button>}
          />
        )
      : scope.resolving
      ? <LoadingBlock label="관리 범위 확인 중" />
      : (
          <EmptyState
            title={scope.options.length === 0 ? '관리할 기관이 없어요' : '관리 기관을 골라 주세요'}
          />
        )
    : undefined

  const scopeKey = `${requestReaderKey(user)}:${scope.activeOrgId ?? new URLSearchParams(location.search).get('org')?.toLowerCase() ?? 'all'}:${authorityKey(user)}`
  const content = parseGuidePath(location.pathname) || scope.ready
    ? <Outlet key={scopeKey} />
    : scopeBlock

  return (
    <AppShell
      home={path(canVisitAdministration(user, '/admin/performance') ? '/admin/performance' : '/admin')}
      navLabel="관리자 메뉴"
      density="compact"
      sections={sections}
      sidebarTop={<AdminScopeSelector />}
      notificationsTo={path('/admin/notifications')}
      docsTo={path('/admin/docs')}
      banner={<MfaNudgeBanner />}
      content={content}
    />
  )
}
