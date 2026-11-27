export type PaperSize = "A4" | "A3";
export type ColorMode = "bw" | "color";
export type Sides = "single" | "double";

export interface PrintOptions {
  paperSize: PaperSize;
  colorMode: ColorMode;
  sides: Sides;
  copies: number;
}

/** Documented order statuses (docs/architecture.md §2.5). */
export type OrderStatus =
  | "submitted"
  | "awaiting_payment"
  | "paid"
  | "queued"
  | "printing"
  | "ready"
  | "collected"
  | "cancelled"
  | "refunded"
  | "failed";

export type PaymentStatus = "pending" | "paid";

export type SampleKind = "text" | "note" | "slides";

/** Serializable file metadata. Prototype only: real page counts come from server inspection. */
export interface FileMeta {
  id: string;
  name: string;
  kind: "pdf" | "image";
  pages: number;
  sizeBytes: number;
  sample?: SampleKind;
}

export interface OrderRecord {
  ref: string; // e.g. QP-1025
  number: number;
  customerName?: string;
  customerPhone: string;
  files: FileMeta[];
  pages: number; // selected pages per copy
  options: PrintOptions;
  printChargesPaise: number;
  serviceFeePaise: number;
  totalPaise: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string; // ISO
}
