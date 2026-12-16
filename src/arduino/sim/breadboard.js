// Breadboard "mezza misura": 30 colonne, righe a–e e f–j, due linee di alimentazione sopra e sotto.
export const PITCH = 9.6; // 2,54 mm (un decimo di pollice) in pixel
const COLUMNS = 30;
const ROW_Y = { tn: 1, tp: 2, a: 4, b: 5, c: 6, d: 7, e: 8, f: 10, g: 11, h: 12, i: 13, j: 14, bn: 16, bp: 17 };

export const BB_WIDTH = PITCH * (COLUMNS + 3);
export const BB_HEIGHT = PITCH * 18.5;

// Elenco dei fori: nome, posizione e gruppo di fori collegati tra loro all'interno della breadboard.
export const HOLES = (() => {
  const holes = [];
  for (const [row, y] of Object.entries(ROW_Y)) {
    for (let col = 1; col <= COLUMNS; col++) {
      const rail = row.length === 2;
      let group;
      if (rail) group = row; // tutta la linea + o − è un unico conduttore
      else group = `${'abcde'.includes(row) ? 'top' : 'bottom'}${col}`; // 5 fori della stessa colonna
      holes.push({ name: `${row}${col}`, x: PITCH * (col + 1), y: PITCH * y + PITCH / 2, group, rail, row });
    }
  }
  return holes;
})();

export const HOLE_GROUPS = (() => {
  const groups = {};
  for (const h of HOLES) (groups[h.group] ??= []).push(h.name);
  return groups;
})();

export const RAIL_LABELS = [
  { y: ROW_Y.tn, sign: '−', color: '#2563eb' },
  { y: ROW_Y.tp, sign: '+', color: '#dc2626' },
  { y: ROW_Y.bn, sign: '−', color: '#2563eb' },
  { y: ROW_Y.bp, sign: '+', color: '#dc2626' },
];
export const ROW_LETTERS = Object.entries(ROW_Y).filter(([r]) => r.length === 1);
export const COLUMN_COUNT = COLUMNS;
