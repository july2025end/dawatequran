// v3: ward categorisation + arkan roster from Quran-Circles-Member-Counts-v8.xlsx (13 Sep 2026 sheet).
// Run: node --env-file=database/.env database/v3_wards.js <plan.json> [--apply]
// Without --apply everything runs inside a transaction and is rolled back (dry run).
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const [planFile, flag] = process.argv.slice(2);
const apply = flag === '--apply';
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));

(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const q = async (s, v) => (await c.query(s, v)).rows;
  try {
    await q('begin');
    await q('alter table participants add column if not exists ward text');

    // Sectors (grouping above UCs)
    const zone = (await q('select id from zones limit 1'))[0].id;
    const sector = async (name) => (await q('select id from sectors where name=$1', [name]))[0]?.id
      ?? (await q('insert into sectors (name, zone_id) values ($1,$2) returning id', [name, zone]))[0].id;

    // UCs: UC-85 -> 85-A and UC-92 -> 92-B keep their history; the rest are new.
    await q(`update union_councils set name='UC-85-A (G-10 1/4)' where name='UC-85 (G-10 1/4)'`);
    await q(`update union_councils set name='UC-92-B (I-10/2 West)' where name='UC-92 (I-10/2)'`);
    const newUcs = { 'UC-85-B (Halqa Wukala)': 'G-Sectors', 'UC-92-A (I-10/2 East)': 'I-Sectors', 'UC-119 (F-11)': 'F-Sectors', 'UC-122 (F-10)': 'F-Sectors', 'Zone (Ideological Youth)': 'Zone' };
    for (const [name, sec] of Object.entries(newUcs))
      if (!(await q('select 1 from union_councils where name=$1', [name])).length)
        await q('insert into union_councils (name, sector_id) values ($1,$2)', [name, await sector(sec)]);
    const ucId = Object.fromEntries((await q('select id, name from union_councils')).map((u) => [u.name, u.id]));

    const circleIds = new Map();
    const circle = async (uc, name) => {
      const k = uc + '|' + name;
      if (!circleIds.has(k)) {
        if (!ucId[uc]) throw new Error('Unknown UC ' + uc);
        const id = (await q('select id from quran_circles where uc_id=$1 and name=$2', [ucId[uc], name]))[0]?.id
          ?? (await q(`insert into quran_circles (name, uc_id, murabbi_name) values ($1,$2,'Pending') returning id`, [name, ucId[uc]]))[0].id;
        circleIds.set(k, id);
      }
      return circleIds.get(k);
    };

    // Back up the arkan this removes (and their attendance) before deleting.
    const keep = plan.members.filter((m) => m.id).map((m) => m.id);
    const gone = await q(`select * from participants where type='haazir_arkan' and not (id = any($1::uuid[]))`, [keep]);
    const goneAtt = await q('select * from attendance where participant_id = any($1::uuid[])', [gone.map((p) => p.id)]);
    const dir = path.join(__dirname, 'backups');
    fs.mkdirSync(dir, { recursive: true });
    const backup = path.join(dir, `v3_removed_arkan_${apply ? 'applied' : 'dryrun'}.json`);
    fs.writeFileSync(backup, JSON.stringify({ participants: gone, attendance: goneAtt }, null, 1));
    await q('delete from participants where id = any($1::uuid[])', [gone.map((p) => p.id)]);

    let updated = 0, inserted = 0;
    for (const m of plan.members) {
      const cid = await circle(m.uc, m.circle);
      if (m.id) {
        await q(`update participants set full_name=$2, phone=coalesce($3, phone), ward=$4, circle_id=$5, type='haazir_arkan', is_active=$6, remarks=coalesce($7, remarks) where id=$1`,
          [m.id, m.full_name, m.phone, m.ward, cid, m.active, m.remarks]);
        updated++;
      } else {
        await q(`insert into participants (full_name, phone, ward, circle_id, type, is_active, remarks) values ($1,$2,$3,$4,'haazir_arkan',$5,$6)`,
          [m.full_name, m.phone, m.ward, cid, m.active, m.remarks]);
        inserted++;
      }
    }
    for (const [uc, name, murabbi] of plan.incharge)
      await q('update quran_circles set murabbi_name=$2 where id=$1', [await circle(uc, name), murabbi]);

    // Circles with no members and no sessions are left over from the old layout.
    const dropped = await q(`delete from quran_circles qc where not exists (select 1 from participants p where p.circle_id=qc.id)
      and not exists (select 1 from sessions s where s.circle_id=qc.id) returning name, (select name from union_councils u where u.id=qc.uc_id) uc`);

    const check = await q(`select count(*) filter (where type='haazir_arkan') arkan, count(*) filter (where type='haazir_arkan' and is_active) active, count(*) filter (where type='aam_afraad') aam from participants`);
    console.log({ removedArkan: gone.length, removedAttendanceRows: goneAtt.length, updated, inserted, droppedCircles: dropped.map((d) => `${d.uc} ${d.name}`), after: check[0], backup });
    if (check[0].arkan != plan.members.length) throw new Error('arkan count mismatch');
    await q(apply ? 'commit' : 'rollback');
    console.log(apply ? 'APPLIED' : 'DRY RUN (rolled back)');
  } catch (e) { await q('rollback'); console.error('FAILED, rolled back:', e.message); process.exitCode = 1; }
  await c.end();
})();
