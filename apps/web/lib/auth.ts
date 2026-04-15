import 'server-only';

import type { NextAuthOptions } from 'next-auth';
import { getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { LoginRequestSchema } from '@repo/validators';
import { loginWithCredentials } from '@/features/auth/server/auth-api';

function getNextAuthSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET?.trim();
  if (!secret) {
    throw new Error(
      '[auth] NEXTAUTH_SECRET is required. Add a stable secret to .env before starting the web app.',
    );
  }
  return secret;
}

function isSessionDecryptionError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const combined = `${error.name} ${error.message}`;
  return /JWEDecryptionFailed|JWT_SESSION_ERROR|decryption operation failed/i.test(
    combined,
  );
}

export const authOptions: NextAuthOptions = {
  secret: getNextAuthSecret(),
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'Email and password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsedCredentials = LoginRequestSchema.safeParse(credentials);
        if (!parsedCredentials.success) {
          return null;
        }

        try {
          const response = await loginWithCredentials(parsedCredentials.data);
          return {
            id: response.user.id,
            email: response.user.email,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.email = user.email;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      if (session.user && token.email) {
        session.user.email = token.email;
      }

      return session;
    },
  },
};

export async function getServerAuthSession() {
  try {
    return await getServerSession(authOptions);
  } catch (error) {
    if (isSessionDecryptionError(error)) {
      console.warn(
        '[auth] Ignoring stale or invalid NextAuth session cookie. Treating request as signed out.',
      );
      return null;
    }

    throw error;
  }
}
