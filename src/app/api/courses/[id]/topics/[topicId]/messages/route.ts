import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(req: Request, { params }: { params: Promise<{ id: string; topicId: string }> }) {
  const { topicId } = await params
  const { data, error } = await supabase
    .from('discussion_messages')
    .select('*')
    .eq('topic_id', topicId)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ messages: data })
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string; topicId: string }> }) {
  const { id, topicId } = await params
  const { content, author_name, code_name, is_instructor, reply_to_id } = await req.json()
  if (!content || !author_name) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  if (content.length > 500) return NextResponse.json({ error: 'Message exceeds 500 characters' }, { status: 400 })

  // Check topic is open
  const { data: topic } = await supabase.from('discussion_topics').select('*').eq('id', topicId).single()
  if (!topic) return NextResponse.json({ error: 'Topic not found' }, { status: 404 })

  const now = new Date()
  if (!topic.is_open) return NextResponse.json({ error: 'This topic is closed' }, { status: 403 })
  if (topic.opens_at && new Date(topic.opens_at) > now) return NextResponse.json({ error: 'This topic is not open yet' }, { status: 403 })
  if (topic.closes_at && new Date(topic.closes_at) < now) return NextResponse.json({ error: 'This topic has closed' }, { status: 403 })

  const { data, error } = await supabase
    .from('discussion_messages')
    .insert({ course_id: id, topic_id: topicId, content, author_name, code_name: code_name || null, is_instructor: !!is_instructor, reply_to_id: reply_to_id || null })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: data })
}
