import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import type { GenerationImageInput } from '../integrations/generation/generation.types';
import { ServerValidatorService } from '../modules/try-on/server-validator';
import { TryOnRejectionError } from '../modules/try-on/try-on.errors';
import {
  NORMALIZED_SOURCE_MIME_TYPE,
  normalizeSourceImage,
} from '../modules/try-on/try-on.images';

const PRODUCT_FORMAT_TO_MIME: Record<string, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const manifestSchema = z.object({
  pairs: z
    .array(
      z.object({
        /** Used in file names, so kept filesystem-safe. */
        id: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/),
        /** Relative to the manifest file. */
        selfie: z.string().min(1),
        product: z.object({
          name: z.string().min(1),
          /** Relative to the manifest file. The try-on overlay image. */
          image: z.string().min(1),
        }),
      }),
    )
    .min(1),
});

export interface EvalPair {
  id: string;
  productName: string;
  /** Normalized exactly as production stores a saved photo. */
  source: GenerationImageInput;
  product: GenerationImageInput;
}

/** @internal Exported for tests. */
export class EvalDatasetError extends Error {
  constructor(readonly problems: string[]) {
    super(`Dataset is not usable:\n- ${problems.join('\n- ')}`);
    this.name = 'EvalDatasetError';
  }
}

/** @internal Exported for tests. */
export function parseManifest(raw: unknown): z.infer<typeof manifestSchema> {
  const result = manifestSchema.safeParse(raw);
  if (!result.success) {
    throw new EvalDatasetError(
      result.error.issues.map(
        (issue) => `manifest ${issue.path.join('.')}: ${issue.message}`,
      ),
    );
  }

  const seen = new Set<string>();
  const duplicates = result.data.pairs
    .map((pair) => pair.id)
    .filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
  if (duplicates.length > 0) {
    throw new EvalDatasetError(
      duplicates.map((id) => `duplicate pair id "${id}"`),
    );
  }

  return result.data;
}

/**
 * Loads and checks every pair before any paid call is made. Selfies go through
 * the same upload rules and normalization as production, so a pair that would
 * be rejected in the app is reported here instead of skewing the results.
 */
export async function loadDataset(manifestPath: string): Promise<EvalPair[]> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch (error) {
    throw new EvalDatasetError([
      `cannot read manifest ${manifestPath}: ${error instanceof Error ? error.message : 'unknown'}`,
    ]);
  }

  const manifest = parseManifest(raw);
  const baseDir = dirname(manifestPath);
  const validator = new ServerValidatorService();
  const problems: string[] = [];
  const pairs: EvalPair[] = [];

  for (const pair of manifest.pairs) {
    try {
      const selfie = await readFile(resolve(baseDir, pair.selfie));
      await validator.validate(selfie);
      const normalized = await normalizeSourceImage(selfie);

      const productBuffer = await readFile(
        resolve(baseDir, pair.product.image),
      );
      const { format } = await sharp(productBuffer).metadata();
      const productMimeType = format
        ? PRODUCT_FORMAT_TO_MIME[format]
        : undefined;
      if (!productMimeType) {
        throw new Error(
          `product image format ${format ?? 'unknown'} is not supported`,
        );
      }

      pairs.push({
        id: pair.id,
        productName: pair.product.name,
        source: {
          buffer: normalized.data,
          mimeType: NORMALIZED_SOURCE_MIME_TYPE,
        },
        product: { buffer: productBuffer, mimeType: productMimeType },
      });
    } catch (error) {
      const reason =
        error instanceof TryOnRejectionError
          ? `selfie rejected by upload rules (${error.code})`
          : error instanceof Error
            ? error.message
            : 'unknown';
      problems.push(`pair "${pair.id}": ${reason}`);
    }
  }

  if (problems.length > 0) {
    throw new EvalDatasetError(problems);
  }

  return pairs;
}
