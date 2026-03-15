import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')
  if (!code) return NextResponse.json({ exists: false })

  const { data } = await supabase.from('courses').select('*').eq('code', code.toUpperCase()).single()
  return NextResponse.json({ exists: !!data, course: data })
}
