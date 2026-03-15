import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { data, error } = await supabase
    .from('discussion_messages')
    .select('*')
    .eq('course_id', id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ messages: data })
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { content, author_name, is_instructor } = await req.json()
  if (!content || !author_name) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  if (content.length > 500) return NextResponse.json({ error: 'Message exceeds 500 characters' }, { status: 400 })

  const { data, error } = await supabase
    .from('discussion_messages')
    .insert({ course_id: id, content, author_name, is_instructor: !!is_instructor })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ message: data })
}
