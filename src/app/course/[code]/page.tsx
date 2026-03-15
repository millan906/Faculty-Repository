'use client'

import { useEffect, useState, use, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getStudentProfile, saveStudentProfile, type StudentProfile } from '@/lib/codename'

interface FileItem { id: string; name: string; url: string }
interface Message { id: string; author_name: string; code_name: string | null; content: string; created_at: string; is_instructor: boolean; reply_to_id: string | null }
interface Course { id: string; name: string; code: string }
interface Topic { id: string; title: string; is_open: boolean; opens_at: string | null; closes_at: string | null }

const SEEN_KEY = 'coursePortal_seen_topics'

function getSeenTopics(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')) } catch { return new Set() }
}

function markTopicSeen(topicId: string) {
  try {
    const seen = getSeenTopics()
    seen.add(topicId)
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]))
  } catch {}
}

function isTopicOpen(topic: Topic): boolean {
  const now = new Date()
  if (!topic.is_open) return false
  if (topic.opens_at && new Date(topic.opens_at) > now) return false
  if (topic.closes_at && new Date(topic.closes_at) < now) return false
  return true
}

export default function CoursePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params)
  const router = useRouter()
  const [course, setCourse] = useState<Course | null>(null)
  const [files, setFiles] = useState<FileItem[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [activeTab, setActiveTab] = useState<'files' | 'discussion'>('files')
  const [loading, setLoading] = useState(true)
  const [seenTopics, setSeenTopics] = useState<Set<string>>(new Set())

  // Student profile
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [showNameForm, setShowNameForm] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [programInput, setProgramInput] = useState('')
  const [yearInput, setYearInput] = useState('')

  // Post
  const [content, setContent] = useState('')
  const [posting, setPosting] = useState(false)
  const [postError, setPostError] = useState('')

  // Edit message
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [savingMsg, setSavingMsg] = useState(false)

  const refreshRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/courses/check?code=${code}`)
      const data = await res.json()
      if (!data.exists) { router.push('/'); return }
      setCourse(data.course)
      const [filesRes, topicsRes] = await Promise.all([
        fetch(`/api/courses/${data.course.id}/files`),
        fetch(`/api/courses/${data.course.id}/topics`),
      ])
      setFiles((await filesRes.json()).files || [])
      const allTopics = (await topicsRes.json()).topics || []
      setTopics(allTopics.filter(isTopicOpen))
      setLoading(false)
    }
    load()
  }, [code, router])

  useEffect(() => {
    const p = getStudentProfile()
    if (p) setProfile(p)
    setSeenTopics(getSeenTopics())
  }, [])

  useEffect(() => {
    if (selectedTopic && course) {
      fetchMessages(selectedTopic.id)

      // Auto-refresh every 15 seconds
      refreshRef.current = setInterval(() => {
        fetchMessages(selectedTopic.id)
      }, 15000)
    }
    return () => {
      if (refreshRef.current) clearInterval(refreshRef.current)
    }
  }, [selectedTopic, course])

  async function fetchMessages(topicId: string) {
    const res = await fetch(`/api/courses/${course!.id}/topics/${topicId}/messages`)
    setMessages((await res.json()).messages || [])
  }

  function handleOpenTopic(topic: Topic) {
    markTopicSeen(topic.id)
    setSeenTopics(getSeenTopics())
    setSelectedTopic(topic)
  }

  function handleDiscussionTab() {
    setActiveTab('discussion')
    if (!getStudentProfile()) setShowNameForm(true)
  }

  function handleSaveName(e: React.FormEvent) {
    e.preventDefault()
    if (!nameInput.trim() || !programInput.trim() || !yearInput) return
    const p = saveStudentProfile(nameInput.trim(), programInput.trim(), yearInput)
    setProfile(p)
    setShowNameForm(false)
  }

  async function handlePost(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim() || !course || !selectedTopic || !profile) return
    setPosting(true)
    setPostError('')
    const res = await fetch(`/api/courses/${course.id}/topics/${selectedTopic.id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content.trim(), author_name: profile.realName, code_name: profile.codeName, is_instructor: false }),
    })
    const data = await res.json()
    if (data.error) { setPostError(data.error) } else { setContent('') }
    await fetchMessages(selectedTopic.id)
    setPosting(false)
  }

  function startEditMsg(msg: Message) {
    setEditingMsgId(msg.id)
    setEditContent(msg.content)
  }

  async function handleSaveMsg(msgId: string) {
    if (!editContent.trim() || !course || !selectedTopic) return
    setSavingMsg(true)
    await fetch(`/api/courses/${course.id}/messages/${msgId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: editContent.trim() }),
    })
    setEditingMsgId(null)
    await fetchMessages(selectedTopic.id)
    setSavingMsg(false)
  }

  if (loading) return <div className="center-page"><p className="text-muted">Loading...</p></div>

  return (
    <div className="page">
      <header className="header">
        <div className="header-left">
          <span style={{ fontWeight: 600, fontSize: 15 }}>{course?.name}</span>
          <span className="badge badge-code">{code}</span>
        </div>
        <div className="flex-center gap-3">
          {profile && <Link href="/profile" className="text-sm" style={{ fontStyle: 'italic' }}>You: <strong>{profile.codeName}</strong></Link>}
          <Link href="/" className="back-link">← Home</Link>
        </div>
      </header>

      <div className="container">
        <div className="tabs">
          <button className={`tab ${activeTab === 'files' ? 'active' : ''}`} onClick={() => setActiveTab('files')}>Materials</button>
          <button className={`tab ${activeTab === 'discussion' ? 'active' : ''}`} onClick={handleDiscussionTab}>Discussion</button>
        </div>

        {/* Name entry form */}
        {activeTab === 'discussion' && showNameForm && (
          <div className="card mb-4">
            <h2 className="section-title">Set Up Your Profile</h2>
            <p className="text-sm mb-4">Enter your real name. It will only be visible to your instructor — other students will see a generated code name.</p>
            <form onSubmit={handleSaveName}>
              <div className="form-group">
                <label className="label">Full Name</label>
                <input type="text" className="input" value={nameInput} onChange={e => setNameInput(e.target.value)} placeholder="e.g. Juan dela Cruz" autoFocus />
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
                    {['1st Year','2nd Year','3rd Year','4th Year','5th Year'].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary">Continue</button>
            </form>
          </div>
        )}

        {activeTab === 'files' && (
          <div className="list">
            {files.length === 0 ? (
              <div className="list-item"><span className="empty-state">No materials uploaded yet.</span></div>
            ) : files.map(file => (
              <div key={file.id} className="list-item">
                <div className="flex-center gap-3">
                  <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 12 }}>PDF</span>
                  <span style={{ fontSize: 14 }}>{file.name}</span>
                </div>
                <a href={file.url} target="_blank" rel="noopener noreferrer" download className="btn btn-secondary">Download</a>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'discussion' && !showNameForm && !selectedTopic && (
          <>
            <h2 className="section-title">Open Topics</h2>
            {topics.length === 0 ? (
              <p className="empty-state">No open topics at the moment.</p>
            ) : (
              <div className="list">
                {topics.map(topic => (
                  <div key={topic.id} className="list-item" onClick={() => handleOpenTopic(topic)} style={{ cursor: 'pointer' }}>
                    <div className="flex-center gap-2">
                      {!seenTopics.has(topic.id) && (
                        <span className="badge badge-new">New</span>
                      )}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{topic.title}</div>
                        {topic.closes_at && (
                          <div style={{ fontSize: 11, color: '#9aa3ad', marginTop: 3 }}>
                            Closes: {new Date(topic.closes_at).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                    <button onClick={e => { e.stopPropagation(); handleOpenTopic(topic) }} className="btn btn-primary">Open</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'discussion' && !showNameForm && selectedTopic && (
          <>
            <div className="flex-center gap-3 mb-4">
              <button onClick={() => { setSelectedTopic(null); setMessages([]) }} className="back-link" style={{ background: 'none', border: 'none', cursor: 'pointer' }}>← Topics</button>
              <span className="separator">/</span>
              <span style={{ fontWeight: 600, fontSize: 15 }}>{selectedTopic.title}</span>
              <span style={{ fontSize: 11, color: '#9aa3ad', marginLeft: 'auto' }}>Refreshes every 15s</span>
            </div>

            {profile && (
              <div className="card mb-4">
                <h2 className="section-title">Post a Message</h2>
                <form onSubmit={handlePost}>
                  <textarea className="textarea" value={content} onChange={e => setContent(e.target.value.slice(0, 500))} placeholder="Write a message..." />
                  <div className="flex-between mt-2">
                    <span className={`char-counter ${content.length >= 500 ? 'at-limit' : content.length >= 400 ? 'near-limit' : ''}`}>{content.length}/500</span>
                    <button type="submit" disabled={posting} className="btn btn-primary">{posting ? 'Posting...' : 'Post'}</button>
                  </div>
                  {postError && <p className="error mt-2">{postError}</p>}
                </form>
              </div>
            )}

            {messages.length === 0 ? (
              <p className="empty-state">No messages yet. Be the first to post!</p>
            ) : (() => {
              const topLevel = messages.filter(m => !m.reply_to_id)
              const replies = messages.filter(m => m.reply_to_id)
              return topLevel.map(msg => (
                <div key={msg.id}>
                  <div className={`message ${msg.is_instructor ? 'instructor-message' : ''}`}>
                    <div className="message-header">
                      <span className="message-author">{msg.is_instructor ? 'Instructor' : (msg.code_name || 'Anonymous')}</span>
                      {msg.is_instructor && <span className="badge badge-blue">Instructor</span>}
                      <span className="message-time">{msg.created_at.slice(0, 10)}</span>
                      {!msg.is_instructor && profile && msg.code_name === profile.codeName && (
                        <button onClick={() => startEditMsg(msg)} className="btn btn-ghost" style={{ marginLeft: 8, fontSize: 12, padding: '2px 8px' }}>Edit</button>
                      )}
                    </div>
                    {editingMsgId === msg.id ? (
                      <div className="mt-2">
                        <textarea className="textarea" value={editContent} onChange={e => setEditContent(e.target.value.slice(0, 500))} autoFocus />
                        <div className="flex-between mt-2">
                          <span className={`char-counter ${editContent.length >= 500 ? 'at-limit' : editContent.length >= 400 ? 'near-limit' : ''}`}>{editContent.length}/500</span>
                          <div className="flex gap-2">
                            <button onClick={() => handleSaveMsg(msg.id)} disabled={savingMsg} className="btn btn-primary" style={{ fontSize: 13, padding: '6px 14px' }}>{savingMsg ? 'Saving...' : 'Save'}</button>
                            <button onClick={() => setEditingMsgId(null)} className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 14px' }}>Cancel</button>
                          </div>
                        </div>
                      </div>
                    ) : <p className="message-body">{msg.content}</p>}
                  </div>

                  {/* Instructor replies indented */}
                  {replies.filter(r => r.reply_to_id === msg.id).map(reply => (
                    <div key={reply.id} className="message instructor-message" style={{ marginLeft: 24, marginTop: 6 }}>
                      <div className="message-header">
                        <span style={{ fontSize: 11, color: '#9aa3ad', marginRight: 4 }}>↳</span>
                        <span className="message-author">Instructor</span>
                        <span className="badge badge-blue">Instructor</span>
                        <span className="message-time">{reply.created_at.slice(0, 10)}</span>
                      </div>
                      <p className="message-body">{reply.content}</p>
                    </div>
                  ))}
                </div>
              ))
            })()}
          </>
        )}
      </div>
    </div>
  )
}
