import { describe, expect, test } from 'vitest'
import { accountShortageAlertFixture } from '../test/account-shortage-alert-fixture'
import { uuid } from '../test/msw/ids'
import { usageAlertFixture } from '../test/usage-alert-fixture'
import { reauthorizedNotificationPath } from './notification-reader'

describe('navigation for reauthorized notifications', () => {
  const shortage = accountShortageAlertFixture()
  const usage = usageAlertFixture()
  const detail = `/admin/llm/accounts/${uuid(410)}`
  const org = uuid(1)

  test('accepts the account or usage path for the matching notification', () => {
    expect(reauthorizedNotificationPath(shortage, shortage)).toBe(`${detail}?org=${org}`)
    expect(reauthorizedNotificationPath(usage, usage)).toBe(usage.linkPath)
  })

  test.each([
    ['external URL', `https://example.test${detail}?org=${org}`],
    ['protocol-relative URL', `//example.test${detail}?org=${org}`],
    ['wrong detail route', `/admin/requests/${uuid(410)}?org=${org}`],
    ['malformed account ID', `/admin/llm/accounts/410?org=${org}`],
    ['missing institution', detail],
    ['malformed institution ID', `${detail}?org=1`],
    ['duplicate institution', `${detail}?org=${org}&org=${org}`],
    ['extra query parameter', `${detail}?org=${org}&returnTo=/admin`],
    ['fragment', `${detail}?org=${org}#accounts`],
    ['trailing whitespace', `${detail}?org=${org}\n`],
  ])('rejects an account shortage link with %s', (_description, linkPath) => {
    expect(reauthorizedNotificationPath(shortage, { ...shortage, linkPath })).toBeNull()
  })

  test('rejects a valid path from a different notification or event', () => {
    expect(reauthorizedNotificationPath(shortage, { ...shortage, id: uuid(4000) })).toBeNull()
    expect(reauthorizedNotificationPath(shortage, { ...usage, id: shortage.id })).toBeNull()
  })
})
