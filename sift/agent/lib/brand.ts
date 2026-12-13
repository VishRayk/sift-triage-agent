/**
 * Every name here is fictional (see INITIAL_PLAN.md → "Names, and why we chose them").
 * Rename the app, store or network here and the whole agent follows.
 */
export const APP = {
  name: "ChantaGo",
  tagline: "the market, delivered",
  city: "Kochi",
  /** Cues the model uses to tell a ChantaGo screenshot from another app's. */
  screenCues: {
    wordmark: "ChantaGo (lowercase 'go' in a leaf-green pill)",
    primaryColour: "leaf green #1B7F4C on white",
    accentColour: "turmeric yellow #F2B705 for prices and badges",
    bottomNav: ["Home", "Categories", "Cart", "Orders", "Account"],
    cartScreen:
      "Title 'Your Basket', each row shows item, pack size, a green +/- stepper and the price in ₹; footer button 'Proceed to pay'",
    currency: "₹ (INR)",
  },
  /** Product facts Sift may state to customers. */
  features: {
    otpFallback: "On the login screen, tap 'Get OTP on WhatsApp' to receive the code over WhatsApp instead of SMS.",
  },
} as const;

export const STORE_PARTNER_NAME = "Kayalvaram Stores";
export const CARRIER_IN_INCIDENT = "VayuNet";
export const OTHER_APP_IN_SCREENSHOT = "BasketBee";
/** Other companies' apps Sift must never name to customers (no free advertising, no blame). */
export const OTHER_APPS = [OTHER_APP_IN_SCREENSHOT];

export const QA_LEAD = {
  name: "Divya Nair",
  principalId: "qa:divya",
  role: "qa-lead",
} as const;

/** The story's "overnight": 2026-12-11 evening → 2026-12-12 morning, IST. */
export const DEMO_TIMEZONE = "Asia/Kolkata";
