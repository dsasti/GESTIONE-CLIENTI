import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { firestoreCreateGiftCard, firestoreDeductGiftCard } from '@/lib/firestore-db';

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const gift_card = await firestoreCreateGiftCard(body);
    return NextResponse.json({ gift_card });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Non autorizzato';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const { gift_card_id, deduct_amount, description } = await request.json();
    const gift_card = await firestoreDeductGiftCard({
      giftCardId: gift_card_id,
      deductAmount: Number(deduct_amount || 0),
      adminId: admin.id,
      description,
    });
    return NextResponse.json({ gift_card });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 400 });
  }
}
