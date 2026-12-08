export type PaymentMethodOption = {
  id: string;
  label: string;
  desc: string;
};

export const MIDTRANS_PAYMENT_METHOD_OPTIONS: PaymentMethodOption[] = [
  {
    id: "QRIS",
    label: "QRIS Instan",
    desc: "Scan semua e-wallet & m-banking",
  },
  {
    id: "Virtual Account",
    label: "Virtual Account",
    desc: "BCA, Mandiri, BNI, BRI, Permata, CIMB, BSI",
  },
  {
    id: "E-Wallet",
    label: "E-Wallet",
    desc: "GoPay, ShopeePay, DANA, OVO",
  },
  {
    id: "Kartu Kredit / Debit",
    label: "Kartu Kredit / Debit",
    desc: "Visa, Mastercard, JCB, Amex",
  },
  {
    id: "Gerai Retail",
    label: "Gerai Retail",
    desc: "Alfamart, Indomaret",
  },
  {
    id: "PayLater",
    label: "PayLater / Cicilan",
    desc: "Akulaku, Kredivo",
  },
];

export function normalizePaymentMethod(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "QRIS";
  if (trimmed === "BCA Virtual Account") return "Virtual Account";
  if (trimmed === "Kartu Kredit") return "Kartu Kredit / Debit";
  return MIDTRANS_PAYMENT_METHOD_OPTIONS.some((m) => m.id === trimmed)
    ? trimmed
    : "QRIS";
}

export function mapMidtransEnabledPayments(
  paymentMethod?: string,
): string[] | undefined {
  const m = (paymentMethod || "").trim().toLowerCase();
  if (!m || m.includes("semua") || m === "all" || m === "midtrans") {
    return undefined;
  }
  if (m.includes("qris")) return ["other_qris"];
  if (m.includes("bca")) return ["bca_va"];
  if (m.includes("bni")) return ["bni_va"];
  if (m.includes("bri")) return ["bri_va"];
  if (m.includes("mandiri")) return ["echannel"];
  if (m.includes("permata")) return ["permata_va"];
  if (m.includes("cimb")) return ["cimb_va"];
  if (m.includes("bsi")) return ["bsi_va"];
  if (m.includes("virtual account") || m.includes("va") || m.includes("transfer")) {
    return [
      "bca_va",
      "bni_va",
      "bri_va",
      "echannel",
      "permata_va",
      "cimb_va",
      "bsi_va",
      "other_va",
    ];
  }
  if (m.includes("gopay")) return ["gopay"];
  if (m.includes("shopee")) return ["shopeepay"];
  if (m.includes("dana")) return ["dana"];
  if (m.includes("ovo")) return ["ovo"];
  if (m.includes("e-wallet") || m.includes("ewallet") || m.includes("wallet")) {
    return ["gopay", "shopeepay", "dana", "ovo"];
  }
  if (
    m.includes("kartu") ||
    m.includes("credit") ||
    m.includes("card") ||
    m.includes("debit")
  ) {
    return ["credit_card"];
  }
  if (m.includes("alfamart")) return ["alfamart"];
  if (m.includes("indomaret")) return ["indomaret"];
  if (m.includes("retail") || m.includes("gerai")) {
    return ["alfamart", "indomaret"];
  }
  if (
    m.includes("paylater") ||
    m.includes("cicilan") ||
    m.includes("akulaku") ||
    m.includes("kredivo")
  ) {
    return ["akulaku", "kredivo"];
  }
  return undefined;
}
