# 2026 Payment & Marketplace Fee Formulas (Open Source)

Zero-dependency JavaScript calculation engine and verified 2026 fee schedules for cross-border payment processors, freelance platforms, creator MoRs, and e-commerce marketplaces — open-sourced by [ClearFee](https://useclearfee.com/).

Most fee calculators only show headline card percentages and hide **3%–4% foreign exchange (FX) markups** or 2026 platform surcharges. This library models **explicit fees + hidden FX spreads + reverse invoice pricing** across 9 engines.

> **Interactive Calculators (No Signup, Free, EN / ES / DE / FR):** [https://useclearfee.com/](https://useclearfee.com/)

---

## Verified 2026 Fee Schedules Included

| Engine | Platforms Covered | Key 2026 Formulas Modeled | Interactive Web Tool |
| --- | --- | --- | --- |
| **1. Payment Processors** | PayPal (US/UK/EU), Stripe, Payoneer, Wise Business | Forward & reverse gross-up; PayPal `3.49% + $0.49` (+`1.5%` intl +`3.0%` hidden FX spread) vs Wise `0%` receiving + `~0.35%` mid-market FX | [PayPal vs Wise Calculator](https://useclearfee.com/paypal-vs-wise/) · [PayPal Fee Calculator](https://useclearfee.com/paypal-fee-calculator/) · [Reverse Fee Calculator](https://useclearfee.com/paypal-reverse-fee-calculator/) |
| **2. Etsy vs Shopify** | Etsy (US/UK/EU/CA/AU) vs Shopify Basic | `$0.20` listing + `6.5%` transaction (incl. shipping) + `3% + $0.25` payment + optional `12%/15%` Offsite Ads; monthly break-even orders vs Shopify | [Etsy Fee Calculator](https://useclearfee.com/etsy-fee-calculator/) · [Etsy vs Shopify](https://useclearfee.com/etsy-vs-shopify/) |
| **3. Shopify Plans** | Shopify Basic, Grow, Advanced (Monthly & Annual) | Exact `$22,000/mo` Basic → Grow break-even (Shopify Payments) & `$6,600/mo` break-even when using 3rd-party gateways (`2%` vs `1%` surcharge) | [Shopify Basic vs Grow Calculator](https://useclearfee.com/shopify-basic-vs-grow-calculator/) · [3rd-Party Gateway Fee](https://useclearfee.com/shopify-third-party-payment-fee-calculator/) |
| **4. Upwork (2026)** | Upwork Variable Fee + 4 Withdrawal Rails | `0%–15%` variable service fee + Connects (`$0.15`/Connect) + Wise USD ACH (`$0` + `0.35%` FX) vs Local Bank vs Payoneer vs PayPal (`3%` FX) | [Upwork 2026 Fee Calculator](https://useclearfee.com/upwork-fee-calculator/) · [Upwork Wise vs PayPal](https://useclearfee.com/upwork-withdrawal-wise-vs-paypal/) |
| **5. Fiverr (2026)** | Fiverr Flat 20% + Withdrawal Rails | Flat `20%` seller cut (forward & reverse pricing) + Wise USD Bank Transfer (`$1` + `0.35%` FX) vs Payoneer (`$3` + `2%`) vs PayPal (`$0` + `3%`) | [Fiverr Fee Calculator](https://useclearfee.com/fiverr-fee-calculator/) |
| **6. TikTok Shop US** | TikTok Shop US 2026 vs Shopify Basic | `6.0%` standard referral (`5.0%` fine jewelry) on net item + buyer shipping + `0%–30%` creator affiliate cut | [TikTok Shop Fee Calculator](https://useclearfee.com/tiktok-shop-fee-calculator/) |
| **7. Digital Products** | Gumroad vs Lemon Squeezy vs Stripe | Gumroad (`10% + $0.50` Direct / `30%` Discover) vs Lemon Squeezy (`5% + $0.50` + intl/PayPal/sub) vs Stripe (`2.9% + $0.30` + optional `0.5%` Stripe Tax) | [Gumroad vs Lemon Squeezy](https://useclearfee.com/gumroad-vs-lemon-squeezy-fee-calculator/) |
| **8. Amazon FBA US** | Amazon Referral + 2026 FBA Tiers + Fuel Surcharge | Category referral (`15%`, `$0.30` min) + Jan 15, 2026 price-band FBA tiers (`<$10` / `$10–$50` / `>$50`) + Apr 17, 2026 `3.5%` Fuel & Logistics Surcharge | [Amazon FBA Profit Calculator](https://useclearfee.com/amazon-fba-profit-calculator/) |
| **9. Freelance Rate** | Reverse Annual Target Take-Home → Hourly/Day Rate | Solves required hourly/day billing rate after taxes, overhead, billable utilization, and payment/FX fee drag across Wise, Stripe, PayPal, Upwork & Fiverr | [Freelance Hourly Rate Calculator](https://useclearfee.com/freelance-hourly-rate-calculator/) |

---

## Quick Start (Node.js or Browser)

Zero external dependencies. Copy `index.js` directly into any Node.js or browser project.

```js
const ClearFee = require('./index.js');

// 1. Expose hidden FX spread on a $2,500 cross-border invoice
const comparison = ClearFee.comparePaymentPlatforms({
  amount: 2500,
  primaryPlatform: 'paypal_us_checkout',
  isInternational: true,
  isCrossCurrency: true,
  mode: 'forward'
});

console.log(comparison.map((r) => ({
  platform: r.shortName,
  explicitFee: r.explicitFee,
  hiddenFxFee: r.fxFee,
  netPayout: r.net,
  savingsVsPayPal: r.savingsVsPrimary
})));

// Output:
// Wise Business: explicitFee $0.00, hiddenFxFee $8.75,  netPayout $2491.25 (+$187.73 vs PayPal)
// PayPal:        explicitFee $125.24, hiddenFxFee $71.24, netPayout $2303.52

// 2. Exact Shopify Basic ($39) vs Grow ($105) break-even
const shopify = ClearFee.calculateShopify({
  monthlyRevenue: 22000,
  aov: 75,
  billingCycle: 'monthly',
  useThirdPartyGateway: false
});
console.log('Basic -> Grow break-even:', shopify.breakEvenBasicToGrow); // 22000 ($/mo)
```

---

## Core Mathematical Formulas

### PayPal Cross-Currency Explicit + Hidden FX Spread
For an invoice of gross amount $G$, base fee rate $b$, international surcharge $i$, fixed fee $F$, and FX conversion spread $x$ applied after explicit fees:

```text
ExplicitFee = G * (b + i) + F
FxFee       = (G - ExplicitFee) * x
NetPayout   = G - ExplicitFee - FxFee
```

**Reverse Gross-Up Formula** (what to invoice so you net exact target $N$):

```text
Gross = ( (N / (1 - x)) + F ) / (1 - (b + i))
```

*(For Stripe, where the `1.0%` FX fee is assessed on gross $G$ rather than post-fee balance, `Gross = (N + F) / (1 - (b + i + x))`.)*

### Shopify Plan Upgrade Break-Even
```text
BreakEvenMonthlyRevenue = (Sub_Higher - Sub_Lower) / (Rate_Lower - Rate_Higher)
```
- **Shopify Payments (Monthly):** `($105 - $39) / (2.9% - 2.6%) = $66 / 0.003 = $22,000/mo`
- **3rd-Party Gateway (Monthly):** `($105 - $39) / (2.0% - 1.0%) = $66 / 0.010 = $6,600/mo`

Full rate sources and update log: [ClearFee 2026 Rate Methodology](https://useclearfee.com/methodology/).

---

## Run Automated Tests

```bash
node test.js
```

Verifies exact math assertions across all 9 engines (including zero-amount edge cases, forward/reverse recovery, and 2026 Amazon FBA / TikTok Shop / Fiverr schedules).

---

## Localized Web Versions

Need localized European/Latin American defaults (`EUR`, PayPal EU/UK schedules)?
- English: [useclearfee.com](https://useclearfee.com/)
- Español: [useclearfee.com/es/](https://useclearfee.com/es/)
- Deutsch: [useclearfee.com/de/](https://useclearfee.com/de/)
- Français: [useclearfee.com/fr/](https://useclearfee.com/fr/)

## License

MIT — see [LICENSE](./LICENSE).
