'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface FileItem { id: string; name: string; url: string; file_path: string }

interface Message {
  id: string
  author_name: string
  code_name: string | null
  content: string
  created_at: string
  is_instructor: boolean
  topic_id: string
  reply_to_id: string | null
}

interface Topic {
  id: string
  title: string
  is_open: boolean
  opens_at: string | null
  closes_at: string | null
  created_at: string
}

interface Course { id: string; name: string; code: string }

function getTopicStatus(topic: Topic): 'open' | 'closed' | 'scheduled' {
  const now = new Date()
  if (!topic.is_open) return 'closed'
  if (topic.opens_at && new Date(topic.opens_at) > now) return 'scheduled'
  if (topic.closes_at && new Date(topic.closes_at) < now) return 'closed'
  return 'open'
}

export default function ManageCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [course, setCourse] = useState<Course | null>(null)
  const [files, setFiles] = useState<FileItem[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [uploading, setUploading] = useState(false)
  const [activeTab, setActiveTab] = useState<'files' | 'discussion'>('files')

  // New topic form
  const [newTopicTitle, setNewTopicTitle] = useState('')
  const [newOpensAt, setNewOpensAt] = useState('')
  const [newClosesAt, setNewClosesAt] = useState('')
  const [creatingTopic, setCreatingTopic] = useState(false)

  // Post message
  const [newMessage, setNewMessage] = useState('')
  const [posting, setPosting] = useState(false)

  // Edit message
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [savingMsg, setSavingMsg] = useState(false)

  // Reply
  const [replyingToId, setReplyingToId] = useState<string | null>(null)
  const [replyContent, setReplyContent] = useState('')
  const [postingReply, setPostingReply] = useState(false)

  // Edit topic
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null)
  const [editTopicTitle, setEditTopicTitle] = useState('')
  const [editOpensAt, setEditOpensAt] = useState('')
  const [editClosesAt, setEditClosesAt] = useState('')

  useEffect(() => { fetchCourse(); fetchFiles(); fetchTopics() }, [id])
  useEffect(() => { if (selectedTopic) fetchMessages(selectedTopic.id) }, [selectedTopic])

  async function fetchCourse() {
    const res = await fetch(`/api/courses/${id}`)
    if (!res.ok) { router.push('/dashboard'); return }
    setCourse((await res.json()).course)
  }

  async function fetchFiles() {
    const res = await fetch(`/api/courses/${id}/files`)
    setFiles((await res.json()).files || [])
  }

  async function fetchTopics() {
    const res = await fetch(`/api/courses/${id}/topics`)
    setTopics((await res.json()).topics || [])
  }

  async function fetchMessages(topicId: string) {
    const res = await fetch(`/api/courses/${id}/topics/${topicId}/messages`)
    setMessages((await res.json()).messages || [])
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    await fetch(`/api/courses/${id}/files`, { method: 'POST', body: formData })
    await fetchFiles()
    setUploading(false)
    e.target.value = ''
  }

  async function handleDeleteFile(fileId: string, filePath: string) {
    await fetch(`/api/courses/${id}/files/${fileId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file_path: filePath }),
    })
    fetchFiles()
  }

  async function handleCreateTopic(e: React.FormEvent) {
    e.preventDefault()
    if (!newTopicTitle.trim()) return
    setCreatingTopic(true)
    await fetch(`/api/courses/${id}/topics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTopicTitle.trim(), opens_at: newOpensAt, closes_at: newClosesAt }),
    })
    setNewTopicTitle('')
    setNewOpensAt('')
    setNewClosesAt('')
    fetchTopics()
    setCreatingTopic(false)
  }

  async function handleToggleOpen(topic: Topic) {
    await fetch(`/api/courses/${id}/topics/${topic.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_open: !topic.is_open }),
    })
    fetchTopics()
  }

  async function handleDeleteTopic(topicId: string) {
    if (!confirm('Delete this topic and all its messages?')) return
    await fetch(`/api/courses/${id}/topics/${topicId}`, { method: 'DELETE' })
    if (selectedTopic?.id === topicId) setSelectedTopic(null)
    fetchTopics()
  }

  function startEditTopic(topic: Topic) {
    setEditingTopicId(topic.id)
    setEditTopicTitle(topic.title)
    setEditOpensAt(topic.opens_at ? topic.opens_at.slice(0, 16) : '')
    setEditClosesAt(topic.closes_at ? topic.closes_at.slice(0, 16) : '')
  }

  async function handleSaveTopic(topicId: string) {
    await fetch(`/api/courses/${id}/topics/${topicId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: editTopicTitle.trim(), opens_at: editOpensAt, closes_at: editClosesAt }),
    })
    setEditingTopicId(null)
    fetchTopics()
  }

  async function handlePostMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!newMessage.trim() || !selectedTopic) return
    setPosting(true)
    await fetch(`/api/courses/${id}/topics/${selectedTopic.id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newMessage.trim(), author_name: 'Instructor', is_instructor: true }),
    })
    setNewMessage('')
    await fetchMessages(selectedTopic.id)
    setPosting(false)
  }

  async function handleDeleteMessage(msgId: string) {
    await fetch(`/api/courses/${id}/messages/${msgId}`, { method: 'DELETE' })
    if (selectedTopic) fetchMessages(selectedTopic.id)
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault()
    if (!replyContent.trim() || !selectedTopic || !replyingToId) return
    setPostingReply(true)
    await fetch(`/api/courses/${id}/topics/${selectedTopic.id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: replyContent.trim(), author_name: 'Instructor', is_instructor: true, reply_to_id: replyingToId }),
    })
    setReplyContent('')
    setReplyingToId(null)
    await fetchMessages(selectedTopic.id)
    setPostingReply(false)
  }

  function startEditMsg(msg: Message) {
    setEditingMsgId(msg.id)
    setEditContent(msg.content)
  }

  async function handleSaveMsg(msgId: string) {
    if (!editContent.trim()) return
    setSavingMsg(true)
    await fetch(`/api/courses/${id}/messages/${msgId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: editContent.trim() }),
    })
    setEditingMsgId(null)
    if (selectedTopic) await fetchMessages(selectedTopic.id)
    setSavingMsg(false)
  }

  if (!course) return null

  const statusColors: Record<string, string> = {
    open: '#15803d',
    closed: '#c0392b',
    scheduled: '#b45309',
  }

  return (
    <div className="page">
      <header className="header">
        <div className="header-left">
          <Link href="/dashboard" className="back-link">← Dashboard</Link>
          <span className="separator">/</span>
          <span style={{ fontWeight: 600, fontSize: 15 }}>{course.name}</span>
          <span className="badge badge-code">{course.code}</span>
        </div>
      </header>

      <div className="container">
        <div className="tabs">
          <button className={`tab ${activeTab === 'files' ? 'active' : ''}`} onClick={() => setActiveTab('files')}>Files</button>
          <button className={`tab ${activeTab === 'discussion' ? 'active' : ''}`} onClick={() => setActiveTab('discussion')}>Discussion</button>
        </div>

        {activeTab === 'files' && (
          <>
            <div className="card mb-4">
              <h2 className="section-title">Upload PDF</h2>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
                <span className="btn btn-primary">{uploading ? 'Uploading...' : 'Choose PDF'}</span>
                <input type="file" accept=".pdf" onChange={handleUpload} disabled={uploading} style={{ display: 'none' }} />
                <span className="text-muted">PDF files only</span>
              </label>
            </div>
            <div className="list">
              {files.length === 0 ? (
                <div className="list-item"><span className="empty-state">No files uploaded yet.</span></div>
              ) : files.map(file => (
                <div key={file.id} className="list-item">
                  <div className="flex-center gap-3 min-w-0">
                    <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>PDF</span>
                    <span style={{ fontSize: 14, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                  </div>
                  <div className="flex gap-2" style={{ flexShrink: 0 }}>
                    <a href={file.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">View</a>
                    <button onClick={() => handleDeleteFile(file.id, file.file_path)} className="btn btn-danger">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'discussion' && !selectedTopic && (
          <>
            {/* Create topic */}
            <div className="card mb-4">
              <h2 className="section-title">New Discussion Topic</h2>
              <form onSubmit={handleCreateTopic}>
                <div className="form-group">
                  <label className="label">Topic Title</label>
                  <input type="text" className="input" value={newTopicTitle} onChange={e => setNewTopicTitle(e.target.value)} placeholder="e.g. Assignment 1 Questions" />
                </div>
                <div className="flex gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <label className="label" style={{ marginBottom: 5, display: 'block' }}>Opens At (optional)</label>
                    <input type="datetime-local" className="input" value={newOpensAt} onChange={e => setNewOpensAt(e.target.value)} />
                  </div>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <label className="label" style={{ marginBottom: 5, display: 'block' }}>Closes At (optional)</label>
                    <input type="datetime-local" className="input" value={newClosesAt} onChange={e => setNewClosesAt(e.target.value)} />
                  </div>
                </div>
                <button type="submit" disabled={creatingTopic} className="btn btn-primary">
                  {creatingTopic ? 'Creating...' : 'Create Topic'}
                </button>
              </form>
            </div>

            {/* Topic list */}
            <h2 className="section-title">Topics</h2>
            {topics.length === 0 ? (
              <p className="empty-state">No topics yet.</p>
            ) : (
              <div className="list">
                {topics.map(topic => {
                  const status = getTopicStatus(topic)
                  return (
                    <div key={topic.id} style={{ padding: '14px 20px', borderBottom: '1px solid #eef1f4' }}>
                      {editingTopicId === topic.id ? (
                        <div>
                          <div className="flex gap-2 mb-3" style={{ flexWrap: 'wrap' }}>
                            <input type="text" className="input flex-1" value={editTopicTitle} onChange={e => setEditTopicTitle(e.target.value)} style={{ minWidth: 160 }} />
                          </div>
                          <div className="flex gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
                            <div style={{ flex: 1, minWidth: 180 }}>
                              <label className="label" style={{ marginBottom: 4, display: 'block' }}>Opens At</label>
                              <input type="datetime-local" className="input" value={editOpensAt} onChange={e => setEditOpensAt(e.target.value)} />
                            </div>
                            <div style={{ flex: 1, minWidth: 180 }}>
                              <label className="label" style={{ marginBottom: 4, display: 'block' }}>Closes At</label>
                              <input type="datetime-local" className="input" value={editClosesAt} onChange={e => setEditClosesAt(e.target.value)} />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => handleSaveTopic(topic.id)} className="btn btn-primary">Save</button>
                            <button onClick={() => setEditingTopicId(null)} className="btn btn-secondary">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex-between">
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>{topic.title}</div>
                            <div className="flex-center gap-2 mt-2">
                              <span style={{ fontSize: 11, fontWeight: 600, color: statusColors[status], textTransform: 'uppercase', letterSpacing: '0.5px' }}>● {status}</span>
                              {topic.opens_at && <span style={{ fontSize: 11, color: '#9aa3ad' }}>Opens: {new Date(topic.opens_at).toLocaleString()}</span>}
                              {topic.closes_at && <span style={{ fontSize: 11, color: '#9aa3ad' }}>Closes: {new Date(topic.closes_at).toLocaleString()}</span>}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => setSelectedTopic(topic)} className="btn btn-secondary">View</button>
                            <button onClick={() => startEditTopic(topic)} className="btn btn-secondary">Edit</button>
                            <button onClick={() => handleToggleOpen(topic)} className="btn btn-secondary">
                              {topic.is_open ? 'Close' : 'Open'}
                            </button>
                            <button onClick={() => handleDeleteTopic(topic.id)} className="btn btn-danger">Delete</button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'discussion' && selectedTopic && (
          <>
            <div className="flex-center gap-3 mb-4">
              <button onClick={() => setSelectedTopic(null)} className="back-link" style={{ background: 'none', border: 'none', cursor: 'pointer' }}>← Topics</button>
              <span className="separator">/</span>
              <span style={{ fontWeight: 600, fontSize: 15 }}>{selectedTopic.title}</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: statusColors[getTopicStatus(selectedTopic)], textTransform: 'uppercase' }}>
                ● {getTopicStatus(selectedTopic)}
              </span>
            </div>

            <div className="card mb-4">
              <h2 className="section-title">Post as Instructor</h2>
              <form onSubmit={handlePostMessage}>
                <textarea className="textarea" value={newMessage} onChange={e => setNewMessage(e.target.value.slice(0, 500))} placeholder="Write a message..." />
                <div className="flex-between mt-2">
                  <span className={`char-counter ${newMessage.length >= 500 ? 'at-limit' : newMessage.length >= 400 ? 'near-limit' : ''}`}>{newMessage.length}/500</span>
                  <button type="submit" disabled={posting} className="btn btn-primary">{posting ? 'Posting...' : 'Post'}</button>
                </div>
              </form>
            </div>

            {messages.length === 0 ? (
              <p className="empty-state">No messages yet.</p>
            ) : (() => {
              const topLevel = messages.filter(m => !m.reply_to_id)
              const replies = messages.filter(m => m.reply_to_id)
              return topLevel.map(msg => (
                <div key={msg.id}>
                  <div className={`message ${msg.is_instructor ? 'instructor-message' : ''}`}>
                    <div className="message-header">
                      <span className="message-author">{msg.author_name}</span>
                      {msg.code_name && !msg.is_instructor && (
                        <span style={{ fontSize: 11, color: '#9aa3ad' }}>({msg.code_name})</span>
                      )}
                      {msg.is_instructor && <span className="badge badge-blue">Instructor</span>}
                      <span className="message-time">{msg.created_at.slice(0, 10)}</span>
                      <div className="flex gap-2" style={{ marginLeft: 8 }}>
                        {!msg.is_instructor && (
                          <button onClick={() => { setReplyingToId(msg.id); setReplyContent('') }} className="btn btn-ghost" style={{ fontSize: 12, padding: '2px 8px' }}>Reply</button>
                        )}
                        {msg.is_instructor && (
                          <button onClick={() => startEditMsg(msg)} className="btn btn-ghost" style={{ fontSize: 12, padding: '2px 8px' }}>Edit</button>
                        )}
                        <button onClick={() => handleDeleteMessage(msg.id)} className="btn btn-ghost" style={{ fontSize: 12, padding: '2px 8px', color: '#dc2626' }}>Delete</button>
                      </div>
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

                    {/* Inline reply form */}
                    {replyingToId === msg.id && (
                      <form onSubmit={handleReply} style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #eef1f4' }}>
                        <textarea className="textarea" value={replyContent} onChange={e => setReplyContent(e.target.value.slice(0, 500))} placeholder="Write a reply..." autoFocus style={{ minHeight: 70 }} />
                        <div className="flex-between mt-2">
                          <span className={`char-counter ${replyContent.length >= 500 ? 'at-limit' : replyContent.length >= 400 ? 'near-limit' : ''}`}>{replyContent.length}/500</span>
                          <div className="flex gap-2">
                            <button type="submit" disabled={postingReply} className="btn btn-primary" style={{ fontSize: 13, padding: '6px 14px' }}>{postingReply ? 'Posting...' : 'Post Reply'}</button>
                            <button type="button" onClick={() => setReplyingToId(null)} className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 14px' }}>Cancel</button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>

                  {/* Replies indented */}
                  {replies.filter(r => r.reply_to_id === msg.id).map(reply => (
                    <div key={reply.id} className="message instructor-message" style={{ marginLeft: 24, marginTop: 6 }}>
                      <div className="message-header">
                        <span style={{ fontSize: 11, color: '#9aa3ad', marginRight: 4 }}>↳</span>
                        <span className="message-author">{reply.author_name}</span>
                        <span className="badge badge-blue">Instructor</span>
                        <span className="message-time">{reply.created_at.slice(0, 10)}</span>
                        <div className="flex gap-2" style={{ marginLeft: 8 }}>
                          <button onClick={() => startEditMsg(reply)} className="btn btn-ghost" style={{ fontSize: 12, padding: '2px 8px' }}>Edit</button>
                          <button onClick={() => handleDeleteMessage(reply.id)} className="btn btn-ghost" style={{ fontSize: 12, padding: '2px 8px', color: '#dc2626' }}>Delete</button>
                        </div>
                      </div>
                      {editingMsgId === reply.id ? (
                        <div className="mt-2">
                          <textarea className="textarea" value={editContent} onChange={e => setEditContent(e.target.value.slice(0, 500))} autoFocus />
                          <div className="flex-between mt-2">
                            <span className={`char-counter ${editContent.length >= 500 ? 'at-limit' : editContent.length >= 400 ? 'near-limit' : ''}`}>{editContent.length}/500</span>
                            <div className="flex gap-2">
                              <button onClick={() => handleSaveMsg(reply.id)} disabled={savingMsg} className="btn btn-primary" style={{ fontSize: 13, padding: '6px 14px' }}>{savingMsg ? 'Saving...' : 'Save'}</button>
                              <button onClick={() => setEditingMsgId(null)} className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 14px' }}>Cancel</button>
                            </div>
                          </div>
                        </div>
                      ) : <p className="message-body">{reply.content}</p>}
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
