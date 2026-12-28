import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { RequireRole } from './auth/RequireRole'
import { ErrorBoundary, LoadingBlock } from './components/ui'
import { AdminLayout } from './layouts/AdminLayout'
import { ResourcesPage } from './pages/ResourcesPage'
import { ScopeProvider } from './lib/scope'
import { ConsoleLayout } from './layouts/ConsoleLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { AdminAnnouncementsPage } from './pages/AdminAnnouncementsPage'
import { AdminAuditPage } from './pages/AdminAuditPage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { AdminPerformancePage } from './pages/AdminPerformancePage'
import { AdminDomainsPage } from './pages/AdminDomainsPage'
import { AdminDriftPage } from './pages/AdminDriftPage'
import { AdminExpiryPage } from './pages/AdminExpiryPage'
import { AdminNetworkPage } from './pages/AdminNetworkPage'
import { AdminNodesPage } from './pages/AdminNodesPage'
import { AdminNoticeEditorPage, AdminNoticesPage } from './pages/AdminNoticesPage'
import { AdminNotificationLogPage } from './pages/AdminNotificationLogPage'
import { AdminOrgsPage } from './pages/AdminOrgsPage'
import { AdminOrgOperationsPage } from './pages/AdminOrgOperationsPage'
import { AdminSettingsPage } from './pages/AdminSettingsPage'
import { AdminTasksPage } from './pages/AdminTasksPage'
import { AdminTerminalSessionsPage } from './pages/AdminTerminalSessionsPage'
import { AdminRequestDetailPage } from './pages/AdminRequestDetailPage'
import { AdminNewRequestPage } from './pages/AdminNewRequestPage'
import { AdminRequestsPage } from './pages/AdminRequestsPage'
import { AdminUsersPage } from './pages/AdminUsersPage'
import { AdminUserSupportPage } from './pages/AdminUserSupportPage'
import { AdminWorkspacesPage } from './pages/AdminWorkspacesPage'
import { AdminResourceAccessPage } from './pages/AdminResourceAccessPage'
import { AdminOsImagesPage } from './pages/AdminOsImagesPage'
import { AdminVmDetailPage } from './pages/AdminVmDetailPage'
import { AdminVmsPage } from './pages/AdminVmsPage'
import { AdminLlmKeyDetailPage } from './pages/AdminLlmKeyDetailPage'
import { AdminLlmKeysPage } from './pages/AdminLlmKeysPage'
import { AdminBulkChangePage } from './pages/AdminBulkChangePage'
import { AdminBulkReceiptPage } from './pages/AdminBulkReceiptPage'
import { AdminLlmStatusPage } from './pages/AdminLlmStatusPage'
import { AdminLlmUsagePage } from './pages/AdminLlmUsagePage'
import { AdminLiveUsagePage } from './pages/AdminLiveUsagePage'
import { AdminCourseReportsPage } from './pages/AdminCourseReportsPage'
import { AdminCourseReportDetailPage } from './pages/AdminCourseReportDetailPage'
import { AdminLlmModelCataloguePage } from './pages/AdminLlmModelCataloguePage'
import { AdminOpenRouterAccountDetailPage } from './pages/AdminOpenRouterAccountDetailPage'
import { AdminOpenRouterAccountsPage } from './pages/AdminOpenRouterAccountsPage'
import { GpusPage } from './pages/GpusPage'
import { GpuDetailPage } from './pages/GpuDetailPage'
import { GpuAccessPage } from './pages/GpuAccessPage'
import { AdminGpusPage } from './pages/AdminGpusPage'
import { AdminGpuDetailPage } from './pages/AdminGpuDetailPage'
import { gpuPreviewEnabled } from './lib/gpu-preview'
import { AccountPage } from './pages/AccountPage'
import { ConsoleDashboardPage } from './pages/ConsoleDashboardPage'
import { parseGuidePath } from './lib/docs-paths'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { LlmKeyAccessPage } from './pages/LlmKeyAccessPage'
import { LlmKeyDetailPage } from './pages/LlmKeyDetailPage'
import { DnsDomainAccessPage } from './pages/DnsDomainAccessPage'
import { DnsDomainDetailPage } from './pages/DnsDomainDetailPage'
import { DnsDomainsPage } from './pages/DnsDomainsPage'
import { LlmKeysPage } from './pages/LlmKeysPage'
import { WorkspaceDetailPage } from './pages/WorkspaceDetailPage'
import { WorkspacesPage } from './pages/WorkspacesPage'
import { CourseGuidancePage } from './pages/CourseGuidancePage'
import { LoginPage } from './pages/LoginPage'
import { MyActivityPage } from './pages/MyActivityPage'
import { NewRequestPage } from './pages/NewRequestPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { NoticeDetailPage } from './pages/NoticeDetailPage'
import { NoticesPage } from './pages/NoticesPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { RequestDetailPage } from './pages/RequestDetailPage'
import { RequestsPage } from './pages/RequestsPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { GoogleCallbackPage } from './pages/GoogleCallbackPage'
import { GoogleOnboardingPage } from './pages/GoogleOnboardingPage'
import { SignupPage } from './pages/SignupPage'
import { TermsPage } from './pages/TermsPage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'
import { VmAccessPage } from './pages/VmAccessPage'
import { VmDetailPage } from './pages/VmDetailPage'
import { VmsPage } from './pages/VmsPage'
import { COMPONENT_GALLERY_ROUTE } from './dev/gallery'
import { AdminScopeProvider } from './lib/admin-scope'
import { DocumentTitle } from './lib/document-title'

// 랜딩은 motion(+lazy 3D)을 끌어오므로 통째로 코드 분할한다 — 콘솔만 쓰는
// 사용자의 진입 번들을 키우지 않는다. 폴백은 히어로와 같은 다크 배경(플래시 방지).
const LandingPage = lazy(() =>
  import('./pages/landing/LandingPage').then((m) => ({ default: m.LandingPage })),
)

const DocsPage = lazy(() => import('./pages/DocsPage').then((module) => ({ default: module.DocsPage })))
const guidePage = (
  <ErrorBoundary label="사용 가이드">
    <Suspense fallback={<LoadingBlock label="사용 가이드 불러오는 중" />}>
      <DocsPage />
    </Suspense>
  </ErrorBoundary>
)

const ComponentGallery = import.meta.env.DEV
  ? lazy(() =>
      import('./dev/ComponentGallery').then((module) => ({ default: module.ComponentGallery })),
    )
  : null

// SPA 내비게이션은 스크롤을 리셋하지 않는다 — 긴 랜딩 하단에서 회원가입/로그인으로
// 이동하면 이전 오프셋이 남으므로 경로 변경 시 최상단으로 복귀시킨다.
// (랜딩이 html에 scroll-smooth를 붙이므로 instant를 명시해 스르륵 효과를 배제.)
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (parseGuidePath(pathname)) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function App() {
  return (
    <>
      <DocumentTitle />
      <ScrollToTop />
      <Routes>
      {ComponentGallery && (
        <Route
          path={COMPONENT_GALLERY_ROUTE}
          element={
            <Suspense fallback={<LoadingBlock label="컴포넌트 gallery 불러오는 중" />}>
              <ComponentGallery />
            </Suspense>
          }
        />
      )}
      {/* 랜딩은 자체 다크 헤더/푸터를 가진 full-bleed 페이지 — PublicLayout 밖에서 렌더. */}
      <Route
        index
        element={
          // 청크 로드가 실패하면(배포 직후 낡은 탭) 첫 화면이 통째로 빈 페이지가
          // 된다 — 경계를 두어 안내와 새로고침 길을 남긴다.
          <ErrorBoundary label="소개">
            <Suspense fallback={<div className="min-h-svh bg-neutral-950" />}>
              <LandingPage />
            </Suspense>
          </ErrorBoundary>
        }
      />
      {/* 인증 화면은 랜딩과 톤을 잇는 다크 레이아웃 — 약관/404는 라이트 유지. */}
      <Route element={<AuthLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignupPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        {/* 구글이 돌아오는 자리. 등록한 redirect_uri 와 바이트 단위로 같아야 한다. */}
        <Route path="auth/google/callback" element={<GoogleCallbackPage />} />
        <Route path="google-onboarding" element={<GoogleOnboardingPage />} />
      </Route>
      <Route element={<PublicLayout />}>
        <Route path="terms/:docType" element={<TermsPage />} />
        {/* 사용자 문서 — 로그인 없이 열려야 한다. 게이트웨이 에러를 받은 사람에게
            세션이 없을 수 있고, 주소는 서로 전달되는 물건이다. */}
        <Route path="docs/*" element={guidePage} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route
        path="console"
        element={
          <RequireRole roles={[
            'USER',
            'ORG_VIEWER', 'ORG_MANAGER', 'ORG_ADMIN',
            'SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN',
          ]}>
            <ScopeProvider>
              <ConsoleLayout />
            </ScopeProvider>
          </RequireRole>
        }
      >
        <Route index element={<ConsoleDashboardPage />} />
        <Route path="docs/*" element={guidePage} />
        <Route path=":workspaceId/docs/*" element={guidePage} />
        <Route path="workspaces" element={<WorkspacesPage />} />
        <Route path="course-guidance" element={<CourseGuidancePage />} />
        <Route path="workspaces/:workspaceId" element={<WorkspaceDetailPage />} />
        <Route path="resources" element={<ResourcesPage />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="requests/new" element={<NewRequestPage />} />
        <Route path="requests/:requestId" element={<RequestDetailPage />} />
        <Route path="vms" element={<VmsPage />} />
        <Route path="vms/:vmId" element={<VmDetailPage />} />
        {/* 상세와 별개 라우트 — 상세가 막힌 사람도 접근 권한은 관리할 수 있다. */}
        <Route path="vms/:vmId/access" element={<VmAccessPage />} />
        <Route path="llm-keys" element={<LlmKeysPage />} />
        <Route path="llm-keys/:keyId" element={<LlmKeyDetailPage />} />
        {/* 상세와 별개 라우트 — 상세가 막힌 사람도 접근 권한은 관리할 수 있다. */}
        <Route path="llm-keys/:keyId/access" element={<LlmKeyAccessPage />} />
        {gpuPreviewEnabled() && <>
          <Route path="gpus" element={<GpusPage />} />
          <Route path="gpus/:allocationId" element={<GpuDetailPage />} />
          <Route path="gpus/:allocationId/access" element={<GpuAccessPage />} />
          <Route path=":workspaceId/gpus" element={<GpusPage />} />
        </>}
        <Route path="domains" element={<DnsDomainsPage />} />
        <Route path="domains/:domainId" element={<DnsDomainDetailPage />} />
        {/* A route of its own, separate from the detail: somebody the detail
            refuses may still manage the access list. */}
        <Route path="domains/:domainId/access" element={<DnsDomainAccessPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="activity" element={<MyActivityPage />} />
        {/* 목록과 상세는 한 쌍의 라우트이고, 대시보드 카드와 사이드바가 이 주소를
            가리킨다. 읽는 사람이 로그인한 사람이므로 콘솔 껍데기 안이다.
            워크스페이스와 무관하므로 범위 붙은 짝은 만들지 않는다. */}
        <Route path="notices" element={<NoticesPage />} />
        <Route path="notices/:noticeId" element={<NoticeDetailPage />} />
        {/* Workspace-scoped views of the same lists. Declared after the fixed
            paths above so `/console/vms` is never read as a workspace id. */}
        <Route path=":workspaceId" element={<ConsoleDashboardPage />} />
        <Route path=":workspaceId/resources" element={<ResourcesPage />} />
        <Route path=":workspaceId/vms" element={<VmsPage />} />
        <Route path=":workspaceId/llm-keys" element={<LlmKeysPage />} />
        <Route path=":workspaceId/domains" element={<DnsDomainsPage />} />
        <Route path=":workspaceId/requests" element={<RequestsPage />} />
        <Route path=":workspaceId/requests/new" element={<NewRequestPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route
        path="admin"
        element={
          <RequireRole
            roles={[
              'ORG_VIEWER',
              'ORG_MANAGER',
              'ORG_ADMIN',
              'SYS_VIEWER',
              'SYS_MANAGER',
              'SYS_ADMIN',
            ]}
          >
            <AdminScopeProvider>
              <AdminLayout />
            </AdminScopeProvider>
          </RequireRole>
        }
      >
        {gpuPreviewEnabled() && <>
          <Route path="gpus" element={<AdminGpusPage />} />
          <Route path="gpus/:allocationId" element={<AdminGpuDetailPage />} />
        </>}
        <Route index element={<AdminDashboardPage />} />
        <Route path="performance" element={<AdminPerformancePage />} />
        <Route path="docs/*" element={guidePage} />
        <Route path="requests" element={<AdminRequestsPage />} />
        <Route path="requests/new" element={<AdminNewRequestPage />} />
        <Route path="requests/:requestId" element={<AdminRequestDetailPage />} />
        <Route path="vms" element={<AdminVmsPage />} />
        <Route path="vms/:vmId" element={<AdminVmDetailPage />} />
        <Route path="llm/keys" element={<AdminLlmKeysPage />} />
        <Route path="llm/keys/:keyId" element={<AdminLlmKeyDetailPage />} />
        <Route path="llm/usage" element={<AdminLlmUsagePage />} />
        <Route path="live-usage" element={<AdminLiveUsagePage />} />
        <Route path="course-reports" element={<AdminCourseReportsPage />} />
        <Route path="course-reports/:workspaceId" element={<AdminCourseReportDetailPage />} />
        <Route path="llm/models" element={<AdminLlmModelCataloguePage />} />
        {/* Bulk changes need an operating role; which kinds each role gets is
            decided on the page. Reached from a list's selection, not the sidebar. */}
        <Route path="bulk/operations/:operationId" element={<RequireRole roles={['ORG_MANAGER', 'ORG_ADMIN', 'SYS_MANAGER', 'SYS_ADMIN']}><AdminBulkReceiptPage /></RequireRole>} />
        <Route
          path="bulk/llm-keys"
          element={
            <RequireRole roles={['ORG_MANAGER', 'ORG_ADMIN', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminBulkChangePage key="llm-keys" family="llm-keys" />
            </RequireRole>
          }
        />
        <Route
          path="bulk/vms"
          element={
            <RequireRole roles={['ORG_MANAGER', 'ORG_ADMIN', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminBulkChangePage key="vms" family="vms" />
            </RequireRole>
          }
        />
        <Route
          path="bulk/domains"
          element={
            <RequireRole roles={['ORG_MANAGER', 'ORG_ADMIN', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminBulkChangePage key="domains" family="domains" />
            </RequireRole>
          }
        />
        <Route path="llm/accounts" element={<AdminOpenRouterAccountsPage />} />
        <Route path="llm/accounts/:accountId" element={<AdminOpenRouterAccountDetailPage />} />
        <Route path="llm/status" element={<AdminLlmStatusPage />} />
        <Route path="terminal-sessions" element={<AdminTerminalSessionsPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="users/:userId" element={<AdminUserSupportPage />} />
        <Route path="org-operations" element={<AdminOrgOperationsPage />} />
        <Route path="workspaces" element={<AdminWorkspacesPage />} />
        <Route path="resource-access/:resourceType/:resourceId" element={<AdminResourceAccessPage />} />
        <Route path="expiry" element={<AdminExpiryPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        {/* Keep account settings and required MFA enrollment in the administrator shell too. */}
        <Route path="account" element={<AccountPage />} />
        {/* 감사 로그는 조직에서 행위할 수 있는 역할만 — ORG_VIEWER는 유일하게 제외 (§3.14). */}
        <Route
          path="audit"
          element={
            <RequireRole
              roles={['ORG_MANAGER', 'ORG_ADMIN', 'SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN']}
            >
              <AdminAuditPage />
            </RequireRole>
          }
        />
        <Route path="announcements" element={<AdminAnnouncementsPage />} />
        <Route path="notices" element={<AdminNoticesPage />} />
        <Route path="notices/new" element={<RequireRole roles={['ORG_ADMIN', 'SYS_ADMIN']}><AdminNoticeEditorPage /></RequireRole>} />
        <Route path="notices/:noticeId/edit" element={<RequireRole roles={['ORG_ADMIN', 'SYS_ADMIN']}><AdminNoticeEditorPage /></RequireRole>} />
        <Route path="domains" element={<AdminDomainsPage />} />
        <Route
          path="notification-log"
          element={
            <RequireRole roles={['SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminNotificationLogPage />
            </RequireRole>
          }
        />
        <Route
          path="drift"
          element={
            <RequireRole roles={['SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminDriftPage />
            </RequireRole>
          }
        />
        <Route
          path="settings"
          element={
            <RequireRole roles={['SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminSettingsPage />
            </RequireRole>
          }
        />
        <Route
          path="tasks"
          element={
            <RequireRole roles={['SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminTasksPage />
            </RequireRole>
          }
        />
        <Route
          path="nodes"
          element={
            <RequireRole roles={['SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminNodesPage />
            </RequireRole>
          }
        />
        <Route
          path="network"
          element={
            <RequireRole roles={['SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminNetworkPage />
            </RequireRole>
          }
        />
        <Route
          path="os-images"
          element={
            <RequireRole roles={['SYS_VIEWER', 'SYS_MANAGER', 'SYS_ADMIN']}>
              <AdminOsImagesPage />
            </RequireRole>
          }
        />
        <Route
          path="orgs"
          element={
            <RequireRole roles={['SYS_ADMIN']}>
              <AdminOrgsPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </>
  )
}

export default App
