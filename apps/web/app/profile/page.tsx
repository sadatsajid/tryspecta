import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { MeResponse } from '@repo/types';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { updateProfileAction } from '@/features/auth/server/actions';
import { getMeForCurrentRequest } from '@/features/auth/server/me-api';
import { isConnectionRefusedError } from '@/lib/server/api-client';
import styles from './profile-page.module.css';

export const metadata: Metadata = {
  title: 'My Profile | TrySpecta',
  description: 'Review your TrySpecta account details.',
};

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender (optional)' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
] as const;

interface ProfilePageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  let me: MeResponse | null = null;
  let serviceUnavailable = false;

  try {
    me = await getMeForCurrentRequest();
  } catch (error) {
    if (isConnectionRefusedError(error)) {
      serviceUnavailable = true;
      console.error('[profile/page] account service is temporarily unavailable', error);
    } else {
      throw error;
    }
  }

  if (!serviceUnavailable && !me) {
    redirect('/login?callbackUrl=/profile');
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const status = getSearchParam(resolvedParams.status);
  const error = getSearchParam(resolvedParams.error);

  return (
    <>
      <MarketingHeader currentUser={me} />
      <main className={styles.page}>
        <section className={styles.card}>
          <p className={styles.eyebrow}>Account</p>
          <h1 className={styles.title}>My profile</h1>
          {serviceUnavailable ? (
            <>
              <p className={styles.lead}>
                The account service is still starting up. If you just launched
                the stack, give the API another moment and refresh this page.
              </p>
              <p className={styles.noticeError}>
                Profile details are temporarily unavailable while the backend
                warms up.
              </p>
            </>
          ) : (
            <>
              <p className={styles.lead}>
                Store the basics now so the rest of the account experience can stop
                guessing from your email address.
              </p>

              {status === 'saved' ? (
                <p className={styles.notice}>Profile updated.</p>
              ) : null}
              {error ? <p className={styles.noticeError}>{error}</p> : null}

              <form className={styles.form} action={updateProfileAction}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="profile-email">
                    Email
                  </label>
                  <input
                    id="profile-email"
                    className={styles.input}
                    value={me?.email ?? ''}
                    disabled
                    readOnly
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="profile-full-name">
                    Full name
                  </label>
                  <input
                    id="profile-full-name"
                    name="fullName"
                    className={styles.input}
                    defaultValue={me?.fullName ?? ''}
                    placeholder="Sadat Sajid"
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="profile-gender">
                    Gender
                  </label>
                  <select
                    id="profile-gender"
                    name="gender"
                    className={styles.select}
                    defaultValue={me?.gender ?? ''}
                  >
                    {GENDER_OPTIONS.map((option) => (
                      <option key={option.value || 'empty'} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button type="submit" className={styles.submit}>
                  Save profile
                </button>
              </form>

              <dl className={styles.details}>
                <div className={styles.row}>
                  <dt>User ID</dt>
                  <dd>{me?.id ?? ''}</dd>
                </div>
                <div className={styles.row}>
                  <dt>Email verified</dt>
                  <dd>{me?.emailVerifiedAt ? 'Yes' : 'No'}</dd>
                </div>
              </dl>
            </>
          )}
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
