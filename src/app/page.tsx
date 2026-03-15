'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getStudentProfile, saveStudentProfile, getSavedCourses, saveCourse, type StudentProfile } from '@/lib/codename'

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year']

interface Course { id: string; name: string; program: string | null; year: string | null }

export default function HomePage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [nameInput, setNameInput] = useState('')
  const [programInput, setProgramInput] = useState('')
  const [yearInput, setYearInput] = useState('')

  const [allCourses, setAllCourses] = useState<Course[]>([])
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [codeInput, setCodeInput] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  const router = useRouter()

  useEffect(() => {
    const p = getStudentProfile()
    if (p && p.program && p.year) {
      setProfile(p)
      loadCourses()
    }
    setUnlockedIds(new Set(getSavedCourses().map(c => c.id)))
  }, [])

  async function loadCourses() {
    setLoading(true)
    const res = await fetch('/api/courses/public')
    const data = await res.json()
    setAllCourses(data.courses || [])
    setLoading(false)
  }

  function handleSetupSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!nameInput.trim() || !programInput.trim() || !yearInput) return
    const p = saveStudentProfile(nameInput.trim(), programInput.trim(), yearInput)
    setProfile(p)
    loadCourses()
  }

  function getMatchingCourses(p: StudentProfile) {
    if (!p.program || !p.year) return []
    return allCourses.filter(course => {
      const programMatch = !course.program || course.program.toLowerCase() === p.program.toLowerCase()
      const yearMatch = !course.year || course.year === p.year
      return programMatch && yearMatch
    })
  }

  function handleSelectCourse(course: Course) {
    setSelectedCourse(course)
    setCodeInput('')
    setError('')
  }

  async function handleAccess(e: React.FormEvent) {
    e.preventDefault()
    if (!codeInput.trim() || !selectedCourse || !profile) return
    setChecking(true)
    setError('')

    const res = await fetch(`/api/courses/check?code=${codeInput.trim().toUpperCase()}`)
    const data = await res.json()

    if (!data.exists || data.course.id !== selectedCourse.id) {
      setError('Incorrect code. Please try again.')
      setChecking(false)
      return
    }

    saveCourse({ id: selectedCourse.id, name: selectedCourse.name, code: codeInput.trim().toUpperCase() })
    setUnlockedIds(new Set(getSavedCourses().map(c => c.id)))
    router.push(`/course/${codeInput.trim().toUpperCase()}`)
  }

  // ── Profile setup screen ──
  if (!profile) {
    return (
      <main className="center-page">
        <div style={{ width: '100%', maxWidth: 440 }}>
          <div className="text-center mb-8">
            <h1 className="page-title">Course Portal</h1>
            <p className="page-subtitle">Fill in your details to get started</p>
          </div>
          <div className="card">
            <h2 className="section-title">Your Information</h2>
            <form onSubmit={handleSetupSubmit}>
              <div className="form-group">
                <label className="label">Full Name</label>
                <input type="text" className="input" value={nameInput} onChange={e => setNameInput(e.target.value)} placeholder="e.g. Juan dela Cruz" autoFocus />
              </div>
              <div className="form-group">
                <label className="label">Program</label>
                <input type="text" className="input" value={programInput} onChange={e => setProgramInput(e.target.value)} placeholder="e.g. BSCS" />
              </div>
              <div className="form-group">
                <label className="label">Year</label>
                <select className="input" value={yearInput} onChange={e => setYearInput(e.target.value)}>
                  <option value="">Select your year</option>
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <button type="submit" className="btn btn-primary btn-full mt-4">Continue</button>
            </form>
          </div>
          <p className="text-center mt-6 text-sm">
            Are you an instructor?{' '}
            <Link href="/sign-in" className="link">Login here</Link>
          </p>
        </div>
      </main>
    )
  }

  // ── Course list screen ──
  const matchingCourses = getMatchingCourses(profile)

  return (
    <main className="center-page" style={{ justifyContent: 'flex-start', paddingTop: 48 }}>
      <div style={{ width: '100%', maxWidth: 520 }}>
        {/* Header */}
        <div className="flex-between mb-8">
          <div>
            <h1 className="page-title">My Courses</h1>
            <p className="page-subtitle">{profile.program} — {profile.year}</p>
          </div>
          <div className="flex-center gap-3">
            <Link href="/profile" className="text-sm link">Profile</Link>
            <Link href="/sign-in" className="btn btn-secondary" style={{ fontSize: 12 }}>Instructor</Link>
          </div>
        </div>

        {loading ? (
          <p className="text-muted">Loading courses...</p>
        ) : matchingCourses.length === 0 ? (
          <p className="empty-state">No courses available for your program and year yet.</p>
        ) : (
          <div className="list" style={{ marginBottom: 24 }}>
            {matchingCourses.map(course => (
              <div
                key={course.id}
                className="list-item"
                onClick={() => !unlockedIds.has(course.id) && handleSelectCourse(course)}
                style={{ cursor: unlockedIds.has(course.id) ? 'default' : 'pointer', background: selectedCourse?.id === course.id ? '#f0f4f9' : undefined }}
              >
                <span style={{ fontWeight: 600, fontSize: 14 }}>{course.name}</span>
                {unlockedIds.has(course.id) ? (
                  <Link
                    href={`/course/${getSavedCourses().find(c => c.id === course.id)?.code}`}
                    className="btn btn-primary"
                    onClick={e => e.stopPropagation()}
                  >
                    Open
                  </Link>
                ) : (
                  <button
                    onClick={e => { e.stopPropagation(); handleSelectCourse(course) }}
                    className={`btn ${selectedCourse?.id === course.id ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    {selectedCourse?.id === course.id ? 'Selected' : 'Enter Code'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Code entry */}
        {selectedCourse && (
          <div className="card">
            <h2 className="section-title">Enter Code for {selectedCourse.name}</h2>
            <form onSubmit={handleAccess}>
              <div className="form-group">
                <label className="label">Course Code</label>
                <input
                  type="text"
                  className="input"
                  value={codeInput}
                  onChange={e => setCodeInput(e.target.value)}
                  placeholder="e.g. CS101"
                  autoFocus
                />
              </div>
              {error && <p className="error">{error}</p>}
              <button type="submit" disabled={checking} className="btn btn-primary btn-full mt-4">
                {checking ? 'Checking...' : 'Access Course'}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  )
}
