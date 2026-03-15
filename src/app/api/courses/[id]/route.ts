import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { data, error } = await supabase.from('courses').select('*').eq('id', id).single()
  if (error) return NextResponse.json({ error: error.message }, { status: 404 })
  return NextResponse.json({ course: data })
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { name, code, program, year } = await req.json()
  if (!name || !code) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const { data: existing } = await supabase.from('courses').select('id').eq('code', code).neq('id', id).single()
  if (existing) return NextResponse.json({ error: 'Course code already exists' }, { status: 400 })

  const { data, error } = await supabase
    .from('courses')
    .update({ name, code: code.toUpperCase(), program: program || null, year: year || null })
    .eq('id', id)
    .eq('instructor_id', session.instructorId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ course: data })
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  const { data: files } = await supabase.from('course_files').select('file_path').eq('course_id', id)
  if (files && files.length > 0) {
    await supabase.storage.from('course-files').remove(files.map(f => f.file_path))
  }

  await supabase.from('course_files').delete().eq('course_id', id)
  await supabase.from('discussion_messages').delete().eq('course_id', id)
  await supabase.from('courses').delete().eq('id', id).eq('instructor_id', session.instructorId)

  return NextResponse.json({ success: true })
}
