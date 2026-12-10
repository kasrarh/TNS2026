import { NextResponse } from 'next/server';
import { destroyAdminSession } from '@/lib/auth/adminSession';

export async function POST() {
  try {
    await destroyAdminSession();
  } catch (error) {
    console.error('Error during admin logout:', error);
  }
  return NextResponse.json({ success: true });
}
