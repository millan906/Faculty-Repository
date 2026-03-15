'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getStudentProfile, saveStudentProfile, getSavedCourses, type StudentProfile, type SavedCourse } from '@/lib/codename'

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year']

export default function ProfilePage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [courses, setCourses] = useState<SavedCourse[]>([])
  const [editing, setEditing] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [programInput, setProgramInput] = useState('')
  const [yearInput, setYearInput] = useState('')

  useEffect(() => {
    const p = getStudentProfile()
    setProfile(p)
    setCourses(getSavedCourses())
  }, [])

  function startEdit() {
    if (!profile) return
    setNameInput(profile.realName)
    setProgramInput(profile.program)
    setYearInput(profile.year)
    setEditing(true)
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!nameInput.trim() || !programInput.trim() || !yearInput) return
    const updated = saveStudentProfile(nameInput.trim(), programInput.trim(), yearInput)
    setProfile(updated)
    setEditing(false)
  }

  return (
    <div className="page">
      <header className="header">
        <div className="header-left">
          <span style={{ fontWeight: 600, fontSize: 15 }}>My Profile</span>
        </div>
        <Link href="/" className="back-link">← Home</Link>
      </header>

      <div className="container">
        <div className="card mb-4">
          <div className="flex-between mb-4">
            <h2 className="section-title" style={{ marginBottom: 0 }}>Your Identity</h2>
            {profile && !editing && (
              <button onClick={startEdit} className="btn btn-secondary" style={{ fontSize: 12, padding: '4px 12px' }}>Edit</button>
            )}
          </div>

          {!profile ? (
            <p className="text-muted">No profile set up yet. Select a course on the home page to get started.</p>
          ) : editing ? (
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="label">Full Name</label>
                <input type="text" className="input" value={nameInput} onChange={e => setNameInput(e.target.value)} autoFocus />
              </div>
              <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
                <div className="form-group flex-1" style={{ minWidth: 140 }}>
                  <label className="label">Program</label>
                  <input type="text" className="input" value={programInput} onChange={e => setProgramInput(e.target.value)} placeholder="e.g. BSCS" />
                </div>
                <div className="form-group" style={{ minWidth: 140 }}>
                  <label className="label">Year</label>
                  <select className="input" value={yearInput} onChange={e => setYearInput(e.target.value)}>
                    <option value="">Select year</option>
                    {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary">Cancel</button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="flex-between">
                <span className="text-sm">Full Name</span>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{profile.realName}</span>
              </div>
              <div className="flex-between">
                <span className="text-sm">Program</span>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{profile.program}</span>
              </div>
              <div className="flex-between">
                <span className="text-sm">Year</span>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{profile.year}</span>
              </div>
              <div className="flex-between">
                <span className="text-sm">Code Name</span>
                <span className="badge badge-code">{profile.codeName}</span>
              </div>
              <p className="text-sm" style={{ marginTop: 4 }}>Your code name is what other students see. Only your instructor can see your real name.</p>
            </div>
          )}
        </div>

        <h2 className="section-title">My Courses</h2>
        {courses.length === 0 ? (
          <p className="empty-state">No courses yet. Enter a course code on the home page to enroll.</p>
        ) : (
          <div className="list">
            {courses.map(course => (
              <div key={course.id} className="list-item">
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{course.name}</div>
                  <div style={{ fontSize: 11, color: '#9aa3ad', marginTop: 2 }}>{course.code}</div>
                </div>
                <Link href={`/course/${course.code}`} className="btn btn-primary">Open</Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
