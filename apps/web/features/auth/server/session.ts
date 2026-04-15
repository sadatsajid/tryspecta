import 'server-only';

import { getServerAuthSession } from '@/lib/auth';

export function getCurrentSession() {
  return getServerAuthSession();
}

export async function getCurrentSessionUserId(): Promise<string | null> {
  const session = await getCurrentSession();
  return session?.user?.id ?? null;
}
