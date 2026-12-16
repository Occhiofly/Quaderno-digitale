// Disegno della breadboard (i fori sono i suoi "pin").
import { memo } from 'react';
import { BB_HEIGHT, BB_WIDTH, COLUMN_COUNT, HOLES, PITCH, RAIL_LABELS, ROW_LETTERS } from './breadboard.js';

function BreadboardView() {
  return (
    <svg width={BB_WIDTH} height={BB_HEIGHT} viewBox={`0 0 ${BB_WIDTH} ${BB_HEIGHT}`} style={{ display: 'block' }}>
      <rect x="0" y="0" width={BB_WIDTH} height={BB_HEIGHT} rx="6" fill="#f2efe6" stroke="#d9d3c3" />
      {/* canale centrale */}
      <rect x={PITCH} y={PITCH * 9.15} width={BB_WIDTH - 2 * PITCH} height={PITCH * 0.7} fill="#e3ddcd" />
      {/* linee rosse e blu delle alimentazioni */}
      {RAIL_LABELS.map((r) => (
        <g key={r.y}>
          <line
            x1={PITCH * 1.4}
            x2={BB_WIDTH - PITCH * 1.4}
            y1={PITCH * r.y + (r.sign === '+' ? PITCH * 1.05 : -PITCH * 0.05)}
            y2={PITCH * r.y + (r.sign === '+' ? PITCH * 1.05 : -PITCH * 0.05)}
            stroke={r.color}
            strokeWidth="1.2"
          />
          <text x={PITCH * 0.55} y={PITCH * r.y + PITCH * 0.82} fontSize="9" fontWeight="700" fill={r.color}>
            {r.sign}
          </text>
        </g>
      ))}
      {ROW_LETTERS.map(([letter, y]) => (
        <text key={letter} x={PITCH * 0.55} y={PITCH * y + PITCH * 0.78} fontSize="7" fill="#8c8471">
          {letter}
        </text>
      ))}
      {Array.from({ length: COLUMN_COUNT }, (_, i) => i + 1)
        .filter((c) => c === 1 || c % 5 === 0)
        .map((c) => (
          <text key={c} x={PITCH * (c + 1)} y={PITCH * 3.75} fontSize="6.5" textAnchor="middle" fill="#8c8471">
            {c}
          </text>
        ))}
      {HOLES.map((h) => (
        <rect key={h.name} x={h.x - 1.8} y={h.y - 1.8} width="3.6" height="3.6" rx="0.6" fill="#4a463d" />
      ))}
    </svg>
  );
}

export default memo(BreadboardView);
