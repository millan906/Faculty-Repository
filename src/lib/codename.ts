const adjectives = ['Swift', 'Bold', 'Quiet', 'Bright', 'Calm', 'Sharp', 'Clear', 'Deep', 'Wise', 'Keen', 'Steady', 'Noble', 'Brave', 'Cool', 'Crisp']
const nouns = ['Sage', 'Scribe', 'Scholar', 'Quill', 'Mind', 'Lens', 'Spark', 'Hawk', 'Fox', 'Owl', 'Reed', 'Brook', 'Peak', 'Star', 'Wave']

export function generateCodeName(): string {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)]
  const noun = nouns[Math.floor(Math.random() * nouns.length)]
  const num = Math.floor(Math.random() * 90) + 10
  return `${adj}${noun}${num}`
}

export interface StudentProfile {
  realName: string
  codeName: string
  program: string
  year: string
}

export function getStudentProfile(): StudentProfile | null {
  if (typeof window === 'undefined') return null
  const stored = localStorage.getItem('coursePortal_student')
  if (!stored) return null
  try { return JSON.parse(stored) } catch { return null }
}

export function saveStudentProfile(realName: string, program: string, year: string): StudentProfile {
  const existing = getStudentProfile()
  const codeName = existing?.codeName || generateCodeName()
  const profile = { realName, codeName, program, year }
  localStorage.setItem('coursePortal_student', JSON.stringify(profile))
  return profile
}

export interface SavedCourse {
  id: string
  name: string
  code: string
}

const COURSES_KEY = 'coursePortal_my_courses'

export function getSavedCourses(): SavedCourse[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(COURSES_KEY) || '[]') } catch { return [] }
}

export function saveCourse(course: SavedCourse): void {
  const existing = getSavedCourses()
  if (existing.find(c => c.id === course.id)) return
  localStorage.setItem(COURSES_KEY, JSON.stringify([...existing, course]))
}
