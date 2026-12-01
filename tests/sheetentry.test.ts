import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calcView } from '../lib/calc';
import { resolveExplainer } from '../lib/explain';
import { renderRich } from '../lib/rich';
import { SHEET_BODY_MAX, sheetBody, sheetPieces } from '../lib/sheetEntry';
import { allTypes } from '../lib/subject';
import { SUBJECTS } from '../subjects';
import { BANK as FD } from '../subjects/fd/concepts';
import { BANK as FI } from '../subjects/fi/concepts';
import { BANK as FV } from '../subjects/fv/concepts';
import { BANK as FVCS } from '../subjects/fvcs/concepts';
import { BANK as IFD } from '../subjects/ifd/concepts';
import { BANK as PIF } from '../subjects/pif/concepts';

const BANKS = { fd: FD, fi: FI, fv: FV, fvcs: FVCS, ifd: IFD, pif: PIF } as const;

test('cheatsheet entries from the calculation lightbox render cleanly and the default selection fits an entry', () => {
  for (const mod of Object.values(SUBJECTS)) for (const t of allTypes(mod)) {
    const q = t.gen({ bank: BANKS[mod.slug as keyof typeof BANKS] }), e = resolveExplainer(mod.explain, mod.typeKeyOf(q.fam));
    const parts = q.parts.map((_, i) => calcView(q, i)).filter(Boolean);
    const steps = parts.length ? [...parts[0]!.earlier.flatMap(g => g.steps), ...parts[0]!.own] : null;
    const pieces = sheetPieces(e, steps);
    if (!pieces.length) continue;
    const all = sheetBody(pieces), def = sheetBody(pieces.filter(p => p.on));
    assert.ok(def.length > 0 && def.length <= SHEET_BODY_MAX, `${t.key}: default entry has ${def.length} characters`);
    const html = renderRich(all);
    assert.ok(!/katex-error/.test(html), `${t.key}: formula error in the entry`);
    assert.ok(!/\$[^\s$]/.test(html.replace(/<[^>]+>/g, '').replace(/\$\d/g, '')), `${t.key}: unpaired $ in the entry`);
  }
});
