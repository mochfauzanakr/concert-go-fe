import { NextResponse } from "next/server";
import { findOwnedOrder, verifyMidtransCaller } from "@/lib/midtrans-auth";

export async function GET(req: Request) {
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

  const { searchParams } = new URL(req.url);
  const midtransOrderId = (searchParams.get("orderId") || "").trim();
  if (!midtransOrderId) {
    return NextResponse.json(
      { error: "Parameter orderId wajib diisi." },
      { status: 400 },
    );
  }

  const orderLookup = await findOwnedOrder(
    midtransOrderId,
    session.user.id,
    session.authHeaders,
    { allowAttemptSuffix: true },
  );
  if (!orderLookup.ok) {
    return NextResponse.json(
      { error: orderLookup.error },
      { status: orderLookup.status },
    );
  }

  const isProd =
    (process.env.MIDTRANS_IS_PRODUCTION || "").trim().toLowerCase() === "true";
  const statusUrl = isProd
    ? `https://api.midtrans.com/v2/${encodeURIComponent(midtransOrderId)}/status`
    : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(midtransOrderId)}/status`;

  const auth = Buffer.from(`${serverKey}:`).toString("base64");

  try {
    const upstream = await fetch(statusUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${auth}`,
      },
      cache: "no-store",
    });

    const parsed = (await upstream.json().catch(() => ({}))) as {
      status_code?: string;
      status_message?: string;
      transaction_status?: string;
      fraud_status?: string;
      payment_type?: string;
      gross_amount?: string;
    };

    // Midtrans returns status_code "404" when user hasn't chosen a channel yet on Snap page
    if (parsed.status_code === "404" || upstream.status === 404) {
      return NextResponse.json({
        transactionStatus: "pending",
        statusCode: "404",
        message: "Menunggu pembayaran diselesaikan di Midtrans.",
      });
    }

    return NextResponse.json({
      transactionStatus: (parsed.transaction_status || "pending").toLowerCase(),
      fraudStatus: (parsed.fraud_status || "").toLowerCase(),
      paymentType: parsed.payment_type || "",
      statusCode: parsed.status_code || String(upstream.status),
      grossAmount: parsed.gross_amount || "",
      message: parsed.status_message || "",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Gagal mengecek status Midtrans: ${error.message}`
            : "Gagal mengecek status Midtrans.",
      },
      { status: 502 },
    );
  }
}
