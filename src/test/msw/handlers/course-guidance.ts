import { http, HttpResponse } from 'msw'
import type { CourseGuidance } from '../../../api/course-guidance'
import { ACCESS_TOKENS, unauthorizedProblem } from './auth'

/** Current mock memberships only; individual tests supply their own reservations. */
export const courseGuidanceHandlers = [
  http.get('*/api/v1/me/course-guidance', ({ request }) => {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    const profile = ACCESS_TOKENS[token]
    if (!profile) return HttpResponse.json(unauthorizedProblem, { status: 401 })
    const query = new URL(request.url).searchParams
    const response: CourseGuidance = {
      courses: profile.memberships.filter((row) => row.workspaceKind === 'COURSE')
        .map((row) => ({ id: row.workspaceId, name: row.workspaceName, kind: 'COURSE', myRole: row.role })),
      reservations: { content: [], page: Number(query.get('page') ?? 0), size: Number(query.get('size') ?? 20), totalElements: 0, totalPages: 0 },
    }
    return HttpResponse.json(response)
  }),
]
