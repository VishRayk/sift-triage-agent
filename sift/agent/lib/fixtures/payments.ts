/**
 * Fictional payment ledger and orders. ★ = planted truth.
 *
 * The story: between 23:14 and 23:56 the order service's payment webhook failed (HTTP 502),
 * so four UPI payments were captured but no order was created ("orphans").
 * Only one of the four customers complains (the ₹1,240 ticket). Total stuck: ₹4,960.
 */

export interface Payment {
  id: string;
  customerId: string;
  amount: number;
  method: "UPI" | "card" | "COD";
  /** UPI reference (RRN). Always masked before it reaches the model. */
  rrn?: string;
  status: "captured" | "failed" | "refunded";
  createdAt: string;
  orderId: string | null;
}

export interface Order {
  id: string;
  customerId: string;
  total: number;
  status: "placed" | "out_for_delivery" | "delivered" | "cancelled";
  createdAt: string;
  deliveredAt?: string;
  paymentId: string;
  items: Array<{ sku: string; name: string; qty: number }>;
}

export const payments: Payment[] = [
  // Normal evening traffic (orders created fine).
  { id: "PAY-7701", customerId: "C1016", amount: 1890, method: "UPI", rrn: "634512980011", status: "captured", createdAt: "2026-12-11T20:10:05+05:30", orderId: "ORD-55090" },
  { id: "PAY-7735", customerId: "C1005", amount: 640, method: "card", status: "captured", createdAt: "2026-12-11T22:41:00+05:30", orderId: "ORD-55101" },
  { id: "PAY-7752", customerId: "C1006", amount: 455, method: "UPI", rrn: "634512981152", status: "captured", createdAt: "2026-12-11T23:02:10+05:30", orderId: "ORD-55107" },
  // ★ Orphans during the webhook outage.
  { id: "PAY-7769", customerId: "C1201", amount: 980, method: "UPI", rrn: "634512983369", status: "captured", createdAt: "2026-12-11T23:21:18+05:30", orderId: null },
  { id: "PAY-7771", customerId: "C1005", amount: 310, method: "UPI", rrn: "634512983471", status: "failed", createdAt: "2026-12-11T23:27:40+05:30", orderId: null },
  { id: "PAY-7774", customerId: "C1202", amount: 1560, method: "UPI", rrn: "634512983774", status: "captured", createdAt: "2026-12-11T23:33:41+05:30", orderId: null },
  { id: "PAY-7781", customerId: "C1001", amount: 1240, method: "UPI", rrn: "634512987740", status: "captured", createdAt: "2026-12-11T23:47:12+05:30", orderId: null },
  { id: "PAY-7786", customerId: "C1203", amount: 1180, method: "UPI", rrn: "634512988617", status: "captured", createdAt: "2026-12-11T23:50:29+05:30", orderId: null },
  // After the outage: back to normal.
  { id: "PAY-7795", customerId: "C1006", amount: 220, method: "UPI", rrn: "634512989903", status: "captured", createdAt: "2026-12-12T00:05:51+05:30", orderId: "ORD-55115" },
];

export const orders: Order[] = [
  {
    id: "ORD-55090",
    customerId: "C1016",
    total: 1890,
    status: "delivered",
    createdAt: "2026-12-11T20:10:07+05:30",
    deliveredAt: "2026-12-11T21:05:00+05:30",
    paymentId: "PAY-7701",
    items: [
      { sku: "RICE-MATTA-5", name: "Kerala Matta rice 5 kg", qty: 2 },
      { sku: "OIL-COCO-1", name: "Coconut oil 1 L", qty: 1 },
    ],
  },
  {
    id: "ORD-55101",
    customerId: "C1005",
    total: 640,
    status: "delivered",
    createdAt: "2026-12-11T22:41:02+05:30",
    deliveredAt: "2026-12-11T23:20:00+05:30",
    paymentId: "PAY-7735",
    items: [{ sku: "MILK-500", name: "Toned milk 500 ml", qty: 4 }],
  },
  {
    id: "ORD-55107",
    customerId: "C1006",
    total: 455,
    status: "delivered",
    createdAt: "2026-12-11T23:02:12+05:30",
    deliveredAt: "2026-12-11T23:41:00+05:30",
    paymentId: "PAY-7752",
    items: [{ sku: "BREAD-WHT", name: "Sandwich bread 400 g", qty: 2 }],
  },
  {
    id: "ORD-55115",
    customerId: "C1006",
    total: 220,
    status: "out_for_delivery",
    createdAt: "2026-12-12T00:05:53+05:30",
    paymentId: "PAY-7795",
    items: [{ sku: "EGG-12", name: "Eggs (12)", qty: 1 }],
  },
];

/** ★ Order-service health log: the root-cause evidence engineers will want. */
export const orderServiceEvents = [
  { at: "2026-12-11T23:14:02+05:30", event: "payment-webhook", status: 502, note: "order-service returned 502 Bad Gateway" },
  { at: "2026-12-11T23:30:00+05:30", event: "payment-webhook", status: 502, note: "retries exhausted for 3 deliveries" },
  { at: "2026-12-11T23:56:40+05:30", event: "payment-webhook", status: 200, note: "recovered after order-service pod restart" },
];
