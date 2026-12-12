/**
 * Fictional ChantaGo customers. Phone numbers use the made-up +91 90000 xxxxx range;
 * emails use example.com. Planted truths are marked with ★.
 */

export interface Device {
  model: string;
  platform: "android" | "ios";
  osVersion: string;
  appVersion: string;
  lastSeen: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  district: string;
  region: "north-kerala" | "central-kerala" | "south-kerala";
  carrier: string;
  language: "en" | "hinglish" | "manglish" | "ml";
  devices: Device[];
  tags?: string[];
}

const NORTH = "north-kerala" as const;
const CENTRAL = "central-kerala" as const;
const SOUTH = "south-kerala" as const;

export const customers: Customer[] = [
  // ★ Report #2: the ₹1,240 support ticket. Hinglish speaker living in Kochi.
  {
    id: "C1001",
    name: "Arjun Mehta",
    phone: "+919000001001",
    email: "arjun.mehta@example.com",
    district: "Ernakulam",
    region: CENTRAL,
    carrier: "OtherCarrier",
    language: "hinglish",
    devices: [
      { model: "Samsung Galaxy A34", platform: "android", osVersion: "14", appVersion: "4.9.0", lastSeen: "2026-12-11T23:46:40+05:30" },
    ],
  },
  // ★ Report #4: the email with the other app's screenshot.
  {
    id: "C1002",
    name: "Neha Thomas",
    phone: "+919000001002",
    email: "neha.thomas@example.com",
    district: "Ernakulam",
    region: CENTRAL,
    carrier: "OtherCarrier",
    language: "en",
    devices: [
      { model: "iPhone 13", platform: "ios", osVersion: "18.2", appVersion: "4.9.0", lastSeen: "2026-12-11T22:05:00+05:30" },
    ],
  },
  // ★ Report #8: the power user (detailed report, Android 13, v4.8.2).
  {
    id: "C1003",
    name: "Faisal Kareem",
    phone: "+919000001003",
    email: "faisal.kareem@example.com",
    district: "Thrissur",
    region: CENTRAL,
    carrier: "OtherCarrier",
    language: "en",
    tags: ["power-user", "reported-before"],
    devices: [
      { model: "Google Pixel 7", platform: "android", osVersion: "13", appVersion: "4.8.2", lastSeen: "2026-12-12T00:41:00+05:30" },
    ],
  },
  // "Don't accuse" variant: says money was cut, but the order WAS delivered.
  {
    id: "C1016",
    name: "Lakshmi Pillai",
    phone: "+919000001016",
    email: "lakshmi.pillai@example.com",
    district: "Kottayam",
    region: CENTRAL,
    carrier: "OtherCarrier",
    language: "en",
    devices: [
      { model: "OnePlus Nord CE 3", platform: "android", osVersion: "14", appVersion: "4.9.0", lastSeen: "2026-12-11T21:10:00+05:30" },
    ],
  },
  // ★ Silent victims: charged without an order between 23:20 and 23:50. They never complain.
  {
    id: "C1201",
    name: "Sreeja Menon",
    phone: "+919000001201",
    email: "sreeja.menon@example.com",
    district: "Ernakulam",
    region: CENTRAL,
    carrier: "OtherCarrier",
    language: "manglish",
    devices: [
      { model: "Redmi Note 12", platform: "android", osVersion: "13", appVersion: "4.9.0", lastSeen: "2026-12-11T23:21:30+05:30" },
    ],
  },
  {
    id: "C1202",
    name: "Rahul Nair",
    phone: "+919000001202",
    email: "rahul.nair@example.com",
    district: "Alappuzha",
    region: SOUTH,
    carrier: "OtherCarrier",
    language: "en",
    devices: [
      { model: "iPhone 12", platform: "ios", osVersion: "17.6", appVersion: "4.9.0", lastSeen: "2026-12-11T23:33:50+05:30" },
    ],
  },
  {
    id: "C1203",
    name: "Ayesha Siddiqui",
    phone: "+919000001203",
    email: "ayesha.siddiqui@example.com",
    district: "Ernakulam",
    region: CENTRAL,
    carrier: "OtherCarrier",
    language: "hinglish",
    devices: [
      { model: "Vivo Y56", platform: "android", osVersion: "14", appVersion: "4.8.2", lastSeen: "2026-12-11T23:50:40+05:30" },
    ],
  },
  // Filler customers so lookups are not trivial.
  {
    id: "C1005",
    name: "Vivek Iyer",
    phone: "+919000001005",
    email: "vivek.iyer@example.com",
    district: "Ernakulam",
    region: CENTRAL,
    carrier: "OtherCarrier",
    language: "en",
    devices: [
      { model: "Samsung Galaxy S23", platform: "android", osVersion: "14", appVersion: "4.9.0", lastSeen: "2026-12-11T23:28:00+05:30" },
    ],
  },
  {
    id: "C1006",
    name: "Anitha George",
    phone: "+919000001006",
    district: "Kollam",
    region: SOUTH,
    carrier: "OtherCarrier",
    language: "ml",
    devices: [
      { model: "Redmi 12", platform: "android", osVersion: "13", appVersion: "4.8.2", lastSeen: "2026-12-11T23:40:00+05:30" },
    ],
  },
];

/**
 * ★ Report #5: the 14 OTP complaints. All on VayuNet in north Kerala,
 * but on MIXED app versions (6 on 4.8.2, 8 on 4.9.0): "the update" is not the common factor.
 */
const otpUsers: Array<[string, string, string, string, string, Customer["language"]]> = [
  // id, name, district, device, appVersion, language
  ["C1101", "Mohammed Ashraf", "Kasaragod", "Redmi 9A", "4.9.0", "manglish"],
  ["C1102", "Divya Krishnan", "Kannur", "Samsung Galaxy M14", "4.8.2", "en"],
  ["C1103", "Abdul Rasheed", "Kozhikode", "Realme C55", "4.9.0", "en"],
  ["C1104", "Shabna P", "Malappuram", "Redmi Note 11", "4.8.2", "manglish"],
  ["C1105", "Jithin Raj", "Kannur", "Vivo T2", "4.9.0", "en"],
  ["C1106", "Fathima Nasrin", "Kozhikode", "Samsung Galaxy A14", "4.9.0", "en"],
  ["C1107", "Sajeev Kumar", "Kasaragod", "Nokia G21", "4.8.2", "en"],
  ["C1108", "Ramya Mohan", "Malappuram", "Oppo A78", "4.9.0", "en"],
  ["C1109", "Hari Prasad", "Kozhikode", "Redmi 10", "4.8.2", "en"],
  ["C1110", "Nimisha Joseph", "Kannur", "Realme Narzo 60", "4.9.0", "en"],
  ["C1111", "Anwar Sadath", "Malappuram", "Samsung Galaxy M34", "4.8.2", "en"],
  ["C1112", "Keerthana S", "Kasaragod", "iQOO Z7", "4.9.0", "en"],
  ["C1113", "Basheer V", "Kozhikode", "Redmi 12C", "4.8.2", "en"],
  ["C1114", "Aparna Vinod", "Kannur", "Motorola G54", "4.9.0", "en"],
];

for (const [id, name, district, model, appVersion, language] of otpUsers) {
  customers.push({
    id,
    name,
    phone: `+91900000${id.slice(1)}`,
    district,
    region: NORTH,
    carrier: "VayuNet",
    language,
    devices: [{ model, platform: "android", osVersion: "13", appVersion, lastSeen: "2026-12-11T21:20:00+05:30" }],
  });
}

export interface StorePartner {
  id: string;
  name: string;
  area: string;
  ownerName: string;
  phone: string;
  language: "ml" | "en";
}

export const storePartners: StorePartner[] = [
  {
    id: "S-KAY-01",
    name: "Kayalvaram Stores",
    area: "Kadavanthra, Kochi",
    ownerName: "Joseph Varghese",
    phone: "+919000002001",
    language: "ml",
  },
];

/** Internal people (QA, interns). */
export const staff = [
  { id: "U-MEERA", name: "Meera (QA)", slack: "meera.qa", role: "qa" },
  { id: "U-INTERN", name: "Rohan (intern)", github: "chantago-intern-rohan", role: "intern" },
] as const;
