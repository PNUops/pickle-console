import { describe, expect, test } from 'vitest'
import {
  adminPath,
  adminNotificationPath,
  adminPaths,
  consolePathInScope,
  consolePaths,
  parseTerminalWindowVmId,
  terminalWindowName,
  terminalWindowPath,
} from './paths'
import { uuid } from '../test/msw/ids'

const SCOPE = uuid(15)
const OTHER = uuid(21)

/**
 * 범위 세그먼트를 알아보는 규칙 — 콘솔 주소에서 워크스페이스를 읽어내는 곳.
 *
 * 이 규칙이 틀리면 아무것도 던지지 않는다: `/console/<uuid>/vms`가 범위 없는
 * 주소로 읽히고 화면은 멀쩡히 그려진다. 그래서 렌더 결과가 아니라 만들어진
 * 주소 자체를 확인한다.
 */
describe('consolePathInScope — 범위 세그먼트 인식', () => {
  test('범위가 걸린 목록은 다른 범위로 옮겨도 같은 목록에 머문다', () => {
    expect(consolePathInScope(OTHER, `/console/${SCOPE}/vms`)).toBe(`/console/${OTHER}/vms`)
    expect(consolePathInScope(OTHER, `/console/${SCOPE}/resources`)).toBe(
      `/console/${OTHER}/resources`,
    )
    expect(consolePathInScope(OTHER, `/console/${SCOPE}/requests/new`)).toBe(
      `/console/${OTHER}/requests/new`,
    )
    // 등재를 빠뜨리면 워크스페이스를 바꿀 때 조용히 대시보드로 떨어진다.
    expect(consolePathInScope(OTHER, `/console/${SCOPE}/llm-keys`)).toBe(
      `/console/${OTHER}/llm-keys`,
    )
    // 도메인이 실제로 그렇게 빠져 있었다 — 라우트와 경로 헬퍼는 있는데 이 목록에만 없었다.
    expect(consolePathInScope(OTHER, `/console/${SCOPE}/domains`)).toBe(
      `/console/${OTHER}/domains`,
    )
  })

  test('범위 없는 목록에서 범위를 걸면 그 목록의 범위판으로 간다', () => {
    expect(consolePathInScope(SCOPE, '/console/vms')).toBe(`/console/${SCOPE}/vms`)
  })

  test('범위를 풀면 같은 목록의 범위 없는 주소로 돌아간다', () => {
    expect(consolePathInScope(null, `/console/${SCOPE}/vms`)).toBe('/console/vms')
  })

  test('한 워크스페이스에 매인 화면은 범위를 바꾸면 그 범위의 대시보드로 떨어진다', () => {
    // 상세는 이미 워크스페이스가 정해져 있어 범위 세그먼트가 담을 정보가 없다.
    expect(consolePathInScope(SCOPE, `/console/vms/${uuid(56)}`)).toBe(`/console/${SCOPE}`)
    expect(consolePathInScope(SCOPE, `/console/workspaces/${uuid(12)}`)).toBe(
      `/console/${SCOPE}`,
    )
    expect(consolePathInScope(SCOPE, '/console/account')).toBe(`/console/${SCOPE}`)
    expect(consolePathInScope(SCOPE, `/console/llm-keys/${uuid(70)}`)).toBe(
      `/console/${SCOPE}`,
    )
  })

  test('목록 이름을 범위로 착각하지 않는다', () => {
    // 'vms'는 세그먼트 첫 자리에 오지만 범위가 아니다 — 잘라내면 목록을 잃는다.
    expect(consolePathInScope(SCOPE, '/console/requests')).toBe(`/console/${SCOPE}/requests`)
  })
})

describe('consolePaths — 상세 주소', () => {
  test('the current course list is an account route outside workspace scope', () => {
    expect(consolePaths.courseGuidance).toBe('/console/course-guidance')
  })
  test('상세 주소는 범위 밖에 그대로 만들어진다', () => {
    expect(consolePaths.vmDetail(uuid(56))).toBe(`/console/vms/${uuid(56)}`)
    expect(consolePaths.requestDetail(uuid(201))).toBe(`/console/requests/${uuid(201)}`)
    expect(consolePaths.llmKeyDetail(uuid(70))).toBe(`/console/llm-keys/${uuid(70)}`)
    expect(consolePaths.llmKeyAccess(uuid(70))).toBe(`/console/llm-keys/${uuid(70)}/access`)
  })
})

describe('adminPaths — 기관 query scope', () => {
  test('notification target scope wins and unscoped system targets stay global', () => {
    expect(adminNotificationPath(`/admin/requests/${OTHER}?org=${OTHER}&tab=details#result`, SCOPE))
      .toBe(`/admin/requests/${OTHER}?org=${OTHER}&tab=details#result`)
    expect(adminNotificationPath(`/admin/requests/${OTHER}`, OTHER))
      .toBe(`/admin/requests/${OTHER}?org=${OTHER}`)
    expect(adminNotificationPath(`/admin/requests/${OTHER}`)).toBe(`/admin/requests/${OTHER}`)
  })
  test('기존 query를 보존하고 정확히 org key 하나로 scope를 전달한다', () => {
    expect(adminPath('/admin/nodes?tab=ips', SCOPE)).toBe(
      `/admin/nodes?tab=ips&org=${SCOPE}`,
    )
    expect(adminPaths.vmDetail(OTHER, SCOPE)).toBe(`/admin/vms/${OTHER}?org=${SCOPE}`)
    expect(adminPaths.llmKeyDetail(OTHER, SCOPE)).toBe(
      `/admin/llm/keys/${OTHER}?org=${SCOPE}`,
    )
    expect(adminPaths.llmAccountDetail(OTHER, SCOPE)).toBe(
      `/admin/llm/accounts/${OTHER}?org=${SCOPE}`,
    )
    expect(adminPaths.llmUsage(SCOPE, OTHER, 30)).toBe(
      `/admin/llm/usage?workspaceId=${OTHER}&days=30&org=${SCOPE}`,
    )
    expect(adminPaths.llmKeys(SCOPE, OTHER)).toBe(
      `/admin/llm/keys?workspaceId=${OTHER}&org=${SCOPE}`,
    )
    expect(adminPaths.vms(SCOPE, OTHER)).toBe(
      `/admin/vms?workspaceId=${OTHER}&org=${SCOPE}`,
    )
  })

  test('전체 플랫폼은 org만 제거하고 다른 query는 유지한다', () => {
    expect(adminPath(`/admin/vms?org=${SCOPE}&workspaceId=${OTHER}`, undefined)).toBe(
      `/admin/vms?workspaceId=${OTHER}`,
    )
  })
})

describe('터미널 팝업 주소', () => {
  test('팝업 주소와 창 이름은 VM마다 고정된다', () => {
    expect(terminalWindowPath(uuid(56))).toBe(`/terminal/${uuid(56)}`)
    expect(terminalWindowName(uuid(56))).toBe(`pickle-terminal-${uuid(56)}`)
  })

  test('UUID 경로만 팝업으로 인정한다', () => {
    expect(parseTerminalWindowVmId(`/terminal/${uuid(56)}`)).toBe(uuid(56))
    expect(parseTerminalWindowVmId(`/terminal/${uuid(56)}/`)).toBe(uuid(56))
  })

  test('브리지가 소유한 /terminal/ws 는 팝업 주소가 아니다', () => {
    // nginx가 이 경로를 정확 일치로 브리지에 넘긴다 — SPA 분기에 걸리면 안 된다.
    expect(parseTerminalWindowVmId('/terminal/ws')).toBeNull()
    expect(parseTerminalWindowVmId('/terminal')).toBeNull()
    expect(parseTerminalWindowVmId('/console/vms')).toBeNull()
    expect(parseTerminalWindowVmId(`/terminal/${uuid(56)}/extra`)).toBeNull()
  })
})
