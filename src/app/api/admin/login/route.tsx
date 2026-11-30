import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { createAdminSession } from '@/lib/auth/adminSession';
import { verifyPassword } from '@/lib/auth/password';
import { COLLECTIONS, DB_NAME, type UserDocument } from '@/lib/db/schema';

/** Constant-time string comparison (hashing first makes the lengths equal). */
function safeEqual(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // Admin configured in the environment.
    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (
      adminUsername &&
      adminPassword &&
      safeEqual(username, adminUsername) &&
      safeEqual(password, adminPassword)
    ) {
      await createAdminSession(null);
      return NextResponse.json({ success: true });
    }

    // Admin users stored in the database.
    const users = (await clientPromise).db(DB_NAME).collection<UserDocument>(COLLECTIONS.users);
    const user = await users.findOne({
      email: username.trim().toLowerCase(),
      role: 'admin',
      status: 'active',
    });

    if (user?.passwordHash && verifyPassword(password, String(user.passwordHash))) {
      const now = new Date();
      await users.updateOne({ _id: user._id }, { $set: { lastLoginAt: now, updatedAt: now } });
      await createAdminSession(user._id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  } catch (error) {
    console.error('Error during admin login:', error);
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 });
  }
}
