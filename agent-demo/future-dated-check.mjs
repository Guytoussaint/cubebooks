// Extract from CubeBooks: scripts/accounting-integrity.mjs, check 5b.
//
// The full script runs 17 checks against the ledger in one command and exits
// non-zero when any fails, so it can gate a release. The rest of it is private.
// This check was added by the coding agent after it posted a month-end
// depreciation run eight days early. Here it is wrapped as a function so it can
// run on its own; the filter and the message are unchanged.

export function checkNoFutureDatedEntries(entries, today = new Date().toISOString().slice(0, 10)) {
  // 5b. Nothing posted into the future. A month-end that has not happened yet
  //     should not be on the books — a depreciation run for the current month
  //     was posted eight days early exactly this way.
  const ahead = entries.filter((e) => e.status === 'posted' && e.entry_date > today);
  const byModule = new Map();
  for (const e of ahead) byModule.set(e.source_module, (byModule.get(e.source_module) ?? 0) + 1);
  return {
    name: 'no posted entry is dated in the future',
    ok: ahead.length === 0,
    detail: ahead.length
      ? `${ahead.length} entries to ${ahead.reduce((m, e) => (e.entry_date > m ? e.entry_date : m), '')}: ${[...byModule].map(([m, c]) => `${m} x${c}`).join(', ')}`
      : '',
  };
}

// Example: the situation that led to the check.
// node agent-demo/future-dated-check.mjs
if (import.meta.url === `file://${process.argv[1]}`) {
  const entries = [
    { status: 'posted', entry_date: '2026-08-31', source_module: 'depreciation' },
    { status: 'posted', entry_date: '2026-09-30', source_module: 'depreciation' },
    { status: 'draft', entry_date: '2026-10-15', source_module: 'bills' },
  ];
  const result = checkNoFutureDatedEntries(entries, '2026-09-08');
  console.log(`${result.ok ? 'PASS' : 'FAIL'}  ${result.name}${result.detail ? `\n      ${result.detail}` : ''}`);
  process.exit(result.ok ? 0 : 1);
}
