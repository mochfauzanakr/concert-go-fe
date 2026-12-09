import { backendApiURL } from "@/lib/backend-url";
import {
  isUuid,
  parseDecimal,
  type OrderDetailResponse,
  type OrderSummaryResponse,
} from "@/types/order.types";

export type VerifiedSessionUser = {
  id: string;
  name?: string;
  email?: string;
  roleId?: number;
};

export type VerifyCallerResult =
  | { ok: true; user: VerifiedSessionUser; authHeaders: Headers }
  | { ok: false; status: number; error: string };

export type VerifiedBackendOrder = {
  id: string;
  orderCode: string;
  userId?: string;
  buyerEmail?: string;
  status: string;
  totalAmount: number;
  providerTxId?: string | null;
};

export type FindOwnedOrderResult =
  | { ok: true; order: VerifiedBackendOrder }
  | { ok: false; status: number; error: string };

/** Extract valid Authorization Bearer or Cookie headers for backend verification. */
export function getForwardAuthHeaders(req: Request): Headers | null {
  const authorization = (req.headers.get("authorization") || "").trim();
  const cookie = (req.headers.get("cookie") || "").trim();
  const hasBearer = /^Bearer\s+\S+$/i.test(authorization);

  if (!hasBearer && !cookie) {
    return null;
  }

  const headers = new Headers({ Accept: "application/json" });
  if (hasBearer) {
    headers.set("Authorization", authorization);
  }
  if (cookie) {
    headers.set("Cookie", cookie);
  }
  return headers;
}

/** Verify the incoming request's backend session via GET /auth/me. */
export async function verifyMidtransCaller(
  req: Request,
): Promise<VerifyCallerResult> {
  const authHeaders = getForwardAuthHeaders(req);
  if (!authHeaders) {
    return {
      ok: false,
      status: 401,
      error: "Autentikasi diperlukan untuk mengakses pembayaran Midtrans.",
    };
  }

  try {
    const response = await fetch(`${backendApiURL()}/auth/me`, {
      method: "GET",
      headers: authHeaders,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        status: 401,
        error: "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        error: "Gagal memverifikasi sesi pengguna.",
      };
    }

    const parsed = (await response.json().catch(() => null)) as {
      data?: VerifiedSessionUser;
    } | null;

    if (!parsed?.data?.id) {
      return {
        ok: false,
        status: 401,
        error: "Identitas sesi pengguna tidak valid.",
      };
    }

    return {
      ok: true,
      user: {
        id: parsed.data.id,
        name: parsed.data.name,
        email: parsed.data.email,
        roleId: parsed.data.roleId,
      },
      authHeaders,
    };
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Layanan autentikasi backend tidak dapat dihubungi.",
    };
  }
}

function stripAttemptSuffix(value: string): string {
  return value.replace(/-P\d+-[A-Z0-9]+$/i, "");
}

function matchesOrderIdentifier(
  order: { id: string; orderCode: string },
  rawId: string,
  allowAttemptSuffix: boolean,
): boolean {
  const lowerRaw = rawId.toLowerCase();
  const lowerCode = (order.orderCode || "").toLowerCase();
  if (rawId === order.id || (lowerCode && lowerRaw === lowerCode)) {
    return true;
  }
  if (!allowAttemptSuffix) {
    return false;
  }
  const stripped = stripAttemptSuffix(rawId);
  if (
    stripped === order.id ||
    (lowerCode && stripped.toLowerCase() === lowerCode)
  ) {
    return true;
  }
  return (
    rawId.length === 50 &&
    lowerCode.length > 0 &&
    lowerRaw.startsWith(`${lowerCode}-p`)
  );
}

async function fetchOrderDetail(
  uuid: string,
  userId: string,
  authHeaders: Headers,
): Promise<FindOwnedOrderResult> {
  const response = await fetch(
    `${backendApiURL()}/orders/${encodeURIComponent(uuid)}`,
    {
      method: "GET",
      headers: authHeaders,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );

  if (response.status === 401) {
    return {
      ok: false,
      status: 401,
      error: "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.",
    };
  }
  if (response.status === 403) {
    return {
      ok: false,
      status: 403,
      error: "Pesanan ini bukan milik akun Anda.",
    };
  }
  if (response.status === 404) {
    return {
      ok: false,
      status: 404,
      error: "Pesanan tidak ditemukan pada akun Anda.",
    };
  }
  if (!response.ok) {
    return {
      ok: false,
      status: 502,
      error: "Gagal memeriksa detail pesanan di backend.",
    };
  }

  const parsed = (await response.json().catch(() => null)) as {
    data?: OrderDetailResponse;
  } | null;
  const data = parsed?.data;
  if (!data?.id) {
    return {
      ok: false,
      status: 404,
      error: "Pesanan tidak ditemukan pada akun Anda.",
    };
  }

  if (data.userId && data.userId !== userId) {
    return {
      ok: false,
      status: 403,
      error: "Pesanan ini bukan milik akun Anda.",
    };
  }

  return {
    ok: true,
    order: {
      id: data.id,
      orderCode: data.orderCode || data.id,
      userId: data.userId,
      buyerEmail: data.buyerEmail,
      status: (data.status || "").toUpperCase(),
      totalAmount: Math.round(parseDecimal(data.totalAmount)),
      providerTxId: data.payment?.providerTxId ?? null,
    },
  };
}

/** Look up an order on the backend and verify ownership for the authenticated user. */
export async function findOwnedOrder(
  orderIdentifier: string,
  userId: string,
  authHeaders: Headers,
  options?: { allowAttemptSuffix?: boolean },
): Promise<FindOwnedOrderResult> {
  const rawId = orderIdentifier.trim();
  if (!rawId) {
    return { ok: false, status: 400, error: "orderId wajib diisi." };
  }

  const allowAttemptSuffix = Boolean(options?.allowAttemptSuffix);
  const lookupId = allowAttemptSuffix ? stripAttemptSuffix(rawId) : rawId;

  try {
    if (isUuid(lookupId)) {
      return await fetchOrderDetail(lookupId, userId, authHeaders);
    }

    const listRes = await fetch(`${backendApiURL()}/orders?limit=100`, {
      method: "GET",
      headers: authHeaders,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (listRes.status === 401) {
      return {
        ok: false,
        status: 401,
        error: "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.",
      };
    }
    if (listRes.status === 403) {
      return {
        ok: false,
        status: 403,
        error: "Anda tidak memiliki izin mengakses daftar pesanan.",
      };
    }
    if (!listRes.ok) {
      return {
        ok: false,
        status: 502,
        error: "Gagal memeriksa pesanan pada backend.",
      };
    }

    const listParsed = (await listRes.json().catch(() => null)) as {
      data?: OrderSummaryResponse[];
    } | null;
    const orders = Array.isArray(listParsed?.data) ? listParsed.data : [];
    const matched = orders.find((o) =>
      matchesOrderIdentifier(o, rawId, allowAttemptSuffix),
    );

    if (!matched) {
      return {
        ok: false,
        status: 404,
        error: "Pesanan tidak ditemukan pada akun Anda.",
      };
    }

    return await fetchOrderDetail(matched.id, userId, authHeaders);
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Layanan pesanan backend tidak dapat dihubungi.",
    };
  }
}
