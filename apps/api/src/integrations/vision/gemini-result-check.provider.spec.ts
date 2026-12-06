import { parseResultCheckResponse } from './gemini-result-check.provider';
import { ResultCheckUnavailableError } from './result-check.types';

function geminiReply(text: string) {
  return { candidates: [{ content: { parts: [{ text }] } }] };
}

const VALID = {
  samePerson: true,
  eyewearPresent: true,
  frameMatchesProduct: false,
  naturalLooking: true,
  overallRating: 4,
};

describe('parseResultCheckResponse', () => {
  it('parses a valid structured reply', () => {
    expect(
      parseResultCheckResponse(geminiReply(JSON.stringify(VALID))),
    ).toEqual(VALID);
  });

  it.each([
    ['no candidates (blocked)', { promptFeedback: { blockReason: 'SAFETY' } }],
    ['empty text', geminiReply('')],
    ['not JSON', geminiReply('Looks great!')],
    ['missing fields', geminiReply(JSON.stringify({ samePerson: true }))],
    [
      'rating above 5',
      geminiReply(JSON.stringify({ ...VALID, overallRating: 6 })),
    ],
    [
      'rating below 1',
      geminiReply(JSON.stringify({ ...VALID, overallRating: 0 })),
    ],
    [
      'fractional rating',
      geminiReply(JSON.stringify({ ...VALID, overallRating: 3.5 })),
    ],
    [
      'string boolean',
      geminiReply(JSON.stringify({ ...VALID, samePerson: 'yes' })),
    ],
  ])('fails closed on %s', (_label, payload) => {
    expect(() => parseResultCheckResponse(payload)).toThrow(
      ResultCheckUnavailableError,
    );
  });
});
