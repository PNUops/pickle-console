import { setupWorker } from 'msw/browser'
import { refreshSuccessHandler, regularUserB, orgAdminUser, orgManagerUser, orgViewerUser, sysAdminUser, sysManagerUser, sysViewerUser } from '../test/msw/handlers/auth'
import { gpuPreviewEnabled } from '../lib/gpu-preview'
import { seedGpuPreviewFixtures } from '../test/msw/handlers/gpu'
import { handlers } from '../test/msw/handlers'
import { seedAllocationFixture } from '../test/msw/allocation-fixtures'
import { seedUsageAlertNotifications, seedUsageMailFixture } from '../test/msw/handlers/notifications'
import { seedVmNetworkPolicyFixture } from '../test/msw/handlers/vm-network-policy'

/**
 * 브라우저에서 도는 목 API.
 *
 * 이 콘솔의 테스트가 이미 API 전체를 목으로 덮고 있다. 같은 핸들러를 브라우저에
 * 물리면 데이터베이스도 api도 Proxmox도 없이 `npm run dev` 하나로 화면을 눌러 볼 수
 * 있고, 호스트 이름 중복 같은 서버만 아는 실패도 결정적으로 재현된다. 실서버로는
 * 그 상태를 만들어 두기가 오히려 어렵다.
 *
 * 운영 번들에서는 통째로 사라진다. `import.meta.env.DEV` 가드가 호출부에 있어
 * 이 모듈은 개발 빌드에서만 동적으로 불린다.
 */
export async function startMockApi(): Promise<void> {
  seedAllocationFixture(new URLSearchParams(window.location.search).get('allocationFixture'))
  seedUsageAlertNotifications(new URLSearchParams(window.location.search).get('usageAlertFixture'))
  seedUsageMailFixture(new URLSearchParams(window.location.search).get('usageMailFixture'))
  seedVmNetworkPolicyFixture(new URLSearchParams(window.location.search).get('vmPolicyFixture'))
  // 로그인된 채로 띄운다. 미리 보기의 목적은 화면을 보는 것이고, 목에는 진짜 리프레시
  // 쿠키가 없어 주소를 직접 치면 세션이 끊긴다.
  //
  // The default preview uses a regular account. Select a profile to exercise
  // administrator pages and the same account's personal console.
  if (gpuPreviewEnabled()) seedGpuPreviewFixtures()
  const profiles = {
    'user-b': ['access-user-b', regularUserB],
    admin: ['access-sys-admin', sysAdminUser],
    'sys-manager': ['access-sys-manager', sysManagerUser],
    'sys-viewer': ['access-sys-viewer', sysViewerUser],
    'org-admin': ['access-org-admin', orgAdminUser],
    'org-manager': ['access-org-manager', orgManagerUser],
    'org-viewer': ['access-org-viewer', orgViewerUser],
  } as const
  const selected = profiles[import.meta.env.VITE_MOCK_USER as keyof typeof profiles]
  const session = selected ? refreshSuccessHandler(selected[0], selected[1]) : refreshSuccessHandler('access-user')
  const worker = setupWorker(session, ...handlers)
  await worker.start({
    // Synthetic previews never fall through to the configured API proxy.
    onUnhandledRequest: (request, print) => {
      if (new URL(request.url).pathname.startsWith('/api/')) print.error()
    },
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  })
  // 눈으로 보는 사람에게 지금 무엇을 보고 있는지 말해 준다.
  console.info('[pickle] 목 API로 실행 중입니다. 저장되는 것은 없습니다.')
}
