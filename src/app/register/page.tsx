import RegistrationForm from '@/components/RegistrationForm';
import Link from 'next/link';

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-8 px-4">
      <RegistrationForm />
      <p className="text-center text-xs text-slate-500 mt-4">
        Hai già una tessera?{' '}
        <Link href="/login" className="text-blue-600 font-medium hover:underline">
          Accedi qui
        </Link>
      </p>
    </main>
  );
}
