import { Link } from 'react-router'
import { CourseGuidance } from '../components/course-guidance/CourseGuidance'
import { consolePaths } from '../lib/paths'

export function CourseGuidancePage() {
  return <div className="min-w-0 space-y-5">
    <nav className="flex flex-wrap gap-4 text-sm">
      <Link to={consolePaths.dashboard(null)} className="text-primary-700 hover:underline">← 대시보드</Link>
      <Link to={consolePaths.workspaces} className="text-primary-700 hover:underline">내 워크스페이스</Link>
    </nav>
    <h1 className="text-2xl font-bold text-foreground-primary">수업 공간과 받은 리소스</h1>
    <CourseGuidance />
  </div>
}
