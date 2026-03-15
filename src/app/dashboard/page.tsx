'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year']

interface Course {
  id: string
  name: string
  code: string
  program: string | null
  year: string | null
  created_at: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [courses, setCourses] = useState<Course[]>([])
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [program, setProgram] = useState('')
  const [year, setYear] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editCode, setEditCode] = useState('')
  const [editProgram, setEditProgram] = useState('')
  const [editYear, setEditYear] = useState('')
  const [editError, setEditError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchMe()
    fetchCourses()
  }, [])

  async function fetchMe() {
    const res = await fetch('/api/auth/me')
    if (!res.ok) return
    const data = await res.json()
    setEmail(data.email)
  }

  async function fetchCourses() {
    const res = await fetch('/api/courses')
    const data = await res.json()
    setCourses(data.courses || [])
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !code.trim()) return
    setCreating(true)
    setError('')

    const res = await fetch('/api/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), code: code.trim().toUpperCase(), program: program.trim(), year }),
    })
    const data = await res.json()

    if (data.error) {
      setError(data.error)
    } else {
      setName('')
      setCode('')
      setProgram('')
      setYear('')
      fetchCourses()
    }
    setCreating(false)
  }

  function startEdit(course: Course) {
    setEditingId(course.id)
    setEditName(course.name)
    setEditCode(course.code)
    setEditProgram(course.program || '')
    setEditYear(course.year || '')
    setEditError('')
  }

  function cancelEdit() {
    setEditingId(null)
    setEditError('')
  }

  async function handleSaveEdit(id: string) {
    if (!editName.trim() || !editCode.trim()) return
    setSaving(true)
    setEditError('')

    const res = await fetch(`/api/courses/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName.trim(), code: editCode.trim().toUpperCase(), program: editProgram.trim(), year: editYear }),
    })
    const data = await res.json()

    if (data.error) {
      setEditError(data.error)
    } else {
      setEditingId(null)
      fetchCourses()
    }
    setSaving(false)
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this course and all its files?')) return
    await fetch(`/api/courses/${id}`, { method: 'DELETE' })
    fetchCourses()
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/sign-in')
  }

  return (
    <div className="page">
      <header className="header">
        <h1 style={{ fontSize: 18, fontWeight: 700 }}>Instructor Dashboard</h1>
        <div className="flex-center gap-3">
          {email && <span className="text-sm">{email}</span>}
          <button onClick={handleLogout} className="btn btn-secondary">Logout</button>
        </div>
      </header>

      <div className="container">
        {/* Create Course */}
        <div className="card mb-6">
          <h2 className="section-title">Create New Course</h2>
          <form onSubmit={handleCreate}>
            <div className="flex gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
              <input
                type="text"
                className="input flex-1"
                style={{ minWidth: 200 }}
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Course name"
              />
              <input
                type="text"
                className="input"
                style={{ width: 160 }}
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="Course code (e.g. CS101)"
              />
            </div>
            <div className="flex gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
              <input
                type="text"
                className="input flex-1"
                style={{ minWidth: 160 }}
                value={program}
                onChange={e => setProgram(e.target.value)}
                placeholder="Program (e.g. BSCS) — optional"
              />
              <select className="input" style={{ width: 160 }} value={year} onChange={e => setYear(e.target.value)}>
                <option value="">Year — optional</option>
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button type="submit" disabled={creating} className="btn btn-primary">
              {creating ? 'Creating...' : 'Create'}
            </button>
          </form>
          {error && <p className="error mt-2">{error}</p>}
        </div>

        {/* Course List */}
        <h2 className="section-title">Your Courses</h2>
        {courses.length === 0 ? (
          <p className="empty-state">No courses yet. Create one above.</p>
        ) : (
          <div className="list">
            {courses.map(course => (
              <div key={course.id} className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                {editingId === course.id ? (
                  <div>
                    <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
                      <input
                        type="text"
                        className="input flex-1"
                        style={{ minWidth: 160 }}
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        placeholder="Course name"
                        autoFocus
                      />
                      <input
                        type="text"
                        className="input"
                        style={{ width: 140 }}
                        value={editCode}
                        onChange={e => setEditCode(e.target.value)}
                        placeholder="Course code"
                      />
                    </div>
                    <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        className="input flex-1"
                        style={{ minWidth: 160 }}
                        value={editProgram}
                        onChange={e => setEditProgram(e.target.value)}
                        placeholder="Program (e.g. BSCS)"
                      />
                      <select className="input" style={{ width: 140 }} value={editYear} onChange={e => setEditYear(e.target.value)}>
                        <option value="">Any Year</option>
                        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleSaveEdit(course.id)} disabled={saving} className="btn btn-primary">
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                      <button onClick={cancelEdit} className="btn btn-secondary">Cancel</button>
                    </div>
                    {editError && <p className="error mt-2">{editError}</p>}
                  </div>
                ) : (
                  <div className="flex-between">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{course.name}</div>
                      <div className="flex-center gap-2 mt-2" style={{ flexWrap: 'wrap' }}>
                        <span className="badge badge-code">{course.code}</span>
                        {course.program && <span className="badge" style={{ background: '#eef1f4', color: '#4a5568', border: '1px solid #dde3ea' }}>{course.program}</span>}
                        {course.year && <span className="badge" style={{ background: '#eef1f4', color: '#4a5568', border: '1px solid #dde3ea' }}>{course.year}</span>}
                        {!course.program && !course.year && <span style={{ fontSize: 11, color: '#9aa3ad' }}>Open to all</span>}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => startEdit(course)} className="btn btn-secondary">Edit</button>
                      <Link href={`/dashboard/course/${course.id}`} className="btn btn-secondary">Manage</Link>
                      <button onClick={() => handleDelete(course.id)} className="btn btn-danger">Delete</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
