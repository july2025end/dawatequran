// Adds quran_circles.murabbi_name_ur, filled from sheet 2 of Quran-Circles-Member-Counts-v8.xlsx.
// Run: node --env-file=database/.env database/v4_murabbi_ur.js <murabbi_ur.json> [--apply]
const { Client } = require('pg');
const fs = require('fs');
const [file, flag] = process.argv.slice(2);
const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    await c.query('begin');
    await c.query('alter table quran_circles add column if not exists murabbi_name_ur text');
    let n = 0; const missed = [];
    for (const [uc, circle, ur] of rows) {
      const r = await c.query(`update quran_circles qc set murabbi_name_ur=$3 from union_councils u where u.id=qc.uc_id and u.name=$1 and qc.name=$2`, [uc, circle, ur]);
      if (r.rowCount === 1) n++; else missed.push(`${uc} ${circle}`);
    }
    console.log({ updated: n, missed });
    if (missed.length) throw new Error('unmatched circles');
    await c.query(flag === '--apply' ? 'commit' : 'rollback');
    console.log(flag === '--apply' ? 'APPLIED' : 'DRY RUN');
  } catch (e) { await c.query('rollback'); console.error('FAILED:', e.message); process.exitCode = 1; }
  await c.end();
})();
