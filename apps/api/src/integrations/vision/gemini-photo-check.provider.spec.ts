import { parsePhotoCheckResponse } from './gemini-photo-check.provider';
import { PhotoCheckUnavailableError } from './photo-check.types';

function geminiReply(text: string) {
  return { candidates: [{ content: { parts: [{ text }] } }] };
}

describe('parsePhotoCheckResponse', () => {
  it('parses a valid structured reply', () => {
    const result = parsePhotoCheckResponse(
      geminiReply(
        JSON.stringify({
          faceCount: 1,
          primaryFaceFrontal: true,
          eyesVisible: true,
          wearingGlasses: false,
          unsafeContent: false,
        }),
      ),
    );

    expect(result.faceCount).toBe(1);
  });

  it.each([
    ['no candidates (blocked)', { promptFeedback: { blockReason: 'SAFETY' } }],
    ['empty text', geminiReply('')],
    ['not JSON', geminiReply('Sure! The photo looks great.')],
    ['missing fields', geminiReply(JSON.stringify({ faceCount: 1 }))],
    [
      'wrong types',
      geminiReply(
        JSON.stringify({
          faceCount: 'one',
          primaryFaceFrontal: true,
          eyesVisible: true,
          wearingGlasses: false,
          unsafeContent: false,
        }),
      ),
    ],
    [
      'negative face count',
      geminiReply(
        JSON.stringify({
          faceCount: -1,
          primaryFaceFrontal: true,
          eyesVisible: true,
          wearingGlasses: false,
          unsafeContent: false,
        }),
      ),
    ],
  ])('fails closed on %s', (_label, payload) => {
    expect(() => parsePhotoCheckResponse(payload)).toThrow(
      PhotoCheckUnavailableError,
    );
  });
});
