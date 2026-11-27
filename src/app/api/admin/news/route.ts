import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { firestorePublishNews } from '@/lib/firestore-db';
import * as webpush from 'web-push';

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const { title, body, image_url, send_push } = await request.json();
    const { post, subscriptions } = await firestorePublishNews({
      title: String(title),
      body: String(body),
      image_url: String(image_url || ''),
      send_push: Boolean(send_push),
      adminId: admin.id,
    });

    let pushSentCount = 0;
    if (
      send_push &&
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY
    ) {
      webpush.setVapidDetails(
        process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
      );
      const payload = JSON.stringify({
        title: post.title,
        body: post.body,
        url: '/app',
      });
      await Promise.allSettled(
        subscriptions.map(async (sub) => {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            payload
          );
          pushSentCount++;
        })
      );
    }

    return NextResponse.json({ post, pushSentCount });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Non autorizzato';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 500 });
  }
}
