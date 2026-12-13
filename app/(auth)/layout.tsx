import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-shell">
      <div className="auth-brand">
        <Link href="/">
          <span className="brand-mark">MICH LUXE</span>
        </Link>
        <span className="brand-sub">Elegancia atemporal</span>
      </div>
      {children}
    </main>
  );
}
