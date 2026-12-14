import type { NotificationView } from '../api/queries'
import { uuid } from './msw/ids'

export function accountShortageAlertFixture(): NotificationView {
  return {
    id: uuid(9924),
    event: 'llm.account.allocation_shortage',
    title: 'LLM 사업 계정 배정 부족',
    body: '남은 배정액이 사업 계정 잔액을 넘었어요. 사업 계정에서 확인해 주세요.',
    linkPath: `/admin/llm/accounts/${uuid(410)}?org=${uuid(1)}`,
    importance: 'NORMAL',
    createdAt: '2026-11-01T16:01:00Z',
    readAt: null,
  }
}
