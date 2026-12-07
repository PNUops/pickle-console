/** 실시간 현황 화면의 시간 표기. 기준 시각은 응답을 만든 시각이다. */

export const LIVE_REFRESH_MS = 10_000

/** "방금", "40초 전", "3분 전", "1시간 전". */
export function agoLabel(at: string | null | undefined, now: string): string {
  if (!at) return '기록 없음'
  const seconds = Math.max(0, Math.round((Date.parse(now) - Date.parse(at)) / 1000))
  if (seconds < 10) return '방금'
  if (seconds < 60) return `${seconds}초 전`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}분 전`
  return `${Math.floor(minutes / 60)}시간 전`
}

/** 켜진 뒤 지난 시간: "45분", "3시간", "2일". */
export function uptimeLabel(seconds: number | null | undefined): string {
  if (seconds == null) return '알 수 없음'
  if (seconds < 3600) return `${Math.max(1, Math.floor(seconds / 60))}분`
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}시간`
  return `${Math.floor(seconds / 86_400)}일`
}

/** 한국 시간 HH:MM:SS. */
export function clockLabel(at: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).format(new Date(at))
}

/** 사용률 막대 색. 80% 이상은 경고, 95% 이상은 위험. */
export function usageTone(percent: number | null | undefined): 'danger' | 'warning' | 'normal' {
  if (percent == null) return 'normal'
  if (percent >= 95) return 'danger'
  if (percent >= 80) return 'warning'
  return 'normal'
}

/** 기록 시간: "40분", "5시간", "3일 4시간". */
export function hoursLabel(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}분`
  if (hours < 24) return `${Math.floor(hours)}시간`
  const days = Math.floor(hours / 24)
  const rest = Math.floor(hours - days * 24)
  return rest > 0 ? `${days}일 ${rest}시간` : `${days}일`
}
