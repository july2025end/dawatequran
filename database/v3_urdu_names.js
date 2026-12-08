// Adds participants.full_name_ur and fills it for the arkan imported by v3_wards.js.
// Run: node --env-file=database/.env database/v3_urdu_names.js <plan.json> [--apply]
const { Client } = require('pg');
const fs = require('fs');
const [planFile, flag] = process.argv.slice(2);
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    await c.query('begin');
    await c.query('alter table participants add column if not exists full_name_ur text');
    let n = 0; const missed = [];
    for (const m of plan.members) {
      // Matched rows by id; rows v3 inserted by name + phone + ward.
      const r = m.id
        ? await c.query('update participants set full_name_ur=$2 where id=$1', [m.id, m.ur])
        : await c.query(`update participants set full_name_ur=$1 where type='haazir_arkan' and full_name=$2 and phone is not distinct from $3 and ward is not distinct from $4 and full_name_ur is null`, [m.ur, m.full_name, m.phone, m.ward]);
      if (r.rowCount === 1) n++; else missed.push(`${m.full_name} (${r.rowCount})`);
    }
    console.log({ updated: n, missed });
    if (missed.length) throw new Error('some rows did not match exactly once');
    await c.query(flag === '--apply' ? 'commit' : 'rollback');
    console.log(flag === '--apply' ? 'APPLIED' : 'DRY RUN (rolled back)');
  } catch (e) { await c.query('rollback'); console.error('FAILED, rolled back:', e.message); process.exitCode = 1; }
  await c.end();
})();
