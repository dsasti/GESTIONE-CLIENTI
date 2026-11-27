import { NextResponse, type NextRequest } from 'next/server';
import { DEMO_COOKIE_NAME } from '@/lib/auth';
import {
  getOrInitBusinessSettings,
  registerCustomerInFirestore,
} from '@/lib/firestore-db';

export async function GET() {
  try {
    const settings = await getOrInitBusinessSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Errore Firestore' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      email,
      first_name,
      last_name,
      phone = '',
      birth_date = null,
      city = '',
      custom_data = {},
      privacy_accepted,
      marketing_accepted = false,
    } = body;

    if (!email || !first_name || !last_name || !privacy_accepted) {
      return NextResponse.json(
        { error: 'Compila tutti i campi obbligatori e accetta la privacy.' },
        { status: 400 }
      );
    }

    const result = await registerCustomerInFirestore({
      email,
      first_name,
      last_name,
      phone,
      birth_date,
      city,
      custom_data,
      privacy_accepted,
      marketing_accepted,
    });

    const res = NextResponse.json(result);
    res.cookies.set(DEMO_COOKIE_NAME, result.profile.id, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Errore durante la registrazione.' },
      { status: 500 }
    );
  }
}
