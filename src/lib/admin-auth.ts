import { headers } from 'next/headers';
import { getAuth } from '@/lib/auth';

export async function requireAdminSession() {
  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error('Unauthorized');
  }

  return session;
}
