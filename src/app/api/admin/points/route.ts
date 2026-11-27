import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { firestoreAdjustPoints } from '@/lib/firestore-db';

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const { user_id, action, purchase_amount, manual_points, description } =
      await request.json();

    const result = await firestoreAdjustPoints({
      userId: user_id,
      action,
      purchaseAmount: purchase_amount ? Number(purchase_amount) : undefined,
      manualPoints: manual_points ? Number(manual_points) : undefined,
      description,
      adminId: admin.id,
    });
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore';
    const status = msg === 'UNAUTHORIZED_ADMIN' ? 401 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
