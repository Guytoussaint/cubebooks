import { describe, it, expect } from 'vitest';
import { allocateLineTax } from '../src/line-tax';

const sum = (n: number[]) => Math.round(n.reduce((a, b) => a + b, 0) * 100) / 100;

describe('allocateLineTax', () => {
  it('splits tax in proportion to each line', () => {
    const result = allocateLineTax(
      [
        { taxableAmount: 750, taxable: true },
        { taxableAmount: 250, taxable: true },
      ],
      149.75,
    );
    expect(result[0].taxAmount).toBeCloseTo(112.31, 2);
    expect(result[1].taxAmount).toBeCloseTo(37.44, 2);
    expect(sum(result.map((r) => r.taxAmount))).toBe(149.75);
  });

  it('ties to the header exactly, remainder and all', () => {
    // Three equal lines against a total that does not divide by three.
    const result = allocateLineTax(
      [
        { taxableAmount: 100, taxable: true },
        { taxableAmount: 100, taxable: true },
        { taxableAmount: 100, taxable: true },
      ],
      14.98,
    );
    expect(sum(result.map((r) => r.taxAmount))).toBe(14.98);
  });

  it('gives a non-taxable line nothing, however large', () => {
    const result = allocateLineTax(
      [
        { taxableAmount: 10000, taxable: false },
        { taxableAmount: 1000, taxable: true },
      ],
      149.75,
    );
    expect(result[0].taxAmount).toBe(0);
    expect(result[0].taxRate).toBe(0);
    expect(result[1].taxAmount).toBe(149.75);
  });

  it('reports the implied rate as a fraction, which is what the column stores', () => {
    const [line] = allocateLineTax([{ taxableAmount: 1000, taxable: true }], 149.75);
    expect(line.taxRate).toBeCloseTo(0.14975, 5);
  });

  it('allocates nothing when no tax was charged', () => {
    const result = allocateLineTax([{ taxableAmount: 1000, taxable: true }], 0);
    expect(result[0]).toEqual({ taxAmount: 0, taxRate: 0, breakdown: [] });
  });

  it('allocates nothing when every line is exempt', () => {
    const result = allocateLineTax([{ taxableAmount: 1000, taxable: false }], 149.75);
    expect(sum(result.map((r) => r.taxAmount))).toBe(0);
  });

  it('ignores a zero-value line rather than dividing by it', () => {
    const result = allocateLineTax(
      [
        { taxableAmount: 0, taxable: true },
        { taxableAmount: 1000, taxable: true },
      ],
      149.75,
    );
    expect(result[0].taxAmount).toBe(0);
    expect(result[0].taxRate).toBe(0);
    expect(result[1].taxAmount).toBe(149.75);
  });

  it('handles a single line by giving it the whole amount', () => {
    const result = allocateLineTax([{ taxableAmount: 2800, taxable: true }], 419.30);
    expect(result[0].taxAmount).toBe(419.30);
  });
});

describe('allocateLineTax with a jurisdiction breakdown', () => {
  // Quebec files TPS and TVQ separately. The blended 0.1498 in tax_rate cannot
  // be read back as either, so the split is carried alongside it.
  const QUEBEC = [
    { name: 'TPS', rate: 0.05, amount: 50 },
    { name: 'TVQ', rate: 0.09975, amount: 99.75 },
  ];

  it('splits each line by authority', () => {
    const [line] = allocateLineTax(
      [{ taxableAmount: 1000, taxable: true }],
      149.75,
      QUEBEC,
    );
    expect(line.breakdown).toEqual([
      { name: 'TPS', rate: 0.05, amount: 50 },
      { name: 'TVQ', rate: 0.09975, amount: 99.75 },
    ]);
  });

  it("each line's components sum to that line's tax", () => {
    const result = allocateLineTax(
      [
        { taxableAmount: 750, taxable: true },
        { taxableAmount: 250, taxable: true },
      ],
      149.75,
      QUEBEC,
    );
    for (const line of result) {
      const componentSum = sum(line.breakdown.map((b) => b.amount));
      expect(componentSum).toBeCloseTo(line.taxAmount, 2);
    }
  });

  it("each authority's column sums to what the document charged it", () => {
    const result = allocateLineTax(
      [
        { taxableAmount: 750, taxable: true },
        { taxableAmount: 250, taxable: true },
        { taxableAmount: 100, taxable: false },
      ],
      149.75,
      QUEBEC,
    );
    for (const component of QUEBEC) {
      const total = sum(
        result.flatMap((l) => l.breakdown.filter((b) => b.name === component.name).map((b) => b.amount)),
      );
      expect(total).toBeCloseTo(component.amount, 2);
    }
  });

  it('gives an exempt line no components at all', () => {
    const result = allocateLineTax(
      [
        { taxableAmount: 1000, taxable: false },
        { taxableAmount: 1000, taxable: true },
      ],
      149.75,
      QUEBEC,
    );
    expect(result[0].breakdown).toEqual([]);
    expect(result[1].breakdown).toHaveLength(2);
  });

  it('still works with no components given, as before', () => {
    const [line] = allocateLineTax([{ taxableAmount: 1000, taxable: true }], 149.75);
    expect(line.taxAmount).toBe(149.75);
    expect(line.breakdown).toEqual([]);
  });

  it('puts an uneven remainder on the largest line, per authority', () => {
    const result = allocateLineTax(
      [
        { taxableAmount: 100, taxable: true },
        { taxableAmount: 100, taxable: true },
        { taxableAmount: 100, taxable: true },
      ],
      44.93,
      [
        { name: 'TPS', rate: 0.05, amount: 15 },
        { name: 'TVQ', rate: 0.09975, amount: 29.93 },
      ],
    );
    expect(sum(result.flatMap((l) => l.breakdown.filter((b) => b.name === 'TVQ').map((b) => b.amount))))
      .toBeCloseTo(29.93, 2);
  });
});
