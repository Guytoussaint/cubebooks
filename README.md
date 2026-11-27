# CubeBooks: per-line tax allocation

Per-line sales tax allocation that ties to the invoice total **to the cent**.

This is a small extract from [CubeBooks](https://cubebooks.ai), an automated bookkeeping app. The rest of the CubeBooks code is private. I chose this file because it is short, it stands alone, and it shows how I write and test accounting code.

## The problem

In Quebec an invoice carries two taxes, TPS (5%) and TVQ (9.975%). They are computed once on the whole invoice, so each line was stored with zero tax. Any report that grouped tax by line, item or project then read nothing.

Splitting the tax across lines sounds easy until rounding gets involved: three equal lines sharing $14.98 give $4.99 + $4.99 + $4.99 = $14.97. One cent is missing, and in accounting a missing cent means the sub-ledger does not tie to the header.

## What the code does

`allocateLineTax(lines, totalTax, components?)`

- Shares the tax across lines in proportion to each line's taxable amount.
- Gives non-taxable and zero-value lines nothing.
- Puts the rounding remainder on the largest taxable line, so the lines sum to the header exactly.
- Optionally splits each line by tax authority (TPS and TVQ), so each authority's column also sums to what the invoice charged. The two are filed separately, and a blended rate cannot be read back as either.

## Example

```ts
import { allocateLineTax } from './src/line-tax';

const result = allocateLineTax(
  [
    { taxableAmount: 750, taxable: true },
    { taxableAmount: 250, taxable: true },
  ],
  149.75,
  [
    { name: 'TPS', rate: 0.05, amount: 50 },
    { name: 'TVQ', rate: 0.09975, amount: 99.75 },
  ],
);
// result[0].taxAmount === 112.31
// result[1].taxAmount === 37.44   -> 149.75 in total, exactly
```

## Working with an autonomous AI agent

A 4-minute video (in French) shows how this code came out of a day of work with an autonomous coding agent: what the agent did on its own, where it went wrong, and how the mistake was caught. See [`agent-demo/`](agent-demo/), or go straight to the [video](agent-demo/demo.mp4).

## Run the tests

```bash
npm install
npm test
```

14 tests cover proportional sharing, exact tie-out, exempt lines, zero-value lines and the split by authority.

## Français

Extrait de [CubeBooks](https://cubebooks.ai), une application de tenue de livres automatisée. Cette fonction répartit la taxe d'une facture entre ses lignes, TPS et TVQ séparées, de façon que le total des lignes égale celui de la facture au cent près. Le reste du code de CubeBooks est privé.

## Licence

MIT © Guyverson Vernous
