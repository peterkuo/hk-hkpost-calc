'use strict';

(function (root) {
  const REGISTERED_FEE_HKD = 15.5;

  const RATE_SCHEDULES = Object.freeze({
    rev2026: Object.freeze({
      id: 'rev2026',
      effectiveDate: '2026-04-13',
      smallLetter: Object.freeze([
        { maxG: 30, price: 2.4 },
        { maxG: 50, price: 3.5 }
      ]),
      largeLetter: Object.freeze([
        { maxG: 50, price: 4.3 },
        { maxG: 100, price: 5.6 },
        { maxG: 250, price: 8.2 },
        { maxG: 500, price: 14.9 }
      ]),
      packet: Object.freeze([
        { maxG: 100, price: 5.9 },
        { maxG: 250, price: 8.5 },
        { maxG: 500, price: 15.8 },
        { maxG: 1000, price: 30.4 },
        { maxG: 2000, price: 48.4 }
      ])
    }),
    pre2026: Object.freeze({
      id: 'pre2026',
      effectiveDate: '2022-09-26',
      smallLetter: Object.freeze([
        { maxG: 30, price: 2.2 },
        { maxG: 50, price: 3.3 }
      ]),
      largeLetter: Object.freeze([
        { maxG: 50, price: 4.1 },
        { maxG: 100, price: 5.4 },
        { maxG: 250, price: 7.9 },
        { maxG: 500, price: 14.6 }
      ]),
      packet: Object.freeze([
        { maxG: 100, price: 5.6 },
        { maxG: 250, price: 8.2 },
        { maxG: 500, price: 15.5 },
        { maxG: 1000, price: 30.0 },
        { maxG: 2000, price: 48.0 }
      ])
    })
  });

  const EC_GET_TIERS = Object.freeze({
    ipostal: Object.freeze([
      { maxG: 500, price: 10.0 },
      { maxG: 2000, price: 13.0 },
      { maxG: 5000, price: 20.0 },
      { maxG: 10000, price: 30.0 },
      { maxG: 20000, price: 45.0 }
    ]),
    counter: Object.freeze([
      { maxG: 500, price: 10.0 },
      { maxG: 2000, price: 13.0 },
      { maxG: 5000, price: 20.0 },
      { maxG: 10000, price: 30.0 },
      { maxG: 20000, price: 45.0 }
    ]),
    sevenEleven: Object.freeze([
      { maxG: 2000, price: 13.0 }
    ])
  });

  const MAIL_LIMITS = Object.freeze({
    minMidMm: 90,
    minMaxMm: 140,
    smallLetter: Object.freeze({ maxWeightG: 50, maxThickMm: 5, maxMidMm: 165, maxMaxMm: 245 }),
    largeLetter: Object.freeze({ maxWeightG: 500, maxThickMm: 20, maxMidMm: 305, maxMaxMm: 381 }),
    packet: Object.freeze({ maxWeightG: 2000, maxSumMm: 900, maxLongestMm: 600 }),
    ecGet: Object.freeze({
      ipostal: Object.freeze({ maxWeightG: 20000, dimsMm: [260, 380, 450] }),
      counter: Object.freeze({ maxWeightG: 20000, maxLongestMm: 1500, maxLengthGirthMm: 3000 }),
      sevenEleven: Object.freeze({ maxWeightG: 2000, dimsMm: [260, 380, 450] })
    })
  });

  const PRESETS = Object.freeze({
    dl: Object.freeze({ id: 'dl', lengthMm: 220, widthMm: 110, thicknessMm: 3, weightG: 20 }),
    a4: Object.freeze({ id: 'a4', lengthMm: 297, widthMm: 210, thicknessMm: 8, weightG: 80 }),
    bubble: Object.freeze({ id: 'bubble', lengthMm: 250, widthMm: 180, thicknessMm: 25, weightG: 180 }),
    box: Object.freeze({ id: 'box', lengthMm: 240, widthMm: 180, thicknessMm: 120, weightG: 750 })
  });

  const DEFAULT_CONFIG = Object.freeze({
    schemaVersion: 1,
    weightG: 80,
    lengthMm: 297,
    widthMm: 210,
    thicknessMm: 8,
    ecChannel: 'ipostal',
    registered: false,
    rateSchedule: 'rev2026'
  });

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function normalizeConfig(raw = {}) {
    const ecChannel = raw.ecChannel === 'counter' || raw.ecChannel === 'sevenEleven'
      ? raw.ecChannel : 'ipostal';
    const rateSchedule = raw.rateSchedule === 'pre2026' ? 'pre2026' : 'rev2026';
    return {
      schemaVersion: 1,
      weightG: clampNum(raw.weightG, 1, 25000, DEFAULT_CONFIG.weightG),
      lengthMm: clampNum(raw.lengthMm, 1, 2000, DEFAULT_CONFIG.lengthMm),
      widthMm: clampNum(raw.widthMm, 1, 2000, DEFAULT_CONFIG.widthMm),
      thicknessMm: clampNum(raw.thicknessMm, 1, 1000, DEFAULT_CONFIG.thicknessMm),
      ecChannel,
      registered: Boolean(raw.registered),
      rateSchedule
    };
  }

  function lookupTierPrice(weightG, tiers) {
    for (const tier of tiers) {
      if (weightG <= tier.maxG) return { price: tier.price, tierMaxG: tier.maxG };
    }
    return null;
  }

  function roundMoney(value) {
    return Math.round(value * 10) / 10;
  }

  function formatMoneyHKD(amount) {
    if (!Number.isFinite(amount)) return '—';
    return 'HK$' + amount.toFixed(1);
  }

  function evaluateStandardTier(id, dims, weightG, limits, tiers, registered) {
    const { dMin, dMid, dMax, sumMm } = dims;
    const reasons = [];
    if (dMid < MAIL_LIMITS.minMidMm || dMax < MAIL_LIMITS.minMaxMm) {
      reasons.push('belowMinSize');
    }
    if (id === 'packet') {
      if (sumMm > limits.maxSumMm) reasons.push('overSum900');
      if (dMax > limits.maxLongestMm) reasons.push('overLongest600');
    } else {
      if (dMin > limits.maxThickMm) reasons.push('overThick');
      if (dMid > limits.maxMidMm || dMax > limits.maxMaxMm) reasons.push('overArea');
    }
    if (weightG > limits.maxWeightG) {
      reasons.push('overWeight');
    }

    const eligible = reasons.length === 0;
    const baseLookup = eligible ? lookupTierPrice(weightG, tiers) : null;
    const basePrice = baseLookup ? baseLookup.price : null;
    const addOn = registered && basePrice !== null ? REGISTERED_FEE_HKD : 0;
    const totalPrice = basePrice !== null ? roundMoney(basePrice + addOn) : null;

    return {
      id,
      eligible,
      reasons,
      basePrice,
      registeredFee: addOn,
      totalPrice,
      tierMaxG: baseLookup ? baseLookup.tierMaxG : null
    };
  }

  function evaluateEcGet(dims, weightG, channel) {
    const { dMin, dMid, dMax, lengthPlusGirthMm } = dims;
    const limits = MAIL_LIMITS.ecGet[channel] || MAIL_LIMITS.ecGet.ipostal;
    const tiers = EC_GET_TIERS[channel] || EC_GET_TIERS.ipostal;
    const reasons = [];

    if (channel === 'counter') {
      if (dMax > limits.maxLongestMm) reasons.push('overLength1500');
      if (lengthPlusGirthMm > limits.maxLengthGirthMm) reasons.push('overGirth3000');
    } else {
      const [limMin, limMid, limMax] = limits.dimsMm;
      if (dMin > limMin || dMid > limMid || dMax > limMax) {
        reasons.push('overLockerSize');
      }
    }
    if (weightG > limits.maxWeightG) {
      reasons.push('overWeight');
    }

    const eligible = reasons.length === 0;
    const lookup = eligible ? lookupTierPrice(weightG, tiers) : null;
    const totalPrice = lookup ? lookup.price : null;
    const smallItemTip = eligible && weightG < 500 &&
      ((dMin <= 20 && dMax < 305) || (dMin > 20 && (dMid < 90 || dMax < 140)));

    return {
      id: 'ecGet',
      channel,
      eligible,
      reasons,
      smallItemTip,
      basePrice: totalPrice,
      registeredFee: 0,
      totalPrice,
      tierMaxG: lookup ? lookup.tierMaxG : null
    };
  }

  function evaluateMailOptions(rawConfig = {}) {
    const config = normalizeConfig(rawConfig);
    const schedule = RATE_SCHEDULES[config.rateSchedule] || RATE_SCHEDULES.rev2026;
    const sorted = [config.thicknessMm, config.widthMm, config.lengthMm].sort((a, b) => a - b);
    const dims = {
      dMin: sorted[0],
      dMid: sorted[1],
      dMax: sorted[2],
      sumMm: sorted[0] + sorted[1] + sorted[2],
      lengthPlusGirthMm: sorted[2] + 2 * (sorted[0] + sorted[1])
    };

    const smallLetter = evaluateStandardTier(
      'smallLetter', dims, config.weightG, MAIL_LIMITS.smallLetter, schedule.smallLetter, config.registered
    );
    const largeLetter = evaluateStandardTier(
      'largeLetter', dims, config.weightG, MAIL_LIMITS.largeLetter, schedule.largeLetter, config.registered
    );
    const packet = evaluateStandardTier(
      'packet', dims, config.weightG, MAIL_LIMITS.packet, schedule.packet, config.registered
    );
    const ecGet = evaluateEcGet(dims, config.weightG, config.ecChannel);

    const options = [smallLetter, largeLetter, packet, ecGet];
    const eligibleOptions = options.filter(opt => opt.eligible && opt.totalPrice !== null);

    let best = null;
    if (eligibleOptions.length) {
      // Tie-break favours standard street-postable letters/packets before counter EC-Get
      best = eligibleOptions.reduce((acc, cur) => (cur.totalPrice < acc.totalPrice ? cur : acc));
    }

    // Compare cheapest standard mail vs EC-Get for actionable savings insight
    const standardEligible = [smallLetter, largeLetter, packet].filter(o => o.eligible && o.totalPrice !== null);
    const cheapestStandard = standardEligible.length
      ? standardEligible.reduce((acc, cur) => (cur.totalPrice < acc.totalPrice ? cur : acc))
      : null;

    let savingsVsStandard = 0;
    if (best && best.id === 'ecGet' && cheapestStandard) {
      savingsVsStandard = roundMoney(cheapestStandard.totalPrice - best.totalPrice);
    }

    return {
      config,
      scheduleId: schedule.id,
      effectiveDate: schedule.effectiveDate,
      dims,
      options,
      byId: { smallLetter, largeLetter, packet, ecGet },
      best,
      cheapestStandard,
      savingsVsStandard
    };
  }

  const exported = {
    REGISTERED_FEE_HKD,
    RATE_SCHEDULES,
    EC_GET_TIERS,
    MAIL_LIMITS,
    PRESETS,
    DEFAULT_CONFIG,
    normalizeConfig,
    evaluateMailOptions,
    formatMoneyHKD
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.HKPostCalc = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
