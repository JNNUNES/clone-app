// Gera a migracao com os exercicios do catalogo que ainda nao estao nas anteriores.
// Uso: node scripts/catalogo-sql.mjs ../../supabase/migrations/20261227000007_catalogo.sql
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { CATALOG } from '../lib/catalog.ts';
const out = process.argv[2], q = (s) => `'${s.replaceAll("'", "''")}'`;
const row = (e) => `(${q(e.name)}, ${q(e.equipment)}, array[${e.muscles.map(q).join(',')}], ${q(e.instructions)})`;
const old = readdirSync(dirname(out)).filter((f) => f < basename(out)).map((f) => readFileSync(join(dirname(out), f), 'utf8')).join('\n');
const list = CATALOG.filter((e) => !old.includes(row(e)));
writeFileSync(out, `-- Catalogo geral ampliado (gerado de apps/web/lib/catalog.ts por scripts/catalogo-sql.mjs)
insert into exercises (name, equipment, muscles, instructions) values
 ${list.map(row).join(',\n ')}
on conflict (name) where org_id is null
  do update set equipment = excluded.equipment, muscles = excluded.muscles, instructions = excluded.instructions;
`);
console.log(list.length, 'exercicios');
