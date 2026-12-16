import { describe, expect, it } from 'vitest';
import { junctions, onSegment, route, simplify, snap } from '../src/schema/geometry.js';

describe('geometria degli schemi elettrici', () => {
  it('aggancia le coordinate alla griglia da 10', () => {
    expect(snap(14)).toBe(10);
    expect(snap(16)).toBe(20);
  });

  it('fa un gomito a squadra tra due punti non allineati', () => {
    expect(route({ x: 0, y: 0 }, { x: 30, y: 20 })).toEqual([{ x: 30, y: 0 }, { x: 30, y: 20 }]);
    expect(route({ x: 0, y: 0 }, { x: 30, y: 20 }, true)).toEqual([{ x: 0, y: 20 }, { x: 30, y: 20 }]);
  });

  it('va dritto quando i punti sono allineati', () => {
    expect(route({ x: 0, y: 0 }, { x: 0, y: 50 })).toEqual([{ x: 0, y: 50 }]);
  });

  it('toglie i punti doppi e quelli in mezzo a un tratto dritto', () => {
    const pts = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }];
    expect(simplify(pts)).toEqual([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }]);
  });

  it('riconosce un punto su un tratto', () => {
    expect(onSegment({ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(true);
    expect(onSegment({ x: 5, y: 1 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(false);
  });

  it('mette il pallino di giunzione dove un filo finisce a metà di un altro', () => {
    const content = {
      parts: [],
      wires: [
        { id: 'w1', points: [{ x: 0, y: 0 }, { x: 40, y: 0 }] },
        { id: 'w2', points: [{ x: 20, y: 0 }, { x: 20, y: 30 }] },
      ],
    };
    expect(junctions(content)).toEqual([{ x: 20, y: 0 }]);
  });

  it('non mette pallini dove due fili si toccano solo agli estremi', () => {
    const content = {
      parts: [],
      wires: [
        { id: 'w1', points: [{ x: 0, y: 0 }, { x: 20, y: 0 }] },
        { id: 'w2', points: [{ x: 20, y: 0 }, { x: 20, y: 30 }] },
      ],
    };
    expect(junctions(content)).toEqual([]);
  });
});
