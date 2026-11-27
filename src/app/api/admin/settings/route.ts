import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { updateBusinessSettings } from '@/lib/firestore-db';

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin();
    const updates = await request.json();
    const settings = await updateBusinessSettings(updates);
    return NextResponse.json({ settings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Non autorizzato';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 500 });
  }
}
