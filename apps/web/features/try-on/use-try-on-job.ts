'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TryOnJobResponse } from '@repo/types';

interface UseTryOnJobResult {
  data: TryOnJobResponse | null;
  error: string | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

export function useTryOnJob(jobId: string | null): UseTryOnJobResult {
  const [data, setData] = useState<TryOnJobResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async (): Promise<void> => {
    if (!jobId) {
      setData(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`/api/try-on/${jobId}`, {
        method: 'GET',
        cache: 'no-store',
      });
      const payload = (await response.json()) as TryOnJobResponse | { error?: string };

      if (!response.ok || !('job' in payload)) {
        throw new Error(
          'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : 'Failed to load try-on status.',
        );
      }

      setData(payload);
      setError(null);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Failed to load try-on status.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [jobId]);

  const shouldPoll = useMemo(() => {
    return data?.job.status === 'pending' || data?.job.status === 'processing' || (!data && !!jobId);
  }, [data, jobId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!shouldPoll || !jobId) {
      return;
    }

    const interval = window.setInterval(() => {
      void refresh();
    }, 3000);

    return () => {
      window.clearInterval(interval);
    };
  }, [jobId, refresh, shouldPoll]);

  return {
    data,
    error,
    isLoading,
    refresh,
  };
}
