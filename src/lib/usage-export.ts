/** Longest inclusive range the server accepts for one export. */
const MAX_DAYS = 366

function inclusiveDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1
}

/** Client-side check of the period; the server repeats it and stays the authority. */
export function exportPeriodError(from: string, to: string, today: string): string | null {
  if (!from || !to) return '시작일과 종료일을 입력해 주세요.'
  if (from > to) return '시작일은 종료일보다 늦을 수 없어요.'
  if (to > today) return '종료일은 오늘(KST)까지 선택할 수 있어요.'
  if (inclusiveDays(from, to) > MAX_DAYS) return `내보내기 기간은 최대 ${MAX_DAYS}일이에요.`
  return null
}
