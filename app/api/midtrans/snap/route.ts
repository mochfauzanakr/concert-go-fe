import { NextResponse } from "next/server";
import { mapMidtransEnabledPayments } from "@/lib/midtrans-channels";
import { findOwnedOrder, verifyMidtransCaller } from "@/lib/midtrans-auth";

type SnapRequestBody = {
  orderId: string;
  customerName?: string;
  customerEmail?: string;
  paymentMethod?: string;
  attempt?: number;
};

function resolveSiteOrigin(req: Request): string {
  const configured = (
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    ""
  ).trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Ignore invalid configured site URL and fall back to request URL origin
    }
  }
  return new URL(req.url).origin;
}

export async function POST(req: Request) {
  const session = await verifyMidtransCaller(req);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const serverKey = (process.env.MIDTRANS_SERVER_KEY || "").trim();
  if (!serverKey) {
    return NextResponse.json(
      {
        error:
          "MIDTRANS_SERVER_KEY belum dikonfigurasi di .env.local frontend.",
      },
      { status: 500 },
    );
  }

  let body: SnapRequestBody;
  try {
    body = (await req.json()) as SnapRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Payload request tidak valid." },
      { status: 400 },
    );
  }

  const orderId = (body.orderId || "").trim();
  if (!orderId) {
    return NextResponse.json(
      { error: "orderId wajib diisi." },
      { status: 400 },
    );
  }

  const orderLookup = await findOwnedOrder(
    orderId,
    session.user.id,
    session.authHeaders,
  );
  if (!orderLookup.ok) {
    return NextResponse.json(
      { error: orderLookup.error },
      { status: orderLookup.status },
    );
  }

  if (orderLookup.order.status && orderLookup.order.status !== "PENDING") {
    return NextResponse.json(
      { error: "Pesanan tidak dalam status menunggu pembayaran." },
      { status: 400 },
    );
  }

  const grossAmount = Math.round(orderLookup.order.totalAmount);
  if (grossAmount <= 0) {
    return NextResponse.json(
      { error: "Total pembayaran pesanan tidak valid." },
      { status: 400 },
    );
  }

  const canonicalOrderId = orderLookup.order.id;
  const orderReference = orderLookup.order.orderCode || canonicalOrderId;

  const attempt =
    Number.isFinite(body.attempt) && (body.attempt as number) > 1
      ? Math.floor(body.attempt as number)
      : 1;
  const suffix = attempt > 1 ? `-P${attempt}-${Date.now().toString(36).slice(-4).toUpperCase()}` : "";
  const midtransOrderId = `${orderReference}${suffix}`.slice(0, 50);

  const isProd =
    (process.env.MIDTRANS_IS_PRODUCTION || "").trim().toLowerCase() === "true";
  const snapUrl = isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const origin = resolveSiteOrigin(req);
  const enabledPayments = mapMidtransEnabledPayments(body.paymentMethod);

  const payload: Record<string, unknown> = {
    transaction_details: {
      order_id: midtransOrderId,
      gross_amount: grossAmount,
    },
    customer_details: {
      first_name: (
        session.user.name ||
        body.customerName ||
        "Pembeli Concert-Go"
      ).slice(0, 50),
      email: (
        orderLookup.order.buyerEmail ||
        session.user.email ||
        body.customerEmail ||
        "buyer@concertgo.id"
      ).trim(),
    },
    callbacks: {
      finish: `${origin}/user/orders/${encodeURIComponent(canonicalOrderId)}`,
    },
  };

  if (enabledPayments && enabledPayments.length > 0) {
    payload.enabled_payments = enabledPayments;
  }

  const auth = Buffer.from(`${serverKey}:`).toString("base64");

  try {
    const upstream = await fetch(snapUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify(payload),
    });

    const text = await upstream.text();
    let parsed: { token?: string; redirect_url?: string; error_messages?: string[] } = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      // keep raw text fallback
    }

    if (!upstream.ok || (!parsed.token && !parsed.redirect_url)) {
      return NextResponse.json(
        {
          error:
            parsed.error_messages?.join(", ") ||
            `Midtrans menolak permintaan (${upstream.status}).`,
        },
        { status: upstream.status >= 400 ? upstream.status : 502 },
      );
    }

    return NextResponse.json({
      midtransOrderId,
      token: parsed.token || "",
      redirectUrl: parsed.redirect_url || "",
      paymentMethod: body.paymentMethod || "QRIS",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Gagal menghubungi Midtrans: ${error.message}`
            : "Gagal menghubungi Midtrans.",
      },
      { status: 502 },
    );
  }
}
