import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

const secret = () => new TextEncoder().encode(process.env.JWT_SECRET!)

export async function signToken(payload: { instructorId: string; email: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret())
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, secret())
  return payload as { instructorId: string; email: string }
}

export async function getSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get('session')?.value
  if (!token) return null
  try {
    return await verifyToken(token)
  } catch {
    return null
  }
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(password)) return 'Must contain at least one uppercase letter'
  if (!/[a-z]/.test(password)) return 'Must contain at least one lowercase letter'
  if (!/[0-9]/.test(password)) return 'Must contain at least one number'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Must contain at least one special character'
  return null
}
