import { createHash } from 'node:crypto';
import { generateWithFal } from '../integrations/generation/fal.provider';
import { generateWithGemini } from '../integrations/generation/gemini.provider';
import type {
  TryOnGenerationInput,
  TryOnGenerationResult,
} from '../integrations/generation/generation.types';

export interface EvalCandidate {
  /** Filesystem-safe and stable for the same provider and model. */
  id: string;
  provider: 'gemini' | 'fal';
  /** Gemini model name or FAL endpoint URL. */
  model: string;
  generate(input: TryOnGenerationInput): Promise<TryOnGenerationResult>;
}

function candidateId(provider: string, model: string): string {
  const slug = model
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const hash = createHash('sha256').update(model).digest('hex').slice(0, 6);
  return `${provider}-${slug}-${hash}`;
}

/** Parses `gemini:<model>` or `fal:<endpoint url>`. */
export function parseCandidate(spec: string): EvalCandidate {
  const separator = spec.indexOf(':');
  const provider = spec.slice(0, separator).trim();
  const model = spec.slice(separator + 1).trim();
  if (separator <= 0 || !model) {
    throw new Error(
      `Invalid candidate "${spec}". Use gemini:<model> or fal:<endpoint url>.`,
    );
  }

  if (provider === 'gemini') {
    return {
      id: candidateId(provider, model),
      provider,
      model,
      generate: (input) => generateWithGemini(model, input),
    };
  }

  if (provider === 'fal') {
    if (!/^https:\/\//.test(model)) {
      throw new Error(`FAL candidate "${spec}" must be an https endpoint URL.`);
    }

    return {
      id: candidateId(provider, model),
      provider,
      model,
      generate: (input) => generateWithFal(model, input),
    };
  }

  throw new Error(
    `Unknown provider "${provider}" in candidate "${spec}". Use gemini or fal.`,
  );
}
