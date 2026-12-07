import { createHash } from 'node:crypto';

const PRODUCT_NAME_PLACEHOLDER = '{productName}';

/**
 * Edit this template to change the prompt. The prompt version used in the
 * result cache key is derived from it, so stale cached results can never be
 * served for a new prompt.
 *
 * @internal Exported for tests.
 */
export const TRY_ON_PROMPT_TEMPLATE = [
  'Edit the first image so the person is wearing the eyewear shown in the second image.',
  'Preserve the person identity, facial features, hair, skin tone, expression, pose, and background naturally.',
  'Match the frame shape and color faithfully.',
  'Do not change the person into someone else.',
  `The eyewear product name is "${PRODUCT_NAME_PLACEHOLDER}".`,
].join(' ');

/** @internal Exported for tests. */
export function derivePromptVersion(template: string): string {
  return `p-${createHash('sha256').update(template).digest('hex').slice(0, 12)}`;
}

export const TRY_ON_PROMPT_VERSION = derivePromptVersion(
  TRY_ON_PROMPT_TEMPLATE,
);

export function buildTryOnPrompt(productName: string): string {
  return TRY_ON_PROMPT_TEMPLATE.replace(
    PRODUCT_NAME_PLACEHOLDER,
    () => productName,
  );
}
