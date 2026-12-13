'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LogoutButton({ className = 'btn btn-ghost btn-sm' }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <button
      type="button"
      className={className}
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        try {
          await fetch('/api/auth/logout', { method: 'POST' });
        } catch {
          /* ignore */
        }
        router.push('/');
        router.refresh();
      }}
    >
      {loading ? 'Saliendo…' : 'Cerrar sesión'}
    </button>
  );
}
