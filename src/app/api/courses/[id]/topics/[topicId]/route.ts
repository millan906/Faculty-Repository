import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; topicId: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, topicId } = await params
  const body = await req.json()

  const updates: Record<string, unknown> = {}
  if (body.title !== undefined) updates.title = body.title
  if (body.is_open !== undefined) updates.is_open = body.is_open
  if (body.opens_at !== undefined) updates.opens_at = body.opens_at || null
  if (body.closes_at !== undefined) updates.closes_at = body.closes_at || null

  const { data, error } = await supabase
    .from('discussion_topics')
    .update(updates)
    .eq('id', topicId)
    .eq('course_id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ topic: data })
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; topicId: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, topicId } = await params
  await supabase.from('discussion_messages').delete().eq('topic_id', topicId)
  await supabase.from('discussion_topics').delete().eq('id', topicId).eq('course_id', id)

  return NextResponse.json({ success: true })
}
