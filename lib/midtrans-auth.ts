import { backendApiURL } from "@/lib/backend-url";

export type VerifiedSessionUser = {
  id: string;
  name?: string;
  email?: string;
  roleId?: number;
};

export type VerifyCallerResult =
  | { ok: true; user: VerifiedSessionUser; authHeaders: Headers }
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
