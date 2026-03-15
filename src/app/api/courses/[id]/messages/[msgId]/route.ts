import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; msgId: string }> }) {
  const { id, msgId } = await params
  const { content } = await req.json()
  if (!content) return NextResponse.json({ error: 'Missing content' }, { status: 400 })

  const { data, error } = await supabase
    .from('discussion_messages')
    .update({ content })
    .eq('id', msgId)
    .eq('course_id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: data })
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; msgId: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, msgId } = await params
  await supabase.from('discussion_messages').delete().eq('id', msgId).eq('course_id', id)

  return NextResponse.json({ success: true })
}
