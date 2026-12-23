/**
 * Automated math verification for all 9 ClearFee 2026 fee engines.
 * Run: node test.js
 */
const assert = require('assert');
const Engine = require('./index.js');

function assertClose(actual, expected, tol, label) {
  assert(
    Math.abs(actual - expected) <= tol,
    `${label}: expected ${expected} ± ${tol}, got ${actual}`
  );
}

// 1. Payment processors (PayPal US Intl + 3% FX vs Wise Business)
const ppFwd = Engine.calculatePayment({
  amount: 2500,
  platform: 'paypal_us_checkout',
  isInternational: true,
  isCrossCurrency: true,
  mode: 'forward'
});
assertClose(ppFwd.explicitFee, 125.24, 0.01, 'PayPal $2500 explicit fee');
assertClose(ppFwd.fxFee, 71.24, 0.01, 'PayPal $2500 FX spread');
assertClose(ppFwd.net, 2303.52, 0.01, 'PayPal $2500 net');

const ppRev = Engine.calculatePayment({
  amount: 1000,
  platform: 'paypal_us_checkout',
  isInternational: false,
  isCrossCurrency: false,
  mode: 'reverse'
});
assertClose(ppRev.gross, 1036.67, 0.01, 'PayPal US domestic reverse $1000');

const wise = Engine.calculatePayment({
  amount: 2500,
  platform: 'wise_local',
  isInternational: true,
  isCrossCurrency: true,
  mode: 'forward'
});
assertClose(wise.fxFee, 8.75, 0.01, 'Wise $2500 0.35% FX');
assertClose(wise.net - ppFwd.net, 187.73, 0.02, 'Wise savings vs PayPal on $2500');

// 2. Etsy vs Shopify
const etsy = Engine.calculateEtsy({
  itemPrice: 45,
  shippingCharged: 6,
  itemCost: 14,
  actualShippingCost: 5.5,
  quantity: 1,
  region: 'US',
  offsiteAdsRate: 0
});
assertClose(etsy.totalEtsyFees, 5.30, 0.01, 'Etsy total fees without offsite ads');

// 3. Upwork 2026
const uw = Engine.calculateUpwork({
  amount: 1500,
  serviceFeePct: 10,
  connectsUsed: 6,
  isCrossCurrency: true
});
assert.strictEqual(uw.rails[0].id, 'wise_ach', 'Upwork best payout rail is Wise ACH');

// 4. Shopify 2026 Break-Even
const sh = Engine.calculateShopify({
  monthlyRevenue: 22000,
  aov: 75,
  billingCycle: 'monthly',
  useThirdPartyGateway: false
});
assert.strictEqual(sh.breakEvenBasicToGrow, 22000, 'Shopify Basic->Grow break-even');

const shTp = Engine.calculateShopify({
  monthlyRevenue: 15000,
  aov: 75,
  billingCycle: 'monthly',
  useThirdPartyGateway: true
});
assert.strictEqual(shTp.breakEvenBasicToGrow, 6600, 'Shopify 3rd-party break-even');

// 5. TikTok Shop US 2026
const tt = Engine.calculateTikTokShop({
  itemPrice: 35,
  shippingCharged: 4.99,
  sellerDiscount: 0,
  itemCost: 10,
  actualShippingCost: 4.5,
  quantity: 1,
  referralRate: 0.06,
  affiliatePct: 10
});
assertClose(tt.referralFee, 2.40, 0.01, 'TikTok 6% referral fee');
assertClose(tt.netProfit, 19.59, 0.01, 'TikTok net profit');

// 6. Fiverr 2026
const fv = Engine.calculateFiverr({ amount: 500, mode: 'forward', isCrossCurrency: true });
assertClose(fv.fiverrFee, 100, 0.01, 'Fiverr 20% fee');
assertClose(fv.rails[0].finalNet, 397.60, 0.01, 'Fiverr Wise USD withdrawal net');

// 7. Gumroad vs Lemon Squeezy vs Stripe
const dg = Engine.calculateDigitalPlatforms({
  productPrice: 49,
  monthlySales: 100,
  isInternational: true,
  isSubscription: false,
  usePayPal: false,
  useGumroadDiscover: false,
  includeStripeTax: false
});
assert.strictEqual(dg.bestId, 'stripe', 'Stripe lowest fee stack');

// 8. Amazon FBA US 2026
const amz = Engine.calculateAmazonFBA({
  salePrice: 32,
  productCost: 8,
  inboundShipping: 1.5,
  referralPct: 0.15,
  sizeTier: 'large_std_1lb',
  includeFuelSurcharge: true,
  storagePerUnit: 0.45,
  ppcPerUnit: 3.0,
  monthlyUnits: 150
});
assertClose(amz.fbaFulfillmentFee, 4.76, 0.01, 'Amazon 2026 FBA + 3.5% fuel');
assertClose(amz.netProfit, 9.49, 0.01, 'Amazon FBA net profit');

// 9. Freelance Hourly Rate
const hr = Engine.calculateFreelanceHourly({
  targetAnnualNet: 85000,
  billableHoursPerWeek: 25,
  workingWeeks: 46,
  monthlyExpenses: 400,
  taxRatePct: 25,
  rail: 'paypal_intl'
});
assertClose(hr.selectedRail.hourlyRate, 111.48, 0.05, 'Freelance hourly rate PayPal Intl');

console.log('✓ All 9 ClearFee 2026 fee engines passed verification.');
