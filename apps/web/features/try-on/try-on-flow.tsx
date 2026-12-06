'use client';

import Link from 'next/link';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { TryOnResultSummary, TryOnSourceImageSummary } from '@repo/types';
import { CameraFlow } from './camera-flow';
import { validateTryOnPhoto } from './client-validator';
import { ConsentGate } from './consent-gate';
import { ProgressView } from './progress-view';
import { ResultView } from './result-view';
import { UploadFlow } from './upload-flow';
import { useTryOnJob } from './use-try-on-job';
import styles from './try-on-flow.module.css';

interface TryOnFlowProps {
  /** Current consent version, owned by the API contract and passed from the server. */
  consentVersion: string;
  initialJobId: string | null;
  initialSourceImages: TryOnSourceImageSummary[];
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

function resolveSelectedSourceImageId(
  sourceImages: TryOnSourceImageSummary[],
): string | null {
  return sourceImages.find((item) => item.isDefault)?.id ?? sourceImages[0]?.id ?? null;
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

async function createSourceImageFromFile(
  file: File,
  consentVersion: string,
): Promise<{ sourceImage: TryOnSourceImageSummary }> {
  const objectKey = await uploadSourcePhoto(file);
  const response = await fetch('/api/try-on/source-images', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      objectKey,
      consentVersion,
    }),
  });

  const payload = (await response.json()) as
    | { sourceImage: TryOnSourceImageSummary }
    | { error?: string; code?: string };

  if (!response.ok || !('sourceImage' in payload)) {
    throw toRequestError(payload, 'Failed to save that photo.');
  }

  return payload;
}

/** An error from a try-on BFF route, with the API's stable code when present. */
class TryOnRequestError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
  ) {
    super(message);
    this.name = 'TryOnRequestError';
  }
}

function toRequestError(payload: unknown, fallback: string): TryOnRequestError {
  const body = (payload ?? {}) as { error?: unknown; code?: unknown };
  return new TryOnRequestError(
    typeof body.error === 'string' ? body.error : fallback,
    typeof body.code === 'string' ? body.code : null,
  );
}

export function TryOnFlow({
  consentVersion,
  initialJobId,
  initialSourceImages,
  product,
}: TryOnFlowProps) {
  const router = useRouter();
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jobId, setJobId] = useState(initialJobId);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [sourceImages, setSourceImages] = useState(initialSourceImages);
  const [selectedSourceImageId, setSelectedSourceImageId] = useState<string | null>(
    () => resolveSelectedSourceImageId(initialSourceImages),
  );
  const [cachedResult, setCachedResult] = useState<TryOnResultSummary | null>(null);
  const [isDeletingSourceImage, setIsDeletingSourceImage] = useState(false);
  const [isUpdatingDefault, setIsUpdatingDefault] = useState(false);
  const previewInputRef = useRef<HTMLInputElement | null>(null);
  const { data, error: statusError, isLoading } = useTryOnJob(jobId);

  const currentJob = data?.job ?? null;
  const selectedSourceImage =
    sourceImages.find((item) => item.id === selectedSourceImageId) ?? null;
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
  const canGenerate =
    consentAccepted &&
    (selectedFile !== null || selectedSourceImageId !== null) &&
    !isSubmitting &&
    !hasActiveJob;

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!selectedSourceImageId || sourceImages.some((item) => item.id === selectedSourceImageId)) {
      return;
    }

    setSelectedSourceImageId(resolveSelectedSourceImageId(sourceImages));
  }, [selectedSourceImageId, sourceImages]);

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

    if (!selectedFile && !selectedSourceImageId) {
      setSubmitError('Choose a saved photo or upload a new one first.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setCachedResult(null);

    try {
      let sourceImageId = selectedSourceImageId;

      if (selectedFile) {
        const validation = await validateTryOnPhoto(selectedFile);
        if (!validation.ok) {
          throw new Error(validation.error ?? 'That photo did not pass validation.');
        }

        const created = await createSourceImageFromFile(selectedFile, consentVersion);
        sourceImageId = created.sourceImage.id;
        setSourceImages((current) => {
          const next = current.filter((item) => item.id !== created.sourceImage.id);
          return [created.sourceImage, ...next];
        });
        setSelectedSourceImageId(created.sourceImage.id);
        setSelectedFile(null);
      }

      if (!sourceImageId) {
        throw new Error('Choose a saved photo or upload a new one first.');
      }

      const initiateResponse = await fetch('/api/try-on/initiate', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          productId: product.id,
          sourceImageId,
          consentVersion,
        }),
      });
      const payload = (await initiateResponse.json()) as
        | {
            jobId: string | null;
            cachedResult: TryOnResultSummary | null;
            status: 'pending' | 'done';
          }
        | { error?: string; code?: string };

      if (!initiateResponse.ok || !('status' in payload)) {
        throw toRequestError(payload, 'Failed to start the try-on job.');
      }

      if (payload.cachedResult) {
        setJobId(null);
        setCachedResult(payload.cachedResult);
        router.replace(`/products/${product.slug}/try-on`, { scroll: false });
        return;
      }

      if (!payload.jobId) {
        throw new Error('We could not start the try-on job.');
      }

      setCachedResult(null);
      setJobId(payload.jobId);
      router.replace(`/products/${product.slug}/try-on?jobId=${payload.jobId}`, {
        scroll: false,
      });
    } catch (caughtError) {
      if (caughtError instanceof TryOnRequestError && caughtError.code === 'consent_outdated') {
        // The consent text changed since this page loaded: ask again.
        setConsentAccepted(false);
      }
      setSubmitError(
        caughtError instanceof Error ? caughtError.message : 'Failed to start the try-on job.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteSourceImage(): Promise<void> {
    if (!selectedSourceImageId || isDeletingSourceImage) {
      return;
    }

    const confirmed = window.confirm('Delete this saved photo?');
    if (!confirmed) {
      return;
    }

    setIsDeletingSourceImage(true);
    setSubmitError(null);
    try {
      const response = await fetch(`/api/try-on/source-images/${selectedSourceImageId}`, {
        method: 'DELETE',
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? 'Failed to delete the saved photo.');
      }

      setSourceImages((current) =>
        current.filter((item) => item.id !== selectedSourceImageId),
      );
      setSelectedFile(null);
      setCachedResult(null);
    } catch (caughtError) {
      setSubmitError(
        caughtError instanceof Error ? caughtError.message : 'Failed to delete the saved photo.',
      );
    } finally {
      setIsDeletingSourceImage(false);
    }
  }

  async function handleMakeDefault(): Promise<void> {
    if (!selectedSourceImageId || !selectedSourceImage || selectedSourceImage.isDefault) {
      return;
    }

    setIsUpdatingDefault(true);
    setSubmitError(null);
    try {
      const response = await fetch(
        `/api/try-on/source-images/${selectedSourceImageId}/default`,
        {
          method: 'PATCH',
        },
      );
      const payload = (await response.json()) as
        | { sourceImage: TryOnSourceImageSummary }
        | { error?: string };

      if (!response.ok || !('sourceImage' in payload)) {
        throw new Error(
          'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : 'Failed to update the default photo.',
        );
      }

      setSourceImages((current) =>
        current.map((item) => ({
          ...item,
          isDefault: item.id === payload.sourceImage.id,
        })),
      );
    } catch (caughtError) {
      setSubmitError(
        caughtError instanceof Error ? caughtError.message : 'Failed to update the default photo.',
      );
    } finally {
      setIsUpdatingDefault(false);
    }
  }

  function handleRetry(): void {
    setJobId(null);
    setCachedResult(null);
    setSubmitError(null);
    router.replace(`/products/${product.slug}/try-on`, { scroll: false });
  }

  function handlePreviewFileSelected(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.currentTarget.files?.[0] ?? null;
    handleFileSelected(file);
  }

  function handleFileSelected(file: File | null): void {
    setSelectedFile(file);
    if (file) {
      setCachedResult(null);
    }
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

  const showingLocalPreview = previewUrl !== null;
  const heroPreviewUrl = showingLocalPreview ? previewUrl : selectedSourceImage?.signedImageUrl ?? null;
  const activeResult =
    cachedResult ??
    (hasCompletedJob && currentJob?.signedResultUrl
      ? {
          id: currentJob.id,
          productId: currentJob.productId,
          productSlug: currentJob.productSlug,
          productName: currentJob.productName,
          sourceImageId: currentJob.sourceImageId,
          sourceImageThumbnailUrl: selectedSourceImage?.signedThumbnailUrl ?? null,
          signedResultUrl: currentJob.signedResultUrl,
          createdAt: currentJob.completedAt ?? currentJob.createdAt,
        }
      : null);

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
              Keep one clear portrait on hand, then move through frames without starting over.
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

          {!isLoading && activeResult ? (
            <ResultView
              productId={product.id}
              productSlug={activeResult.productSlug}
              productName={activeResult.productName}
              resultUrl={activeResult.signedResultUrl}
              sourceLabel={cachedResult ? 'Saved match' : 'Ready'}
              onRetry={handleRetry}
            />
          ) : null}

          {!isLoading &&
          currentJob &&
          (currentJob.status === 'failed' || currentJob.status === 'rejected') ? (
            <section className={styles.card}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>
                  {currentJob.status === 'rejected'
                    ? 'Try again with another photo'
                    : 'This try-on did not finish'}
                </h2>
                <p className={styles.sectionBody}>
                  {currentJob.failureReason ??
                    (currentJob.status === 'rejected'
                      ? 'This photo could not be used. Choose a brighter, front-facing photo.'
                      : 'Something went wrong on our side. Your credit was refunded.')}
                </p>
              </div>
              <button type="button" onClick={handleRetry} className={styles.primaryButton}>
                Try again
              </button>
            </section>
          ) : null}

          {!currentJob && !isLoading && !activeResult ? (
            <section className={styles.uploadPanel} aria-label="Choose your try-on photo">
              <div className={styles.photoPreview}>
                {heroPreviewUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={heroPreviewUrl}
                      alt={
                        showingLocalPreview
                          ? 'Selected photo preview'
                          : 'Saved try-on photo preview'
                      }
                      className={styles.previewImage}
                    />
                    <div className={styles.previewBadge}>
                      {showingLocalPreview ? 'New photo' : 'Saved photo'}
                    </div>
                  </>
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
                      <span>Upload your first saved try-on photo</span>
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

              {sourceImages.length > 0 ? (
                <section className={styles.savedPhotoPanel}>
                  <div className={styles.sectionHeader}>
                    <h2 className={styles.savedPhotoTitle}>Your saved photos</h2>
                    <p className={styles.sectionBody}>
                      Reuse a portrait you trust, or upload a new one when you want a different look.
                    </p>
                  </div>
                  <div className={styles.savedPhotoRail}>
                    {sourceImages.map((item) => {
                      const selected = !selectedFile && item.id === selectedSourceImageId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`${styles.savedPhotoButton} ${selected ? styles.savedPhotoButtonActive : ''}`}
                          onClick={() => {
                            setSelectedFile(null);
                            setSelectedSourceImageId(item.id);
                            setCachedResult(null);
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.signedThumbnailUrl}
                            alt="Saved try-on photo thumbnail"
                            className={styles.savedPhotoThumb}
                          />
                          <span>{item.isDefault ? 'Default' : 'Saved photo'}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className={styles.sourceActions}>
                    <button
                      type="button"
                      onClick={() => void handleMakeDefault()}
                      disabled={
                        !selectedSourceImageId ||
                        !selectedSourceImage ||
                        selectedSourceImage.isDefault ||
                        isUpdatingDefault
                      }
                      className={styles.secondaryButton}
                    >
                      {isUpdatingDefault ? 'Updating...' : 'Make default'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSourceImage()}
                      disabled={!selectedSourceImageId || isDeletingSourceImage}
                      className={styles.secondaryButton}
                    >
                      {isDeletingSourceImage ? 'Deleting...' : 'Delete photo'}
                    </button>
                    {showingLocalPreview ? (
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        className={styles.secondaryButton}
                      >
                        Use saved photo
                      </button>
                    ) : null}
                  </div>
                </section>
              ) : null}

              <div className={styles.uploadControls}>
                <UploadFlow disabled={isSubmitting || hasActiveJob} onFileSelected={handleFileSelected} />
                <CameraFlow disabled={isSubmitting || hasActiveJob} onFileSelected={handleFileSelected} />
              </div>

              {selectedFileLabel ? (
                <p className={styles.fileLabel}>Selected: {selectedFileLabel}</p>
              ) : selectedSourceImage ? (
                <p className={styles.fileLabel}>
                  Using your saved photo from{' '}
                  {new Date(selectedSourceImage.createdAt).toLocaleDateString()}
                </p>
              ) : null}

              {!selectedFile && selectedSourceImage?.warnings.includes('wearing_glasses') ? (
                <p className={styles.fileLabel} role="note">
                  You are wearing glasses in this photo. Try-ons look most accurate without them.
                </p>
              ) : null}

              <ConsentGate checked={consentAccepted} onChange={setConsentAccepted} />

              <button
                type="button"
                onClick={() => void handleStart()}
                disabled={!canGenerate}
                className={styles.primaryButton}
              >
                {isSubmitting
                  ? 'Preparing...'
                  : selectedSourceImageId && !selectedFile
                    ? 'Try with saved photo'
                    : 'Save photo and generate'}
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
