/**
 * ClearFee 2026 Verified Fee Calculation Engine
 * Shared by Node.js Static Site Generator (for SSR SEO tables) and Browser UI.
 * All rates verified against 2025-2026 public fee schedules.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ClearFeeEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CURRENCIES = {
    USD: { code: 'USD', symbol: '$', name: 'US Dollar', rateToUSD: 1.0 },
    EUR: { code: 'EUR', symbol: '€', name: 'Euro', rateToUSD: 1.08 },
    GBP: { code: 'GBP', symbol: '£', name: 'British Pound', rateToUSD: 1.27 },
    CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', rateToUSD: 0.72 },
    AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rateToUSD: 0.65 }
  };

  // Verified 2026 Payment Processor Profiles
  const PLATFORMS = {
    paypal_us_checkout: {
      id: 'paypal_us_checkout',
      group: 'paypal',
      name: 'PayPal Checkout / Invoice (US)',
      shortName: 'PayPal',
      region: 'US',
      currency: 'USD',
      basePct: 0.0349,
      fixedFee: 0.49,
      intlPct: 0.015,
      fxSpreadPct: 0.03,
      fxMode: 'on_after_fee',
      isHiddenFx: true,
      note: 'US commercial Checkout/Invoice: 3.49% + $0.49 domestic; +1.50% international; +3.0% currency conversion spread.'
    },
    paypal_us_card: {
      id: 'paypal_us_card',
      group: 'paypal',
      name: 'PayPal Standard Card (US)',
      shortName: 'PayPal Card',
      region: 'US',
      currency: 'USD',
      basePct: 0.0299,
      fixedFee: 0.49,
      intlPct: 0.015,
      fxSpreadPct: 0.03,
      fxMode: 'on_after_fee',
      isHiddenFx: true,
      note: 'US standard credit/debit card processing via PayPal: 2.99% + $0.49 domestic; +1.50% international; +3.0% FX spread.'
    },
    paypal_uk: {
      id: 'paypal_uk',
      group: 'paypal',
      name: 'PayPal Commercial (UK)',
      shortName: 'PayPal UK',
      region: 'UK',
      currency: 'GBP',
      basePct: 0.029,
      fixedFee: 0.30,
      intlPct: 0.0199, // Non-EEA global; EEA is 1.29%
      intlEeaPct: 0.0129,
      fxSpreadPct: 0.03,
      fxMode: 'on_after_fee',
      isHiddenFx: true,
      note: 'UK commercial: 2.90% + £0.30 domestic; +1.29% EEA / +1.99% Rest of World; +3.0% currency conversion spread.'
    },
    paypal_eu: {
      id: 'paypal_eu',
      group: 'paypal',
      name: 'PayPal Commercial (EU / Eurozone)',
      shortName: 'PayPal EU',
      region: 'EU',
      currency: 'EUR',
      basePct: 0.0299,
      fixedFee: 0.35,
      intlPct: 0.0199,
      fxSpreadPct: 0.03,
      fxMode: 'on_after_fee',
      isHiddenFx: true,
      note: 'Eurozone commercial baseline (~2.99% + €0.35); +1.99% outside EEA; +3.0% currency conversion spread.'
    },
    stripe_us: {
      id: 'stripe_us',
      group: 'stripe',
      name: 'Stripe Standard (US)',
      shortName: 'Stripe',
      region: 'US',
      currency: 'USD',
      basePct: 0.029,
      fixedFee: 0.30,
      intlPct: 0.015,
      fxSpreadPct: 0.01,
      fxMode: 'on_gross',
      isHiddenFx: false,
      note: 'US online card: 2.9% + $0.30; +1.5% international card; +1.0% currency conversion fee.'
    },
    payoneer_client: {
      id: 'payoneer_client',
      group: 'payoneer',
      name: 'Payoneer (Marketplace / ACH)',
      shortName: 'Payoneer',
      region: 'Global',
      currency: 'USD',
      basePct: 0.01,
      fixedFee: 1.50, // standard same-currency withdrawal under $50k
      intlPct: 0.0,
      fxSpreadPct: 0.02, // up to 2% cross-currency withdrawal markup
      fxMode: 'on_after_fee',
      isHiddenFx: true,
      note: '1% receiving fee (3% if client pays by credit card) + $1.50 same-currency withdrawal, or up to 2.0% FX markup on cross-currency withdrawal.'
    },
    payoneer_card: {
      id: 'payoneer_card',
      group: 'payoneer',
      name: 'Payoneer (Client Credit Card)',
      shortName: 'Payoneer Card',
      region: 'Global',
      currency: 'USD',
      basePct: 0.03,
      fixedFee: 1.50,
      intlPct: 0.0,
      fxSpreadPct: 0.02,
      fxMode: 'on_after_fee',
      isHiddenFx: true,
      note: '3.0% client credit card payment request + up to 2.0% cross-currency withdrawal markup.'
    },
    wise_local: {
      id: 'wise_local',
      group: 'wise',
      name: 'Wise Business (Local Account Details)',
      shortName: 'Wise Business',
      region: 'Global',
      currency: 'USD',
      basePct: 0.0,
      fixedFee: 0.0,
      intlPct: 0.0,
      fxSpreadPct: 0.0035, // Transparent ~0.24%-0.45% conversion fee at mid-market rate
      fxMode: 'on_after_fee',
      isHiddenFx: false,
      note: 'Free ($0) to receive local USD/EUR/GBP/AUD/CAD bank transfers. Mid-market rate with ~0.24%–0.45% transparent conversion fee (modeled at 0.35%).'
    },
    wise_swift: {
      id: 'wise_swift',
      group: 'wise',
      name: 'Wise Business (Incoming SWIFT Wire)',
      shortName: 'Wise SWIFT',
      region: 'Global',
      currency: 'USD',
      basePct: 0.0,
      fixedFee: 6.11,
      intlPct: 0.0,
      fxSpreadPct: 0.0035,
      fxMode: 'on_after_fee',
      isHiddenFx: false,
      note: 'Fixed $6.11 incoming USD SWIFT wire fee + ~0.35% transparent mid-market conversion if converting currencies.'
    }
  };

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function formatMoney(amount, currencyCode) {
    const cur = CURRENCIES[currencyCode] || CURRENCIES.USD;
    const abs = Math.abs(amount);
    const formatted = abs.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return (amount < 0 ? '-' : '') + cur.symbol + formatted;
  }

  function formatPct(pct) {
    return (Math.round(pct * 100) / 100).toFixed(2) + '%';
  }

  /**
   * Forward or Reverse payment processor fee calculation
   */
  function calculatePayment(options) {
    const amount = Math.max(0, Number(options.amount) || 0);
    const platformKey = options.platform || 'paypal_us_checkout';
    const profile = PLATFORMS[platformKey] || PLATFORMS.paypal_us_checkout;
    const isInternational = Boolean(options.isInternational);
    const isCrossCurrency = Boolean(options.isCrossCurrency);
    const mode = options.mode === 'reverse' ? 'reverse' : 'forward';
    const eeaRegion = Boolean(options.eeaRegion);

    const basePct = profile.basePct;
    const intlPct = isInternational
      ? (eeaRegion && profile.intlEeaPct !== undefined ? profile.intlEeaPct : profile.intlPct)
      : 0;
    const fxPct = isCrossCurrency ? profile.fxSpreadPct : 0;
    // Payoneer waives the $1.50 flat fee when charging 2% cross-currency withdrawal,
    // and charges $4.00 for small same-currency withdrawals under $400.
    let fixedFee = profile.fixedFee;
    if (profile.group === 'payoneer') {
      if (isCrossCurrency) {
        fixedFee = 0;
      } else if (amount > 0 && amount < 400) {
        fixedFee = 4.0;
      }
    }

    if (amount <= 0) {
      return {
        platformId: profile.id,
        name: profile.name,
        shortName: profile.shortName,
        mode,
        gross: 0,
        net: 0,
        explicitFee: 0,
        baseFee: 0,
        intlFee: 0,
        fixedFee: 0,
        fxFee: 0,
        totalFee: 0,
        effectiveRate: 0,
        isHiddenFx: profile.isHiddenFx && isCrossCurrency,
        note: profile.note
      };
    }

    let gross = amount;
    if (mode === 'reverse') {
      // Solve for Gross such that Net == desired amount
      if (profile.fxMode === 'on_gross') {
        const denom = 1 - (basePct + intlPct + fxPct);
        gross = denom > 0 ? (amount + fixedFee) / denom : amount;
      } else {
        const denom1 = 1 - fxPct;
        const denom2 = 1 - (basePct + intlPct);
        gross = (denom1 > 0 && denom2 > 0) ? ((amount / denom1) + fixedFee) / denom2 : amount;
      }
    }

    const baseFee = gross * basePct;
    const intlFee = gross * intlPct;
    const explicitFee = baseFee + intlFee + fixedFee;
    let fxFee = 0;
    if (isCrossCurrency) {
      if (profile.fxMode === 'on_gross') {
        fxFee = gross * fxPct;
      } else {
        fxFee = Math.max(0, gross - explicitFee) * fxPct;
      }
    }

    const totalFee = explicitFee + fxFee;
    const net = Math.max(0, gross - totalFee);
    const effectiveRate = gross > 0 ? (totalFee / gross) * 100 : 0;

    return {
      platformId: profile.id,
      name: profile.name,
      shortName: profile.shortName,
      group: profile.group,
      mode,
      gross: round2(gross),
      net: round2(net),
      explicitFee: round2(explicitFee),
      baseFee: round2(baseFee),
      intlFee: round2(intlFee),
      fixedFee: round2(fixedFee),
      fxFee: round2(fxFee),
      totalFee: round2(totalFee),
      effectiveRate: round2(effectiveRate),
      isHiddenFx: profile.isHiddenFx && isCrossCurrency,
      note: profile.note
    };
  }

  /**
   * Compare all major platforms side-by-side for the same payment scenario
   */
  function comparePaymentPlatforms(options) {
    const candidates = options.candidates || [
      'wise_local',
      'payoneer_client',
      'stripe_us',
      'paypal_us_checkout'
    ];
    const results = candidates.map(function (key) {
      return calculatePayment({
        amount: options.amount,
        platform: key,
        isInternational: options.isInternational,
        isCrossCurrency: options.isCrossCurrency,
        mode: options.mode || 'forward',
        eeaRegion: options.eeaRegion
      });
    });

    // Sort by highest net payout (for forward) or lowest gross required (for reverse)
    results.sort(function (a, b) {
      if (options.mode === 'reverse') {
        return a.gross - b.gross;
      }
      return b.net - a.net;
    });

    const best = results[0];
    const primary = results.find(function (r) { return r.platformId === options.primaryPlatform; }) || results[results.length - 1];

    return results.map(function (r, idx) {
      const savingsVsPrimary = options.mode === 'reverse'
        ? round2(primary.gross - r.gross)
        : round2(r.net - primary.net);
      const diffVsBest = options.mode === 'reverse'
        ? round2(r.gross - best.gross)
        : round2(best.net - r.net);
      return Object.assign({}, r, {
        isBest: idx === 0,
        savingsVsPrimary: savingsVsPrimary,
        diffVsBest: diffVsBest
      });
    });
  }

  /**
   * Etsy Seller Full Profit & Offsite Ads Calculator (2026)
   */
  function calculateEtsy(options) {
    const itemPrice = Math.max(0, Number(options.itemPrice) || 0);
    const shippingCharged = Math.max(0, Number(options.shippingCharged) || 0);
    const itemCost = Math.max(0, Number(options.itemCost) || 0);
    const actualShippingCost = Math.max(0, Number(options.actualShippingCost) || 0);
    const quantity = Math.max(1, Number(options.quantity) || 1);
    const offsiteAdsRate = Number(options.offsiteAdsRate) || 0; // 0, 0.12, or 0.15
    const region = options.region || 'US';

    const paymentRates = {
      US: { pct: 0.03, fixed: 0.25 },
      UK: { pct: 0.04, fixed: 0.20 },
      EU: { pct: 0.04, fixed: 0.30 },
      CA: { pct: 0.03, fixed: 0.25 },
      AU: { pct: 0.03, fixed: 0.25 }
    };
    const pRate = paymentRates[region] || paymentRates.US;

    const orderRevenue = (itemPrice * quantity) + shippingCharged;
    const listingFee = 0.20 * quantity;
    const transactionFee = orderRevenue * 0.065;
    const paymentProcessingFee = orderRevenue > 0 ? (orderRevenue * pRate.pct + pRate.fixed) : 0;
    const offsiteAdsFee = orderRevenue * offsiteAdsRate;

    const totalEtsyFees = listingFee + transactionFee + paymentProcessingFee + offsiteAdsFee;
    const totalProductCost = (itemCost * quantity) + actualShippingCost;
    const netProfit = orderRevenue - totalEtsyFees - totalProductCost;
    const profitMargin = orderRevenue > 0 ? (netProfit / orderRevenue) * 100 : 0;
    const feeSharePct = orderRevenue > 0 ? (totalEtsyFees / orderRevenue) * 100 : 0;

    // Compare against Shopify Basic transaction cost (2.9% + $0.30, $0 transaction commission)
    const shopifyBasicOrderFee = orderRevenue > 0 ? (orderRevenue * 0.029 + 0.30) : 0;
    const perOrderSavingsOnShopify = Math.max(0, totalEtsyFees - shopifyBasicOrderFee);
    const ordersToCoverShopifyMonthly = perOrderSavingsOnShopify > 0
      ? Math.ceil(39 / perOrderSavingsOnShopify)
      : null;

    return {
      orderRevenue: round2(orderRevenue),
      listingFee: round2(listingFee),
      transactionFee: round2(transactionFee),
      paymentProcessingFee: round2(paymentProcessingFee),
      offsiteAdsFee: round2(offsiteAdsFee),
      totalEtsyFees: round2(totalEtsyFees),
      totalProductCost: round2(totalProductCost),
      netProfit: round2(netProfit),
      profitMargin: round2(profitMargin),
      feeSharePct: round2(feeSharePct),
      shopifyBasicOrderFee: round2(shopifyBasicOrderFee),
      perOrderSavingsOnShopify: round2(perOrderSavingsOnShopify),
      ordersToCoverShopifyMonthly: ordersToCoverShopifyMonthly
    };
  }

  /**
   * Upwork 2026 Variable Service Fee (0%-15%) + Withdrawal FX Calculator
   */
  function calculateUpwork(options) {
    const gross = Math.max(0, Number(options.amount) || 0);
    const serviceFeePct = Math.min(15, Math.max(0, Number(options.serviceFeePct !== undefined ? options.serviceFeePct : 10)));
    const connectsUsed = Math.max(0, Number(options.connectsUsed) || 0);
    const isCrossCurrency = options.isCrossCurrency !== undefined ? Boolean(options.isCrossCurrency) : true;

    const upworkFee = gross * (serviceFeePct / 100);
    const connectsCost = connectsUsed * 0.15;
    const afterUpwork = Math.max(0, gross - upworkFee);

    // Compare 4 withdrawal rails from Upwork
    const rails = [
      {
        id: 'wise_ach',
        name: 'Wise Business (USD ACH)',
        withdrawalFee: 0,
        fxPct: isCrossCurrency ? 0.0035 : 0,
        badge: 'Best Payout'
      },
      {
        id: 'direct_bank',
        name: 'Direct to Local Bank',
        withdrawalFee: gross > 0 ? 0.99 : 0,
        fxPct: isCrossCurrency ? 0.025 : 0,
        badge: 'Bank FX Spread'
      },
      {
        id: 'payoneer',
        name: 'Payoneer Withdrawal',
        withdrawalFee: gross > 0 ? 2.00 : 0,
        fxPct: isCrossCurrency ? 0.02 : 0,
        badge: 'Up to 2% FX'
      },
      {
        id: 'paypal',
        name: 'PayPal Withdrawal',
        withdrawalFee: gross > 0 ? 2.00 : 0,
        fxPct: isCrossCurrency ? 0.03 : 0,
        badge: '3% FX Markup'
      }
    ].map(function (rail) {
      const fxFee = Math.max(0, afterUpwork - rail.withdrawalFee) * rail.fxPct;
      const totalWithdrawalCost = rail.withdrawalFee + fxFee;
      const finalNet = Math.max(0, afterUpwork - totalWithdrawalCost - connectsCost);
      const totalAllFees = upworkFee + totalWithdrawalCost + connectsCost;
      return {
        id: rail.id,
        name: rail.name,
        badge: rail.badge,
        withdrawalFee: round2(rail.withdrawalFee),
        fxFee: round2(fxFee),
        totalWithdrawalCost: round2(totalWithdrawalCost),
        finalNet: round2(finalNet),
        totalAllFees: round2(totalAllFees),
        effectiveRate: gross > 0 ? round2((totalAllFees / gross) * 100) : 0
      };
    });

    rails.sort(function (a, b) { return b.finalNet - a.finalNet; });
    const bestNet = rails[0].finalNet;
    const worstNet = rails[rails.length - 1].finalNet;

    return {
      gross: round2(gross),
      serviceFeePct: serviceFeePct,
      upworkFee: round2(upworkFee),
      connectsCost: round2(connectsCost),
      afterUpwork: round2(afterUpwork),
      withdrawalSavings: round2(bestNet - worstNet),
      rails: rails
    };
  }

  /**
   * Shopify Plan Break-Even & Fee Comparison Calculator (2026)
   */
  function calculateShopify(options) {
    const monthlyRevenue = Math.max(0, Number(options.monthlyRevenue) || 0);
    const aov = Math.max(1, Number(options.aov) || 65);
    const billingCycle = options.billingCycle === 'annual' ? 'annual' : 'monthly';
    const useThirdPartyGateway = Boolean(options.useThirdPartyGateway);
    const thirdPartyCardPct = 0.029;
    const thirdPartyCardFixed = 0.30;

    const orders = monthlyRevenue / aov;

    const planDefs = [
      {
        id: 'basic',
        name: 'Basic',
        monthlySub: billingCycle === 'annual' ? 29 : 39,
        spPct: 0.029,
        spFixed: 0.30,
        thirdPartySurcharge: 0.02
      },
      {
        id: 'grow',
        name: 'Grow',
        monthlySub: billingCycle === 'annual' ? 79 : 105,
        spPct: 0.026,
        spFixed: 0.30,
        thirdPartySurcharge: 0.01
      },
      {
        id: 'advanced',
        name: 'Advanced',
        monthlySub: billingCycle === 'annual' ? 299 : 399,
        spPct: 0.024,
        spFixed: 0.30,
        thirdPartySurcharge: 0.006
      }
    ];

    const plans = planDefs.map(function (p) {
      const cardFees = useThirdPartyGateway
        ? (monthlyRevenue * thirdPartyCardPct + orders * thirdPartyCardFixed)
        : (monthlyRevenue * p.spPct + orders * p.spFixed);
      const thirdPartyPenalty = useThirdPartyGateway ? (monthlyRevenue * p.thirdPartySurcharge) : 0;
      const totalMonthlyCost = p.monthlySub + cardFees + thirdPartyPenalty;
      const effectiveRate = monthlyRevenue > 0 ? (totalMonthlyCost / monthlyRevenue) * 100 : 0;
      return {
        id: p.id,
        name: p.name,
        monthlySub: p.monthlySub,
        cardPctLabel: (p.spPct * 100).toFixed(1) + '% + $0.30',
        thirdPartySurchargeLabel: (p.thirdPartySurcharge * 100).toFixed(1) + '%',
        cardFees: round2(cardFees),
        thirdPartyPenalty: round2(thirdPartyPenalty),
        totalMonthlyCost: round2(totalMonthlyCost),
        effectiveRate: round2(effectiveRate)
      };
    });

    const sorted = plans.slice().sort(function (a, b) { return a.totalMonthlyCost - b.totalMonthlyCost; });
    const recommendedId = sorted[0].id;
    const savingsVsBasic = round2(plans[0].totalMonthlyCost - sorted[0].totalMonthlyCost);

    // Exact break-even revenue thresholds
    const rateDiffBasicToGrow = useThirdPartyGateway ? 0.01 : 0.003;
    const subDiffBasicToGrow = planDefs[1].monthlySub - planDefs[0].monthlySub;
    const breakEvenBasicToGrow = Math.round(subDiffBasicToGrow / rateDiffBasicToGrow);

    const rateDiffGrowToAdvanced = useThirdPartyGateway ? 0.004 : 0.002;
    const subDiffGrowToAdvanced = planDefs[2].monthlySub - planDefs[1].monthlySub;
    const breakEvenGrowToAdvanced = Math.round(subDiffGrowToAdvanced / rateDiffGrowToAdvanced);

    return {
      monthlyRevenue: round2(monthlyRevenue),
      aov: round2(aov),
      estimatedOrders: Math.round(orders),
      billingCycle: billingCycle,
      useThirdPartyGateway: useThirdPartyGateway,
      recommendedId: recommendedId,
      recommendedName: sorted[0].name,
      savingsVsBasic: savingsVsBasic,
      breakEvenBasicToGrow: breakEvenBasicToGrow,
      breakEvenGrowToAdvanced: breakEvenGrowToAdvanced,
      plans: plans.map(function (p) {
        return Object.assign({}, p, { isRecommended: p.id === recommendedId });
      })
    };
  }

  /**
   * 5. TikTok Shop US 2026 Seller Referral Fee & Net Profit Calculator
   * Verified 2026 US official schedule:
   * - 6.0% standard referral fee across most categories (5.0% select Fine Jewelry / Pre-Owned)
   * - Fee base = (Item Price * Qty) - Seller Discount + Buyer Shipping Fee
   * - Optional creator affiliate commission (0%-30% on net item sales after seller discount)
   */
  function calculateTikTokShop(options) {
    const itemPrice = Math.max(0, Number(options.itemPrice) || 0);
    const shippingCharged = Math.max(0, Number(options.shippingCharged) || 0);
    const sellerDiscount = Math.max(0, Number(options.sellerDiscount) || 0);
    const itemCost = Math.max(0, Number(options.itemCost) || 0);
    const actualShippingCost = Math.max(0, Number(options.actualShippingCost) || 0);
    const quantity = Math.max(1, Number(options.quantity) || 1);
    const referralRate = Math.max(0, Math.min(0.25, Number(options.referralRate !== undefined ? options.referralRate : 0.06)));
    const affiliatePct = Math.max(0, Math.min(50, Number(options.affiliatePct) || 0));

    const grossItemSales = itemPrice * quantity;
    const netItemSales = Math.max(0, grossItemSales - sellerDiscount);
    const feeBase = netItemSales + shippingCharged;
    const referralFee = feeBase * referralRate;
    const affiliateFee = netItemSales * (affiliatePct / 100);
    const totalPlatformFees = referralFee + affiliateFee;
    const totalProductCost = (itemCost * quantity) + actualShippingCost;
    const netProfit = feeBase - totalPlatformFees - totalProductCost;
    const profitMargin = feeBase > 0 ? (netProfit / feeBase) * 100 : 0;
    const feeSharePct = feeBase > 0 ? (totalPlatformFees / feeBase) * 100 : 0;

    // Compare against Shopify Basic card fee (2.9% + $0.30, 0% marketplace referral fee)
    const shopifyBasicOrderFee = feeBase > 0 ? (feeBase * 0.029 + 0.30) : 0;
    const perOrderSavingsOnShopify = Math.max(0, referralFee - shopifyBasicOrderFee);
    const perOrderSavingsInclAff = Math.max(0, totalPlatformFees - shopifyBasicOrderFee);
    const ordersToCoverShopifyMonthly = perOrderSavingsOnShopify > 0
      ? Math.ceil(39 / perOrderSavingsOnShopify)
      : null;

    return {
      grossItemSales: round2(grossItemSales),
      netItemSales: round2(netItemSales),
      orderRevenue: round2(feeBase),
      referralRate: referralRate,
      referralFee: round2(referralFee),
      affiliatePct: affiliatePct,
      affiliateFee: round2(affiliateFee),
      totalPlatformFees: round2(totalPlatformFees),
      totalProductCost: round2(totalProductCost),
      netProfit: round2(netProfit),
      profitMargin: round2(profitMargin),
      feeSharePct: round2(feeSharePct),
      shopifyBasicOrderFee: round2(shopifyBasicOrderFee),
      perOrderSavingsOnShopify: round2(perOrderSavingsOnShopify),
      perOrderSavingsInclAff: round2(perOrderSavingsInclAff),
      ordersToCoverShopifyMonthly: ordersToCoverShopifyMonthly
    };
  }

  /**
   * 6. Fiverr 2026 Seller Fee (Flat 20%) + Cross-Currency Withdrawal Calculator
   * Verified 2026 schedule:
   * - Flat 20% seller cut on gig, extras, custom offers & tips (no volume tiers)
   * - Withdrawal rails:
   *   - Wise USD ACH via Bank Transfer USD: $1.00 fee + ~0.35% mid-market FX
   *   - Payoneer Local Bank Transfer: $3.00 fee + ~2.0% FX markup
   *   - PayPal Withdrawal: $0 Fiverr fee + ~3.0% PayPal FX spread
   *   - Payoneer Account Balance (USD -> local bank): $3.00 + ~2.0% FX (or $1.50 same-currency)
   */
  function calculateFiverr(options) {
    const rawAmount = Math.max(0, Number(options.amount) || 0);
    const mode = options.mode === 'reverse' ? 'reverse' : 'forward';
    const isCrossCurrency = options.isCrossCurrency !== undefined ? Boolean(options.isCrossCurrency) : true;
    const fiverrRate = 0.20;

    // In reverse mode, solve for gross gig price so after 20% Fiverr cut seller balance == rawAmount
    const gross = mode === 'reverse' ? (rawAmount / (1 - fiverrRate)) : rawAmount;
    const fiverrFee = gross * fiverrRate;
    const afterFiverr = Math.max(0, gross - fiverrFee);

    const rails = [
      {
        id: 'wise_usd',
        name: 'Wise USD Account (via USD Bank Transfer)',
        withdrawalFee: gross > 0 ? 1.00 : 0,
        fxPct: isCrossCurrency ? 0.0035 : 0,
        badge: 'Best Payout'
      },
      {
        id: 'payoneer_bank',
        name: 'Bank Transfer (via Payoneer Local)',
        withdrawalFee: gross > 0 ? 3.00 : 0,
        fxPct: isCrossCurrency ? 0.02 : 0,
        badge: 'Up to 2% FX'
      },
      {
        id: 'paypal',
        name: 'PayPal Withdrawal',
        withdrawalFee: 0,
        fxPct: isCrossCurrency ? 0.03 : 0,
        badge: isCrossCurrency ? '3% FX Markup' : '$0 Same-Currency'
      }
    ].map(function (rail) {
      const postWithdraw = Math.max(0, afterFiverr - rail.withdrawalFee);
      const fxFee = postWithdraw * rail.fxPct;
      const totalWithdrawalCost = rail.withdrawalFee + fxFee;
      const finalNet = Math.max(0, afterFiverr - totalWithdrawalCost);
      const totalAllFees = fiverrFee + totalWithdrawalCost;
      return {
        id: rail.id,
        name: rail.name,
        badge: rail.badge,
        withdrawalFee: round2(rail.withdrawalFee),
        fxFee: round2(fxFee),
        totalWithdrawalCost: round2(totalWithdrawalCost),
        finalNet: round2(finalNet),
        totalAllFees: round2(totalAllFees),
        effectiveRate: gross > 0 ? round2((totalAllFees / gross) * 100) : 0
      };
    });

    rails.sort(function (a, b) { return b.finalNet - a.finalNet; });
    const bestNet = rails[0].finalNet;
    const worstNet = rails[rails.length - 1].finalNet;

    return {
      mode: mode,
      gross: round2(gross),
      fiverrFee: round2(fiverrFee),
      afterFiverr: round2(afterFiverr),
      isCrossCurrency: isCrossCurrency,
      withdrawalSavings: round2(bestNet - worstNet),
      rails: rails
    };
  }

  /**
   * 7. Digital Product Creator Fee Comparison (2026):
   *    Gumroad vs Lemon Squeezy vs Stripe Standard
   * Verified 2026 schedules:
   * - Gumroad (MoR): 10% + $0.50 Direct (all-in) OR 30% flat via Gumroad Discover
   * - Lemon Squeezy (MoR): 5% + $0.50 base + 1.5% international + 1.5% PayPal + 0.5% subscription
   * - Stripe Standard (Self-managed): 2.9% + $0.30 base + 1.5% intl card + 1.0% FX (+ optional 0.5% Stripe Tax)
   */
  function calculateDigitalPlatforms(options) {
    const productPrice = Math.max(0, Number(options.productPrice) || 0);
    const monthlySales = Math.max(1, Number(options.monthlySales) || 1);
    const isInternational = Boolean(options.isInternational);
    const isSubscription = Boolean(options.isSubscription);
    const usePayPal = Boolean(options.usePayPal);
    const useGumroadDiscover = Boolean(options.useGumroadDiscover);
    const includeStripeTax = Boolean(options.includeStripeTax);

    const monthlyGross = productPrice * monthlySales;

    function buildPlatform(id, name, group, badge, isMoR, pctRate, fixedPerSale, extraNote) {
      const feePerSale = productPrice > 0 ? (productPrice * pctRate + fixedPerSale) : 0;
      const netPerSale = Math.max(0, productPrice - feePerSale);
      const monthlyFees = feePerSale * monthlySales;
      const monthlyNet = Math.max(0, monthlyGross - monthlyFees);
      const effectiveRate = productPrice > 0 ? (feePerSale / productPrice) * 100 : 0;
      return {
        id: id,
        name: name,
        group: group,
        badge: badge,
        isMoR: isMoR,
        pctRateLabel: (pctRate * 100).toFixed(1) + '%' + (fixedPerSale > 0 ? ' + $' + fixedPerSale.toFixed(2) : ''),
        feePerSale: round2(feePerSale),
        netPerSale: round2(netPerSale),
        monthlyFees: round2(monthlyFees),
        monthlyNet: round2(monthlyNet),
        annualNet: round2(monthlyNet * 12),
        effectiveRate: round2(effectiveRate),
        note: extraNote
      };
    }

    const gumroadPct = useGumroadDiscover ? 0.30 : 0.10;
    const gumroadFixed = useGumroadDiscover ? 0.00 : 0.50;
    const gumroad = buildPlatform(
      'gumroad',
      useGumroadDiscover ? 'Gumroad (Discover Marketplace)' : 'Gumroad (Direct Link)',
      'gumroad',
      'Merchant of Record',
      true,
      gumroadPct,
      gumroadFixed,
      useGumroadDiscover ? '30% flat marketplace discovery fee (tax & processing included).' : '10% + $0.50 all-inclusive (processing & global VAT/tax included).'
    );

    const lsPct = 0.05 + (isInternational ? 0.015 : 0) + (usePayPal ? 0.015 : 0) + (isSubscription ? 0.005 : 0);
    const lemon = buildPlatform(
      'lemon_squeezy',
      'Lemon Squeezy (MoR)',
      'lemon',
      'Merchant of Record',
      true,
      lsPct,
      0.50,
      '5% + $0.50 base' + (isInternational ? ' + 1.5% intl' : '') + (usePayPal ? ' + 1.5% PayPal' : '') + (isSubscription ? ' + 0.5% sub' : '') + '.'
    );

    const stripePct = 0.029 + (isInternational ? 0.025 : 0) + (includeStripeTax ? 0.005 : 0); // +1.5% intl + 1.0% FX
    const stripe = buildPlatform(
      'stripe',
      includeStripeTax ? 'Stripe + Stripe Tax' : 'Stripe Standard',
      'stripe',
      'Self-Managed Tax',
      false,
      stripePct,
      0.30,
      '2.9% + $0.30 base' + (isInternational ? ' + 1.5% intl + 1.0% FX' : '') + (includeStripeTax ? ' + 0.5% Stripe Tax' : ' (you file VAT/tax)') + '.'
    );

    const platforms = [stripe, lemon, gumroad].sort(function (a, b) { return b.monthlyNet - a.monthlyNet; });
    const best = platforms[0];

    return {
      productPrice: round2(productPrice),
      monthlySales: monthlySales,
      monthlyGross: round2(monthlyGross),
      bestId: best.id,
      bestName: best.name,
      bestGroup: best.group,
      annualSavingsVsGumroad: round2((best.monthlyNet - gumroad.monthlyNet) * 12),
      monthlySavingsVsGumroad: round2(best.monthlyNet - gumroad.monthlyNet),
      platforms: platforms.map(function (p, idx) {
        return Object.assign({}, p, {
          isBest: idx === 0,
          monthlyDiffVsBest: round2(best.monthlyNet - p.monthlyNet)
        });
      })
    };
  }

  /**
   * 8. Amazon FBA US 2026 Profit & Margin Calculator
   * Verified Jan 15, 2026 FBA schedule + April 17, 2026 3.5% Fuel & Logistics Surcharge:
   * - Referral fee: category % (default 15%, $0.30 minimum)
   * - FBA fulfillment fee: size tier baseline adjusted for 2026 price bands (<$10 low-price FBA, $10-$50, >$50)
   * - Optional 3.5% Fuel & Logistics surcharge
   * - Monthly storage + PPC ad spend + COGS + inbound shipping
   */
  const AMAZON_FBA_TIERS = {
    small_std_8oz: { label: 'Small Standard (≤ 8 oz)', low: 2.55, mid: 3.45, high: 3.71 },
    small_std_16oz: { label: 'Small Standard (8–16 oz)', low: 2.95, mid: 3.85, high: 4.11 },
    large_std_1lb: { label: 'Large Standard (≤ 1 lb)', low: 3.75, mid: 4.60, high: 4.85 },
    large_std_2lb: { label: 'Large Standard (1–2 lb)', low: 4.90, mid: 5.75, high: 6.00 },
    large_std_3lb: { label: 'Large Standard (2–3 lb)', low: 5.80, mid: 6.65, high: 6.90 },
    small_oversize: { label: 'Small Oversize / Bulky', low: 9.75, mid: 9.75, high: 10.05 }
  };

  function calculateAmazonFBA(options) {
    const salePrice = Math.max(0, Number(options.salePrice) || 0);
    const productCost = Math.max(0, Number(options.productCost) || 0);
    const inboundShipping = Math.max(0, Number(options.inboundShipping) || 0);
    const referralPct = Math.max(0, Math.min(0.45, Number(options.referralPct !== undefined ? options.referralPct : 0.15)));
    const sizeTierKey = options.sizeTier || 'large_std_1lb';
    const tier = AMAZON_FBA_TIERS[sizeTierKey] || AMAZON_FBA_TIERS.large_std_1lb;
    const includeFuelSurcharge = options.includeFuelSurcharge !== undefined ? Boolean(options.includeFuelSurcharge) : true;
    const storagePerUnit = Math.max(0, Number(options.storagePerUnit) || 0);
    const ppcPerUnit = Math.max(0, Number(options.ppcPerUnit) || 0);
    const monthlyUnits = Math.max(1, Number(options.monthlyUnits) || 1);

    // Referral fee: max($0.30, salePrice * referralPct) when salePrice > 0
    const referralFee = salePrice > 0 ? Math.max(0.30, salePrice * referralPct) : 0;

    // 2026 price-band adjusted FBA base fee
    let baseFbaFee = 0;
    if (salePrice > 0) {
      if (salePrice < 10) baseFbaFee = tier.low;
      else if (salePrice <= 50) baseFbaFee = tier.mid;
      else baseFbaFee = tier.high;
    }
    const fuelSurcharge = includeFuelSurcharge ? baseFbaFee * 0.035 : 0;
    const fbaFulfillmentFee = baseFbaFee + fuelSurcharge;

    const totalAmazonFees = referralFee + fbaFulfillmentFee + storagePerUnit;
    const landedCost = productCost + inboundShipping;
    const netProfit = salePrice - totalAmazonFees - landedCost - ppcPerUnit;
    const profitMargin = salePrice > 0 ? (netProfit / salePrice) * 100 : 0;
    const roi = landedCost > 0 ? (netProfit / landedCost) * 100 : 0;
    const feeSharePct = salePrice > 0 ? (totalAmazonFees / salePrice) * 100 : 0;

    // Compare Amazon referral fee vs Shopify Basic card fee (2.9% + $0.30) for repeat customers
    const shopifyCardFee = salePrice > 0 ? (salePrice * 0.029 + 0.30) : 0;
    const referralSavingsOnShopify = Math.max(0, referralFee - shopifyCardFee);

    return {
      salePrice: round2(salePrice),
      tierLabel: tier.label,
      referralPct: referralPct,
      referralFee: round2(referralFee),
      baseFbaFee: round2(baseFbaFee),
      fuelSurcharge: round2(fuelSurcharge),
      fbaFulfillmentFee: round2(fbaFulfillmentFee),
      storagePerUnit: round2(storagePerUnit),
      ppcPerUnit: round2(ppcPerUnit),
      totalAmazonFees: round2(totalAmazonFees),
      landedCost: round2(landedCost),
      netProfit: round2(netProfit),
      monthlyProfit: round2(netProfit * monthlyUnits),
      monthlyRevenue: round2(salePrice * monthlyUnits),
      profitMargin: round2(profitMargin),
      roi: round2(roi),
      feeSharePct: round2(feeSharePct),
      shopifyCardFee: round2(shopifyCardFee),
      referralSavingsOnShopify: round2(referralSavingsOnShopify)
    };
  }

  /**
   * 9. Freelance Hourly Rate Calculator (Reverse Target Income + Platform & FX Cuts)
   */
  const FREELANCE_BILLING_RAILS = {
    wise_direct: { id: 'wise_direct', name: 'Direct Invoice via Wise (0.35% FX)', feeRate: 0.0035, group: 'wise' },
    stripe_intl: { id: 'stripe_intl', name: 'Direct Card via Stripe Intl + FX (5.4%)', feeRate: 0.054, group: 'stripe' },
    paypal_intl: { id: 'paypal_intl', name: 'PayPal Intl + 3% FX Spread (~7.85%)', feeRate: 0.0785, group: 'paypal' },
    upwork_wise: { id: 'upwork_wise', name: 'Upwork 10% + Wise USD ACH (~10.3%)', feeRate: 0.1032, group: 'upwork' },
    upwork_paypal: { id: 'upwork_paypal', name: 'Upwork 10% + PayPal FX (~12.7%)', feeRate: 0.127, group: 'upwork' },
    fiverr_paypal: { id: 'fiverr_paypal', name: 'Fiverr 20% + PayPal FX (~22.4%)', feeRate: 0.224, group: 'fiverr' }
  };

  function calculateFreelanceHourly(options) {
    const targetAnnualNet = Math.max(0, Number(options.targetAnnualNet) || 0);
    const billableHoursPerWeek = Math.max(1, Math.min(80, Number(options.billableHoursPerWeek) || 25));
    const workingWeeks = Math.max(1, Math.min(52, Number(options.workingWeeks) || 46));
    const monthlyExpenses = Math.max(0, Number(options.monthlyExpenses) || 0);
    const taxRatePct = Math.max(0, Math.min(60, Number(options.taxRatePct) || 0));
    const railKey = options.rail || 'paypal_intl';
    const selectedRail = FREELANCE_BILLING_RAILS[railKey] || FREELANCE_BILLING_RAILS.paypal_intl;

    const annualBillableHours = billableHoursPerWeek * workingWeeks;
    const annualExpenses = monthlyExpenses * 12;
    const taxRate = taxRatePct / 100;
    // Required pre-tax profit to achieve targetAnnualNet after tax
    const preTaxIncomeNeeded = taxRate < 0.99 ? (targetAnnualNet / (1 - taxRate)) : targetAnnualNet;
    const annualTaxAmount = preTaxIncomeNeeded - targetAnnualNet;
    // Net cash needed from clients after platform/FX fees = preTaxIncomeNeeded + annualExpenses
    const netCashNeeded = preTaxIncomeNeeded + annualExpenses;

    function solveForRail(rail) {
      const denom = Math.max(0.05, 1 - rail.feeRate);
      const grossBilling = netCashNeeded / denom;
      const annualPlatformFees = grossBilling - netCashNeeded;
      const hourlyRate = grossBilling / annualBillableHours;
      const dayRate = hourlyRate * 8;
      return {
        id: rail.id,
        name: rail.name,
        group: rail.group,
        feePct: round2(rail.feeRate * 100),
        grossBilling: round2(grossBilling),
        annualPlatformFees: round2(annualPlatformFees),
        hourlyRate: round2(hourlyRate),
        dayRate: round2(dayRate)
      };
    }

    const current = solveForRail(selectedRail);
    const wiseBench = solveForRail(FREELANCE_BILLING_RAILS.wise_direct);
    const comparisons = ['wise_direct', 'stripe_intl', 'paypal_intl', 'upwork_wise', 'fiverr_paypal'].map(function (k) {
      const r = solveForRail(FREELANCE_BILLING_RAILS[k]);
      return Object.assign({}, r, {
        isBest: k === 'wise_direct',
        isSelected: k === selectedRail.id,
        extraHourlyVsWise: round2(r.hourlyRate - wiseBench.hourlyRate),
        extraAnnualFeesVsWise: round2(r.annualPlatformFees - wiseBench.annualPlatformFees)
      });
    });

    return {
      targetAnnualNet: round2(targetAnnualNet),
      annualBillableHours: annualBillableHours,
      annualExpenses: round2(annualExpenses),
      annualTaxAmount: round2(annualTaxAmount),
      netCashNeeded: round2(netCashNeeded),
      selectedRail: current,
      wiseBench: wiseBench,
      annualSavingsWithWise: round2(Math.max(0, current.annualPlatformFees - wiseBench.annualPlatformFees)),
      hourlyReductionWithWise: round2(Math.max(0, current.hourlyRate - wiseBench.hourlyRate)),
      comparisons: comparisons
    };
  }

  return {
    CURRENCIES: CURRENCIES,
    PLATFORMS: PLATFORMS,
    AMAZON_FBA_TIERS: AMAZON_FBA_TIERS,
    FREELANCE_BILLING_RAILS: FREELANCE_BILLING_RAILS,
    formatMoney: formatMoney,
    formatPct: formatPct,
    calculatePayment: calculatePayment,
    comparePaymentPlatforms: comparePaymentPlatforms,
    calculateEtsy: calculateEtsy,
    calculateUpwork: calculateUpwork,
    calculateShopify: calculateShopify,
    calculateTikTokShop: calculateTikTokShop,
    calculateFiverr: calculateFiverr,
    calculateDigitalPlatforms: calculateDigitalPlatforms,
    calculateAmazonFBA: calculateAmazonFBA,
    calculateFreelanceHourly: calculateFreelanceHourly
  };
}));
