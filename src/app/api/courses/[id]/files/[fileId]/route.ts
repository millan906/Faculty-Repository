import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; fileId: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, fileId } = await params
  const { file_path } = await req.json()

  await supabase.storage.from('course-files').remove([file_path])
  await supabase.from('course_files').delete().eq('id', fileId).eq('course_id', id)

  return NextResponse.json({ success: true })
}
