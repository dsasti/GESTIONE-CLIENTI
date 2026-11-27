import { NextResponse, type NextRequest } from 'next/server';

const DEMO_COOKIE_NAME = 'gc_demo_user_id';
const FB_SESSION_COOKIE = 'gc_fb_session';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtectedAdmin = pathname.startsWith('/admin');
  const isProtectedApp = pathname.startsWith('/app');

  if (!isProtectedAdmin && !isProtectedApp) {
    return NextResponse.next();
  }

  const demoUserId = request.cookies.get(DEMO_COOKIE_NAME)?.value;
  const fbSession = request.cookies.get(FB_SESSION_COOKIE)?.value;

  if (!demoUserId && !fbSession) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/app/:path*'],
};
