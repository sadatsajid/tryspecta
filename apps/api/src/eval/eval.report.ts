import type { EvalRunMetadata } from './eval.run';
import { MIME_TO_EXTENSION } from './eval.run';
import type { EvalPair } from './eval.dataset';
import {
  formatPercent,
  formatSeconds,
  type CandidateSummary,
  type EvalRecord,
  type GateResult,
} from './eval.scoring';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** One row per successful result, for a reviewer to fill in. */
export function buildRatingsTemplate(records: EvalRecord[]): string {
  const rows = records
    .filter((record) => record.failureCode === null)
    .map((record) => `${record.pairId},${record.candidateId},`);
  return ['pairId,candidateId,rating', ...rows].join('\n') + '\n';
}

/**
 * Side-by-side sheet for rating. Candidates are labelled A, B, C… in a fixed
 * order and the model names are listed at the bottom, so ratings are less
 * swayed by which model produced which image.
 */
export function buildContactSheet(
  metadata: EvalRunMetadata,
  pairs: EvalPair[],
  records: EvalRecord[],
): string {
  const labels = metadata.candidates.map((_, index) =>
    String.fromCharCode(65 + index),
  );
  const byKey = new Map(
    records.map((record) => [`${record.candidateId}/${record.pairId}`, record]),
  );

  const header = [
    '<th>Pair</th><th>Selfie</th><th>Frame</th>',
    ...labels.map((label) => `<th>${label}</th>`),
  ].join('');

  const rows = pairs.map((pair) => {
    const cells = metadata.candidates.map((candidate) => {
      const record = byKey.get(`${candidate.id}/${pair.id}`);
      if (!record?.resultFile) {
        return `<td class="failed">${escapeHtml(record?.failureCode ?? 'missing')}</td>`;
      }

      return `<td><img src="${escapeHtml(record.resultFile)}" loading="lazy"><div>${formatSeconds(record.latencyMs)}</div></td>`;
    });

    return [
      '<tr>',
      `<td>${escapeHtml(pair.id)}<br><small>${escapeHtml(pair.productName)}</small></td>`,
      `<td><img src="inputs/${escapeHtml(pair.id)}-selfie.webp" loading="lazy"></td>`,
      `<td><img src="inputs/${escapeHtml(pair.id)}-product.${MIME_TO_EXTENSION[pair.product.mimeType]}" loading="lazy"></td>`,
      ...cells,
      '</tr>',
    ].join('');
  });

  const legend = metadata.candidates
    .map(
      (candidate, index) =>
        `<li><b>${labels[index]}</b>: <code>${escapeHtml(candidate.id)}</code> (${escapeHtml(candidate.model)})</li>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Try-on eval ${escapeHtml(metadata.startedAt)}</title>
<style>
body { font: 14px system-ui, sans-serif; margin: 24px; }
table { border-collapse: collapse; }
td, th { border: 1px solid #ddd; padding: 6px; vertical-align: top; text-align: center; }
img { width: 220px; display: block; }
.failed { color: #b00020; font-family: monospace; }
details { margin-top: 24px; }
</style>
</head>
<body>
<p>Prompt ${escapeHtml(metadata.promptVersion)}. Rate each result 1 (unusable) to 5 (indistinguishable from a real photo of this person in this frame) in <code>ratings.csv</code>.</p>
<table><thead><tr>${header}</tr></thead><tbody>
${rows.join('\n')}
</tbody></table>
<details><summary>Which candidate is which</summary><ul>${legend}</ul></details>
</body>
</html>
`;
}

export function buildMarkdownReport(
  metadata: EvalRunMetadata,
  summaries: CandidateSummary[],
  gateResults: GateResult[],
): string {
  const models = new Map(
    metadata.candidates.map((candidate) => [candidate.id, candidate.model]),
  );
  const gates = new Map(
    gateResults.map((result) => [result.candidateId, result]),
  );

  const rows = summaries.map((summary) => {
    const gate = gates.get(summary.candidateId);
    const failures = Object.entries(summary.failuresByCode)
      .map(([code, count]) => `${code} ×${count}`)
      .join(', ');
    return `| \`${models.get(summary.candidateId) ?? summary.candidateId}\` | ${summary.samples} | ${formatPercent(summary.failureRate)}${failures ? ` (${failures})` : ''} | ${summary.reframed} | ${formatSeconds(summary.p50LatencyMs)} | ${formatSeconds(summary.p95LatencyMs)} | ${summary.meanScore === null ? 'n/a' : summary.meanScore.toFixed(2)} (${summary.rated} rated) | ${gate?.passed ? 'pass' : `fail: ${gate?.reasons.join('; ') ?? 'not evaluated'}`} |`;
  });

  return [
    `# Try-on provider eval, ${metadata.startedAt}`,
    '',
    `Prompt version \`${metadata.promptVersion}\`, ${metadata.pairIds.length} pairs.`,
    '',
    '| Model | Samples | Failure rate | Reframed | p50 | p95 | Mean score | Gate |',
    '|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}
