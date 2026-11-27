import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import AdminConsole from '@/components/AdminConsole';

async function AdminGuard() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    redirect('/login');
  }
  return <AdminConsole adminName={`${user.first_name} ${user.last_name}`} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
          Caricamento Admin Console...
        </div>
      }
    >
      <AdminGuard />
    </Suspense>
  );
}
