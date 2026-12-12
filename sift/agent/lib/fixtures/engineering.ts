/** Fictional releases, deploys, crash reports and issue tracker. ★ = planted truth. */

export interface Release {
  version: string;
  channel: "prod" | "staging";
  releasedAt: string;
  notes: string;
}

export const releases: Release[] = [
  { version: "4.8.0", channel: "prod", releasedAt: "2026-11-05T10:00:00+05:30", notes: "New checkout, coupons" },
  // ★ #312 was fixed here, three weeks before the overnight reports.
  { version: "4.8.1", channel: "prod", releasedAt: "2026-11-20T10:00:00+05:30", notes: "Fix: cart quantity resets after resume (#312)" },
  { version: "4.8.2", channel: "prod", releasedAt: "2026-11-28T10:00:00+05:30", notes: "Cart state refactor (moved cart cache to new storage layer)" },
  // ★ "the update" the OTP complainers mention, two days before the reports.
  { version: "4.9.0", channel: "prod", releasedAt: "2026-12-09T10:00:00+05:30", notes: "New home feed, image preloading on splash" },
];

/** ★ Report #3: two builds deployed to staging yesterday. */
export const stagingDeploys = [
  { build: "4.9.1-rc.3", env: "staging", deployedAt: "2026-12-11T11:20:00+05:30", by: "release-bot", changes: "Coupon UI polish" },
  { build: "4.9.1-rc.4", env: "staging", deployedAt: "2026-12-11T17:05:00+05:30", by: "release-bot", changes: "Checkout: apply coupon before address step" },
];

export interface CrashGroup {
  id: string;
  title: string;
  topFrame: string;
  env: "prod" | "staging";
  platform: "android" | "ios";
  builds: string[];
  osVersions: string[];
  devices: string[];
  screen: string;
  firstSeen: string;
  lastSeen: string;
  events: number;
  usersAffected: number;
  status: "open" | "resolved";
  linkedIssue?: string;
}

export const crashGroups: CrashGroup[] = [
  // ★ Report #3: the staging checkout crash exists ONLY on rc.4.
  {
    id: "CRASH-CHK-0412",
    title: "NullPointerException in CheckoutViewModel.applyCoupon",
    topFrame: "CheckoutViewModel.applyCoupon(CheckoutViewModel.kt:218)",
    env: "staging",
    platform: "android",
    builds: ["4.9.1-rc.4"],
    osVersions: ["12", "13", "14"],
    devices: ["Pixel 6 (QA)", "Galaxy A34 (QA)", "Redmi Note 12 (QA)"],
    screen: "checkout",
    firstSeen: "2026-12-11T17:12:30+05:30",
    lastSeen: "2026-12-11T18:01:10+05:30",
    events: 23,
    usersAffected: 4,
    status: "open",
  },
  // ★ Report #1: prod startup crash on 4.9.0, Android 12, low-RAM devices (the 1-star reviewer's phone).
  {
    id: "CRASH-START-0398",
    title: "OutOfMemoryError in SplashActivity.preloadHomeImages",
    topFrame: "SplashActivity.preloadHomeImages(SplashActivity.kt:77)",
    env: "prod",
    platform: "android",
    builds: ["4.9.0"],
    osVersions: ["11", "12"],
    devices: ["Redmi 9A", "Galaxy M02", "Redmi 9i", "Nokia C20"],
    screen: "splash",
    firstSeen: "2026-12-09T13:40:00+05:30",
    lastSeen: "2026-12-12T07:55:00+05:30",
    events: 1460,
    usersAffected: 382,
    status: "open",
  },
  // Old, resolved: the previous staging checkout crash ("again").
  {
    id: "CRASH-CHK-0287",
    title: "IllegalStateException in CheckoutFragment.onCouponApplied",
    topFrame: "CheckoutFragment.onCouponApplied(CheckoutFragment.kt:142)",
    env: "staging",
    platform: "android",
    builds: ["4.8.0-rc.2"],
    osVersions: ["13"],
    devices: ["Pixel 6 (QA)"],
    screen: "checkout",
    firstSeen: "2026-10-28T15:00:00+05:30",
    lastSeen: "2026-10-29T12:00:00+05:30",
    events: 11,
    usersAffected: 2,
    status: "resolved",
    linkedIssue: "#298",
  },
];

export interface Issue {
  id: string;
  title: string;
  status: "open" | "closed";
  resolution?: "fixed" | "wont_fix" | "duplicate";
  labels: string[];
  platform?: "android" | "ios" | "all";
  fixedIn?: string;
  closedAt?: string;
  createdAt: string;
  body: string;
  steps?: string[];
  linkedReports?: string[];
}

export const issues: Issue[] = [
  {
    id: "#298",
    title: "Checkout crashes on staging when a coupon is applied",
    status: "closed",
    resolution: "fixed",
    labels: ["checkout", "crash", "staging", "android"],
    platform: "android",
    fixedIn: "4.8.0-rc.3",
    closedAt: "2026-10-30T11:00:00+05:30",
    createdAt: "2026-10-28T16:00:00+05:30",
    body: "IllegalStateException in CheckoutFragment.onCouponApplied on staging build 4.8.0-rc.2.",
  },
  {
    id: "#305",
    title: "Wrong price shown for combo packs",
    status: "closed",
    resolution: "fixed",
    labels: ["pricing", "catalog"],
    platform: "all",
    fixedIn: "4.7.5",
    closedAt: "2026-09-18T11:00:00+05:30",
    createdAt: "2026-09-12T09:00:00+05:30",
    body: "Combo packs showed the sum of item prices instead of the combo price.",
  },
  // ★ Report #8: the closed issue the power user's report matches.
  {
    id: "#312",
    title: "Cart quantity resets to 1 after app resume (Android 13)",
    status: "closed",
    resolution: "fixed",
    labels: ["cart", "android", "state"],
    platform: "android",
    fixedIn: "4.8.1",
    closedAt: "2026-11-20T12:00:00+05:30",
    createdAt: "2026-11-14T10:30:00+05:30",
    body: "When the app is backgrounded and resumed, cart quantities reset to 1. Seen on Android 13.",
    steps: [
      "Add any item to the cart and set quantity to 3",
      "Switch to another app for about 30 seconds",
      "Return to ChantaGo and open the cart",
      "Quantity shows 1 instead of 3",
    ],
    linkedReports: ["support:T-88120", "support:T-88177"],
  },
  {
    id: "#330",
    title: "Coupon field accepts expired codes",
    status: "open",
    labels: ["checkout", "coupons"],
    platform: "all",
    createdAt: "2026-11-25T14:00:00+05:30",
    body: "Expired coupon codes are accepted in the field and only rejected at payment.",
  },
  // ★ Report #6: the open cart issue the intern may mean.
  {
    id: "#341",
    title: "Cart sync: items removed on web still show in the app",
    status: "open",
    labels: ["cart", "sync"],
    platform: "all",
    createdAt: "2026-12-02T09:15:00+05:30",
    body: "Items removed from the cart on the web stay in the app cart until the app is restarted.",
  },
  {
    id: "#344",
    title: "Home feed images load slowly on 3G",
    status: "open",
    labels: ["performance", "home"],
    platform: "android",
    createdAt: "2026-12-10T08:00:00+05:30",
    body: "Home feed images take 6–8 s on 3G after 4.9.0.",
  },
];
