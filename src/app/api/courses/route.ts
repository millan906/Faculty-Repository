import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .eq('instructor_id', session.instructorId)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ courses: data })
}

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name, code, program, year } = await req.json()
  if (!name || !code) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const { data: existing } = await supabase.from('courses').select('id').eq('code', code).single()
  if (existing) return NextResponse.json({ error: 'Course code already exists' }, { status: 400 })

  const { data, error } = await supabase
    .from('courses')
    .insert({ name, code, instructor_id: session.instructorId, program: program || null, year: year || null })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ course: data })
}
