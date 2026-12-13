import AuthForm from '@/components/auth-form';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath =
    typeof params.next === 'string' && params.next.startsWith('/') ? params.next : '/cuenta';

  return <AuthForm mode="login" nextPath={nextPath} />;
}
