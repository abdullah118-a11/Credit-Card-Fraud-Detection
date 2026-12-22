import type { TransactionFeatures } from '../api/types'

/**
 * The two sample transactions from API_DOCUMENTATION.md section 8, copied exactly.
 * Observed scores (per the API document): fraud ≈ 0.94; genuine ≈ 0.62, which is flagged
 * at the 0.5 threshold. Never special-case these values.
 */

/** Dataset row 1, Class = 0. */
export const GENUINE_SAMPLE: TransactionFeatures = {
  Time: 0,
  V1: -1.3598,
  V2: -0.0728,
  V3: 2.5363,
  V4: 1.3782,
  V5: -0.3383,
  V6: 0.4624,
  V7: 0.2396,
  V8: 0.0987,
  V9: 0.3638,
  V10: 0.0908,
  V11: -0.5516,
  V12: -0.6178,
  V13: -0.9914,
  V14: -0.3112,
  V15: 1.4682,
  V16: -0.4704,
  V17: 0.208,
  V18: 0.0258,
  V19: 0.404,
  V20: 0.2514,
  V21: -0.0183,
  V22: 0.2778,
  V23: -0.1105,
  V24: 0.0669,
  V25: 0.1285,
  V26: -0.1891,
  V27: 0.1336,
  V28: -0.0211,
  Amount: 149.62,
}

/** Class = 1. */
export const FRAUD_SAMPLE: TransactionFeatures = {
  Time: 406,
  V1: -2.3122,
  V2: 1.952,
  V3: -1.6099,
  V4: 3.9979,
  V5: -0.5222,
  V6: -1.4265,
  V7: -2.5374,
  V8: 1.3917,
  V9: -2.7701,
  V10: -2.7723,
  V11: 3.202,
  V12: -2.8999,
  V13: -0.5952,
  V14: -4.2893,
  V15: 0.3897,
  V16: -1.1407,
  V17: -2.8301,
  V18: -0.0168,
  V19: 0.417,
  V20: 0.1269,
  V21: 0.5172,
  V22: -0.035,
  V23: -0.4652,
  V24: 0.3202,
  V25: 0.0445,
  V26: 0.1778,
  V27: 0.2611,
  V28: -0.1433,
  Amount: 0.0,
}
