import { parseCandidate } from './eval.candidates';
import { EvalDatasetError, parseManifest } from './eval.dataset';

describe('parseCandidate', () => {
  it('parses gemini and fal candidates with stable, safe ids', () => {
    const gemini = parseCandidate('gemini:gemini-3-pro-image');
    expect(gemini).toMatchObject({
      provider: 'gemini',
      model: 'gemini-3-pro-image',
    });
    expect(gemini.id).toMatch(/^gemini-gemini-3-pro-image-[0-9a-f]{6}$/);
    expect(parseCandidate('gemini:gemini-3-pro-image').id).toBe(gemini.id);

    const fal = parseCandidate('fal:https://fal.run/fal-ai/some/model');
    expect(fal.provider).toBe('fal');
    expect(fal.id).toMatch(/^fal-fal\.run-fal-ai-some-model-[0-9a-f]{6}$/);
  });

  it.each([
    'gemini',
    'gemini:',
    ':model',
    'openai:gpt-image',
    'fal:http://insecure.example/model',
  ])('rejects %s', (spec) => {
    expect(() => parseCandidate(spec)).toThrow();
  });
});

describe('parseManifest', () => {
  const pair = (id: string) => ({
    id,
    selfie: 'selfies/a.jpg',
    product: { name: 'Aviator', image: 'frames/aviator.png' },
  });

  it('accepts a valid manifest', () => {
    expect(parseManifest({ pairs: [pair('p-1')] }).pairs).toHaveLength(1);
  });

  it('rejects ids that are unsafe in file names', () => {
    expect(() => parseManifest({ pairs: [pair('../escape')] })).toThrow(
      EvalDatasetError,
    );
  });

  it('rejects duplicate ids', () => {
    expect(() => parseManifest({ pairs: [pair('p'), pair('p')] })).toThrow(
      'duplicate pair id "p"',
    );
  });

  it('rejects an empty manifest', () => {
    expect(() => parseManifest({ pairs: [] })).toThrow(EvalDatasetError);
  });
});
