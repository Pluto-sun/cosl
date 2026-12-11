export function makeReviewPdf({ round, expert, snapshot, archived, signatureRequired = true }) {
  const escaped = s => String(s).replace(/[\\()]/g, '\\$&')
  const titleLine = !signatureRequired
    ? 'INDIVIDUAL SCORE SHEET (NO SIGNATURE REQUIRED)'
    : archived
    ? 'OFFLINE DEMO ONLY - MOCK ARCHIVED COPY'
    : 'OFFLINE DEMO ONLY - UNSIGNED PREVIEW'
  const lines = [
    '0.08 0.23 0.39 rg',
    'BT /F1 18 Tf 54 780 Td (COSL Individual Review Score Sheet) Tj ET',
    '0.55 0.20 0.08 rg',
    'BT /F1 11 Tf 54 756 Td (' + escaped(titleLine) + ') Tj ET',
    '0.12 0.16 0.22 rg',
    ...[
      'Round: #' + round.roundNo + ' | ' + (round.title || ''),
      'Expert: ' + (expert?.name || ''),
      'Score Sheet: ' + snapshot.sheetName + ' V' + snapshot.sheetVersion,
      'Revision: V' + snapshot.revision + ' | Total: ' + snapshot.total + ' / ' + snapshot.max,
      'Individual Vote: ' + (snapshot.decision === 'PASS' ? 'PASS' : 'FAIL'),
      ...snapshot.dimensions.map(d => ' - ' + d.code + ': ' + snapshot.scores[d.code] + ' / ' + d.maxScore),
    ].map((line, i) => 'BT /F1 11 Tf 54 ' + (716 - i * 22) + ' Td (' + escaped(line) + ') Tj ET'),
  ].join('\n') + '\n'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + lines.length + ' >>\nstream\n' + lines + 'endstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let data = '%PDF-1.4\n'
  const offsets = [0]
  for (const [i, o] of objects.entries()) {
    offsets.push(data.length)
    data += i + 1 + ' 0 obj\n' + o + '\nendobj\n'
  }
  const x = data.length
  data += 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n' + offsets.slice(1).map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')
  data += 'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n'
  return new Blob([data], { type: 'application/pdf' })
}
