// ============================================
// CubeBooks — per-line tax allocation
// ============================================

/**
 * Give each line its share of the document's tax.
 *
 * In multi-tax mode — the Quebec default, TPS and TVQ as separate tax lines —
 * tax is computed once against the whole taxable base, and each line's own
 * `taxRate` stays 0. That is right for the header and wrong for the stored
 * lines: `document_line_items.tax_rate` and `tax_amount` came out zero on
 * every line of an invoice that charged $149.75 of tax, so any report grouping
 * tax by line, item or project reads nothing.
 *
 * The allocation is by taxable base, and the rounding remainder goes to the
 * largest taxable line, so the lines sum to the header exactly rather than to
 * within a cent or two of it.
 */

export interface TaxAllocationLine {
  /** Line amount after its own discount, before tax. */
  taxableAmount: number;
  /** Non-taxable lines take no share, however large. */
  taxable: boolean;
}

export interface TaxAllocationResult {
  /** Tax for this line, summing exactly to the total given. */
  taxAmount: number;
  /**
   * The rate implied by that amount, as a fraction — what the column stores.
   * Zero for a non-taxable line or a zero-value one.
   */
  taxRate: number;
  /**
   * The same amount split by jurisdiction, when the document's tax lines are
   * known.
   *
   * `tax_rate` alone stores the blended figure — 0.1498 for Quebec — which
   * cannot be read back as TPS and TVQ, and those are filed separately. The
   * breakdown is kept alongside it so a line can answer which authority is
   * owed what.
   */
  breakdown: TaxComponentAmount[];
}

/** One tax authority's rate on a document — TPS at 5%, TVQ at 9.975%. */
export interface TaxComponent {
  /** Short code or name as the document names it. */
  name: string;
  /** Fraction, not percent. */
  rate: number;
  /** Amount charged across the whole document. */
  amount: number;
}

/** One authority's share of a single line. */
export interface TaxComponentAmount {
  name: string;
  rate: number;
  amount: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function allocateLineTax(
  lines: TaxAllocationLine[],
  totalTax: number,
  components: TaxComponent[] = [],
): TaxAllocationResult[] {
  const target = round2(totalTax);
  const results: TaxAllocationResult[] = lines.map(() => ({
    taxAmount: 0,
    taxRate: 0,
    breakdown: [],
  }));

  const taxableBase = lines.reduce(
    (sum, l) => sum + (l.taxable ? Math.max(0, l.taxableAmount) : 0),
    0,
  );
  if (taxableBase <= 0 || target === 0) return results;

  let allocated = 0;
  let largestIndex = -1;
  let largestAmount = -1;

  lines.forEach((line, index) => {
    if (!line.taxable || line.taxableAmount <= 0) return;
    const share = round2((line.taxableAmount / taxableBase) * target);
    results[index].taxAmount = share;
    allocated = round2(allocated + share);
    if (line.taxableAmount > largestAmount) {
      largestAmount = line.taxableAmount;
      largestIndex = index;
    }
  });

  // Rounding remainder onto the largest taxable line, so the sub-ledger ties
  // to the header rather than nearly tying to it.
  const remainder = round2(target - allocated);
  if (remainder !== 0 && largestIndex >= 0) {
    results[largestIndex].taxAmount = round2(results[largestIndex].taxAmount + remainder);
  }

  lines.forEach((line, index) => {
    const amount = results[index].taxAmount;
    results[index].taxRate =
      line.taxableAmount > 0
        ? Math.round((amount / line.taxableAmount) * 1e6) / 1e6
        : 0;
  });

  // Split each line's tax by authority. Allocated from the document's own
  // component totals by the same taxable base, so the components sum to the
  // line and each authority's column sums to what the document charged it.
  if (components.length > 0) {
    for (const component of components) {
      const componentTarget = round2(component.amount);
      if (componentTarget === 0) continue;

      let allocated = 0;
      let largestIndex = -1;
      let largestAmount = -1;

      lines.forEach((line, index) => {
        if (!line.taxable || line.taxableAmount <= 0) return;
        const share = round2((line.taxableAmount / taxableBase) * componentTarget);
        results[index].breakdown.push({
          name: component.name,
          rate: component.rate,
          amount: share,
        });
        allocated = round2(allocated + share);
        if (line.taxableAmount > largestAmount) {
          largestAmount = line.taxableAmount;
          largestIndex = index;
        }
      });

      const remainder = round2(componentTarget - allocated);
      if (remainder !== 0 && largestIndex >= 0) {
        const entry = results[largestIndex].breakdown.find((b) => b.name === component.name);
        if (entry) entry.amount = round2(entry.amount + remainder);
      }
    }
  }

  return results;
}
