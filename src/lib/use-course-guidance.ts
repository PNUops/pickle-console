import { useLayoutEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchCourseGuidance, type CourseGuidance } from '../api/course-guidance'
import { getSessionGeneration } from '../api/token'
import { getAuthorityGeneration } from '../api/authority-generation'
import { ApiError } from '../api/problem'
import { useAuth } from '../auth/auth-context'
import { authorityKey } from '../auth/institution-authority'

export const COURSE_GUIDANCE_PAGE_SIZE = 20
export const COURSE_GUIDANCE_POLL_MS = 3000
export const COURSE_GUIDANCE_POLL_WINDOW_MS = 60_000

/** Workspace scope is deliberately absent: this read belongs to the account. */
export function useCourseGuidanceReader(): string | null {
  const { user, status } = useAuth()
  if (status !== 'authenticated' || !user) return null
  const memberships = user.memberships.map((row) => [row.workspaceId, row.role])
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  return JSON.stringify([user.id, getSessionGeneration(), user.status,
    authorityKey(user), memberships, getAuthorityGeneration()])
}

export function courseGuidanceMoving(data: CourseGuidance | undefined): boolean {
  return data?.reservations.content.some((row) => row.requestStatus === 'APPROVED'
    && (row.recipientStatus === 'QUEUED' || row.recipientStatus === 'CREATING'
      || row.resource?.vmStatus === 'CREATING' || row.resource?.vmStatus === 'REBOOTING')) ?? false
}

export function useCourseGuidance(reader: string | null, page: number) {
  const current = useRef(reader)
  useLayoutEffect(() => {
    current.current = reader
    return () => { current.current = null }
  }, [reader])
  const budget = useRef({ reader, page, startedAt: Date.now() })
  useLayoutEffect(() => {
    budget.current = { reader, page, startedAt: Date.now() }
  }, [reader, page])
  const session = getSessionGeneration()
  const query = useQuery({
    queryKey: ['course-guidance', reader, { page, size: COURSE_GUIDANCE_PAGE_SIZE }],
    queryFn: async ({ signal }) => {
      if (!reader || current.current !== reader || getSessionGeneration() !== session) {
        throw new ApiError(null, '로그인 상태가 바뀌었어요. 다시 조회해 주세요.')
      }
      const result = await fetchCourseGuidance(page, COURSE_GUIDANCE_PAGE_SIZE, signal)
      if (signal.aborted || current.current !== reader || getSessionGeneration() !== session) {
        throw new ApiError(null, '로그인 상태가 바뀌었어요. 다시 조회해 주세요.')
      }
      return { reader, result }
    },
    enabled: reader !== null,
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: false,
    refetchInterval: (state) => !state.state.error && state.state.data?.reader === reader
      && courseGuidanceMoving(state.state.data.result)
      && budget.current.reader === reader && budget.current.page === page
      && Date.now() - budget.current.startedAt < COURSE_GUIDANCE_POLL_WINDOW_MS ? COURSE_GUIDANCE_POLL_MS : false,
  })
  // Errors and reader changes close the previous snapshot, including its links.
  const data = query.data?.reader === reader && !query.isError ? query.data.result : undefined
  return { ...query, data, refresh: () => {
    budget.current = { reader, page, startedAt: Date.now() }
    void query.refetch()
  } }
}
