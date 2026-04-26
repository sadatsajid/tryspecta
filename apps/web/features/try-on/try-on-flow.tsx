'use client';

import Link from 'next/link';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CameraFlow } from './camera-flow';
import { validateTryOnPhoto } from './client-validator';
import { ConsentGate } from './consent-gate';
import { ProgressView } from './progress-view';
import { ResultView } from './result-view';
import { UploadFlow } from './upload-flow';
import { useTryOnJob } from './use-try-on-job';
import styles from './try-on-flow.module.css';

interface TryOnFlowProps {
  initialJobId: string | null;
  product: {
    id: string;
    slug: string;
    name: string;
    description: string;
    category: string;
    priceLabel: string;
    primaryImageUrl: string;
  };
}

async function uploadSourcePhoto(file: File): Promise<string> {
  const uploadTargetResponse = await fetch('/api/try-on/upload-url', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      mimeType: file.type,
      fileName: file.name,
    }),
  });
  const uploadTarget = (await uploadTargetResponse.json()) as
    | {
        objectKey: string;
        uploadUrl: string;
        headers: Record<string, string>;
      }
    | { error?: string };

  if (!uploadTargetResponse.ok || !('uploadUrl' in uploadTarget)) {
    throw new Error(
      'error' in uploadTarget && typeof uploadTarget.error === 'string'
        ? uploadTarget.error
        : 'Failed to prepare the upload.',
    );
  }

  const uploadResponse = await fetch(uploadTarget.uploadUrl, {
    method: 'PUT',
    headers: uploadTarget.headers,
    body: file,
  });

  if (!uploadResponse.ok) {
    throw new Error('The raw photo upload failed. Please try again.');
  }

  return uploadTarget.objectKey;
}

export function TryOnFlow({ initialJobId, product }: TryOnFlowProps) {
  const router = useRouter();
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jobId, setJobId] = useState(initialJobId);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const previewInputRef = useRef<HTMLInputElement | null>(null);
  const { data, error: statusError, isLoading } = useTryOnJob(jobId);

  const currentJob = data?.job ?? null;
  const hasActiveJob =
    currentJob?.status === 'pending' || currentJob?.status === 'processing';
  const hasCompletedJob = currentJob?.status === 'done' && currentJob.signedResultUrl;

  const activeError = submitError ?? statusError;
  const selectedFileLabel = useMemo(() => {
    if (!selectedFile) {
      return null;
    }

    return `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`;
  }, [selectedFile]);
  const canGenerate = consentAccepted && selectedFile && !isSubmitting && !hasActiveJob;

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  async function handleStart(): Promise<void> {
    if (!consentAccepted) {
      setSubmitError('Please confirm the consent statement before starting.');
      return;
    }

    if (!selectedFile) {
      setSubmitError('Choose a photo first.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setSaveState('idle');

    try {
      const validation = await validateTryOnPhoto(selectedFile);
      if (!validation.ok) {
        throw new Error(validation.error ?? 'That photo did not pass validation.');
      }

      const sourceObjectKey = await uploadSourcePhoto(selectedFile);
      const initiateResponse = await fetch('/api/try-on/initiate', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          productId: product.id,
          sourceObjectKey,
          consentVersion: 'v1',
        }),
      });
      const payload = (await initiateResponse.json()) as
        | { jobId: string }
        | { error?: string };

      if (!initiateResponse.ok || !('jobId' in payload)) {
        throw new Error(
          'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : 'Failed to start the try-on job.',
        );
      }

      setJobId(payload.jobId);
      router.replace(`/products/${product.slug}/try-on?jobId=${payload.jobId}`, {
        scroll: false,
      });
    } catch (caughtError) {
      setSubmitError(
        caughtError instanceof Error ? caughtError.message : 'Failed to start the try-on job.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSave(): Promise<void> {
    if (!jobId) {
      return;
    }

    setSaveState('saving');
    try {
      const response = await fetch(`/api/try-on/${jobId}/save`, {
        method: 'POST',
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? 'Failed to save the result.');
      }

      setSaveState('saved');
    } catch (caughtError) {
      setSaveState('idle');
      setSubmitError(
        caughtError instanceof Error ? caughtError.message : 'Failed to save the result.',
      );
    }
  }

  function handleRetry(): void {
    setJobId(null);
    setSelectedFile(null);
    setSubmitError(null);
    setSaveState('idle');
    router.replace(`/products/${product.slug}/try-on`, { scroll: false });
  }

  function handlePreviewFileSelected(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.currentTarget.files?.[0] ?? null;
    setSelectedFile(file);
  }

  function openPreviewFilePicker(): void {
    if (isSubmitting || hasActiveJob) {
      return;
    }

    previewInputRef.current?.click();
  }

  function handlePreviewKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();
    openPreviewFilePicker();
  }

  return (
    <div className={styles.page}>
      <Link href={`/products/${product.slug}`} className={styles.backLink}>
        Back to {product.name}
      </Link>

      <section className={styles.studio} aria-labelledby="try-on-heading">
        <aside className={styles.productPanel} aria-label="Selected frame">
          <div className={styles.productImageWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.primaryImageUrl} alt={product.name} className={styles.productImage} />
          </div>
          <div className={styles.productCopy}>
            <p className={styles.eyebrow}>{product.category}</p>
            <h2 className={styles.productName}>{product.name}</h2>
            <p className={styles.productPrice}>{product.priceLabel}</p>
            <p className={styles.productDescription}>{product.description}</p>
          </div>
        </aside>

        <div className={styles.workPanel}>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>Virtual try-on</p>
            <h1 id="try-on-heading" className={styles.heroTitle}>
              Try on {product.name}
            </h1>
            <p className={styles.heroBody}>
              Upload one clear photo. We&apos;ll place this frame on your face.
            </p>
          </div>

          {isLoading && jobId ? (
            <section className={styles.progressCard}>
              <div className={styles.spinner} aria-hidden="true" />
              <h2 className={styles.sectionTitle}>Loading your try-on</h2>
              <p className={styles.sectionBody}>Checking the latest result for this frame.</p>
            </section>
          ) : null}

          {!isLoading &&
          currentJob &&
          (currentJob.status === 'pending' || currentJob.status === 'processing') ? (
            <ProgressView startedAt={currentJob.startedAt} status={currentJob.status} />
          ) : null}

          {!isLoading && hasCompletedJob && currentJob && currentJob.signedResultUrl ? (
            <ResultView
              jobId={currentJob.id}
              productId={product.id}
              productSlug={currentJob.productSlug}
              productName={currentJob.productName}
              resultUrl={currentJob.signedResultUrl}
              saveState={saveState}
              onRetry={handleRetry}
              onSave={() => void handleSave()}
            />
          ) : null}

          {!isLoading &&
          currentJob &&
          (currentJob.status === 'failed' || currentJob.status === 'rejected') ? (
            <section className={styles.card}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Try again with another photo</h2>
                <p className={styles.sectionBody}>
                  {currentJob.failureReason ??
                    'This try-on did not complete successfully. Choose a brighter, front-facing photo.'}
                </p>
              </div>
              <button type="button" onClick={handleRetry} className={styles.primaryButton}>
                Try again
              </button>
            </section>
          ) : null}

          {!currentJob && !isLoading ? (
            <section className={styles.uploadPanel} aria-label="Upload your photo">
              <div className={styles.photoPreview}>
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewUrl} alt="Selected photo preview" className={styles.previewImage} />
                ) : (
                  <>
                    <div
                      className={styles.previewEmpty}
                      role={isHydrated ? 'button' : undefined}
                      tabIndex={isHydrated ? 0 : undefined}
                      onClick={openPreviewFilePicker}
                      onKeyDown={handlePreviewKeyDown}
                      aria-label={isHydrated ? 'Upload a front-facing photo' : undefined}
                    >
                      <span className={styles.previewIcon} aria-hidden="true">
                        +
                      </span>
                      <span>Upload a front-facing photo</span>
                    </div>
                    {isHydrated ? (
                      <input
                        ref={previewInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePreviewFileSelected}
                        disabled={isSubmitting || hasActiveJob}
                        className={styles.previewInput}
                      />
                    ) : null}
                  </>
                )}
              </div>

              <div className={styles.uploadControls}>
                <UploadFlow disabled={isSubmitting || hasActiveJob} onFileSelected={setSelectedFile} />
                <CameraFlow disabled={isSubmitting || hasActiveJob} onFileSelected={setSelectedFile} />
              </div>

              {selectedFileLabel ? (
                <p className={styles.fileLabel}>Selected: {selectedFileLabel}</p>
              ) : null}

              <ConsentGate checked={consentAccepted} onChange={setConsentAccepted} />

              <button
                type="button"
                onClick={() => void handleStart()}
                disabled={!canGenerate}
                className={styles.primaryButton}
              >
                {isSubmitting ? 'Starting...' : 'Generate try-on'}
              </button>

              {activeError ? <p className={styles.errorText}>{activeError}</p> : null}

              <ul className={styles.guidance} aria-label="Photo tips">
                <li>Face forward.</li>
                <li>Use good light.</li>
                <li>No sunglasses.</li>
              </ul>
            </section>
          ) : null}
        </div>
      </section>
    </div>
  );
}
