import { useEffect, useState } from 'react'

export type ConsoleTheme = 'light' | 'dark'

/** 콘솔 화면 테마를 브라우저에 유지한다. 값이 없으면 OS 설정을 따른다. */
export const THEME_KEY = 'pickle_theme'

function loadTheme(): ConsoleTheme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Web Storage가 막혀도 OS 설정으로 그린다.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * 콘솔 셸이 떠 있는 동안만 `<html data-theme>`을 건다. 랜딩과 인증 화면은 자체
 * 테마를 쓰므로 셸이 사라지면 속성을 지운다. 모달처럼 body로 portal되는 요소도
 * html에서 상속받아야 해서 셸 루트가 아니라 html에 건다.
 */
export function useConsoleTheme(): [ConsoleTheme, () => void] {
  const [theme, setTheme] = useState(loadTheme)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    return () => {
      delete root.dataset.theme
    }
  }, [theme])

  const toggle = () =>
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch {
        // 저장이 막혀도 이번 화면에서는 바뀐다.
      }
      return next
    })

  return [theme, toggle]
}
