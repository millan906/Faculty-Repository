import bcrypt from 'bcryptjs'
import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'

// Load .env.local
const envPath = path.join(process.cwd(), '.env.local')
const envContent = fs.readFileSync(envPath, 'utf-8')
const env = {}
for (const line of envContent.split('\n')) {
  const eqIndex = line.indexOf('=')
  if (eqIndex > 0) {
    const key = line.slice(0, eqIndex).trim()
    const val = line.slice(eqIndex + 1).trim()
    if (key) env[key] = val
  }
}

const email = process.argv[2]
const password = process.argv[3]

if (!email || !password) {
  console.error('Usage: node scripts/create-instructor.mjs <email> <password>')
  console.error('Example: node scripts/create-instructor.mjs you@example.com MyPass@123')
  process.exit(1)
}

// Validate password
function validatePassword(pw) {
  if (pw.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(pw)) return 'Must contain at least one uppercase letter'
  if (!/[a-z]/.test(pw)) return 'Must contain at least one lowercase letter'
  if (!/[0-9]/.test(pw)) return 'Must contain at least one number'
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Must contain at least one special character (!@#$% etc.)'
  return null
}

const pwError = validatePassword(password)
if (pwError) {
  console.error('Password error:', pwError)
  process.exit(1)
}

const supabase = createClient(
  env['NEXT_PUBLIC_SUPABASE_URL'],
  env['NEXT_PUBLIC_SUPABASE_ANON_KEY']
)

console.log('Hashing password...')
const passwordHash = await bcrypt.hash(password, 10)

const { error } = await supabase
  .from('instructors')
  .insert({ email: email.toLowerCase(), password_hash: passwordHash })

if (error) {
  if (error.code === '23505') {
    console.error('An instructor with this email already exists.')
  } else {
    console.error('Error creating instructor:', error.message)
  }
  process.exit(1)
}

console.log('✓ Instructor account created for:', email)
console.log('You can now log in at /sign-in')
