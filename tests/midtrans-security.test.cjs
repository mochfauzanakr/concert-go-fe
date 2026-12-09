const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const USER_A_ID = "11111111-1111-4111-8111-111111111111";
const USER_B_ID = "22222222-2222-4222-8222-222222222222";
const ORDER_A_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ORDER_B_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function loadMidtransRoutes(envOverrides = {}) {
  const cache = new Map();
  const backendCalls = [];
  const midtransCalls = [];

  const orders = [
    {
      id: ORDER_A_ID,
      userId: USER_A_ID,
      orderCode: "CG-ORD-1001",
      buyerEmail: "alice@concertgo.id",
      status: "PENDING",
      totalAmount: "450000",
    },
    {
      id: ORDER_B_ID,
      userId: USER_B_ID,
      orderCode: "CG-ORD-2002",
      buyerEmail: "bob@concertgo.id",
      status: "PENDING",
      totalAmount: "900000",
    },
  ];

  async function mockFetch(input, init = {}) {
    const url = typeof input === "string" ? input : input.url;
    const headers = new Headers(init.headers || {});
    const auth = headers.get("authorization") || "";

    if (url.startsWith("http://backend.local/api/")) {
      backendCalls.push({ url, auth, method: init.method || "GET" });

      if (url === "http://backend.local/api/auth/me") {
        if (auth === "Bearer token-user-a") {
          return new Response(
            JSON.stringify({
              status: "T",
              data: {
                id: USER_A_ID,
                name: "Alice",
                email: "alice@concertgo.id",
                roleId: 4,
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (url === "http://backend.local/api/orders?limit=100") {
        const callerId = auth === "Bearer token-user-a" ? USER_A_ID : "";
        return new Response(
          JSON.stringify({
            status: "T",
            data: orders.filter((o) => o.userId === callerId),
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url.startsWith("http://backend.local/api/orders/")) {
        const requestedId = decodeURIComponent(
          url.replace("http://backend.local/api/orders/", ""),
        );
        const found = orders.find((o) => o.id === requestedId);
        if (!found) {
          return new Response(JSON.stringify({ message: "Not found" }), {
            status: 404,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ status: "T", data: found }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    if (url.startsWith("https://app.sandbox.midtrans.com/") || url.startsWith("https://api.sandbox.midtrans.com/")) {
      const body = init.body ? JSON.parse(init.body) : null;
      midtransCalls.push({ url, method: init.method || "GET", body });

      if (url.includes("/snap/v1/transactions")) {
        return new Response(
          JSON.stringify({
            token: "snap-token-123",
            redirect_url: "https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-123",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url.endsWith("/status")) {
        return new Response(
          JSON.stringify({
            status_code: "200",
            status_message: "Success, transaction is found",
            transaction_status: "settlement",
            fraud_status: "accept",
            payment_type: "qris",
            gross_amount: "450000.00",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
    }

    throw new Error(`Unexpected fetch URL in test: ${url}`);
  }

  const nextServerStub = {
    NextResponse: {
      json(body, init) {
        return new Response(JSON.stringify(body), {
          status: init?.status || 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  };

  const context = vm.createContext({
    fetch: mockFetch,
    Headers,
    Request,
    Response,
    URL,
    URLSearchParams,
    AbortSignal,
    Buffer,
    console,
    process: {
      env: {
        BACKEND_URL: "http://backend.local",
        MIDTRANS_SERVER_KEY: "Mid-server-test-key",
        MIDTRANS_IS_PRODUCTION: "false",
        ...envOverrides,
      },
    },
  });

  function resolveModulePath(baseDir, spec) {
    const raw = spec.startsWith("@/")
      ? path.resolve(__dirname, "..", spec.slice(2))
      : path.resolve(baseDir, spec);
    if (fs.existsSync(raw) && fs.statSync(raw).isFile()) return raw;
    if (fs.existsSync(`${raw}.ts`)) return `${raw}.ts`;
    if (fs.existsSync(path.join(raw, "index.ts"))) return path.join(raw, "index.ts");
    throw new Error(`Cannot resolve module ${spec} from ${baseDir}`);
  }

  function load(filename) {
    const absPath = path.resolve(__dirname, "..", filename);
    if (cache.has(absPath)) return cache.get(absPath).exports;
    const compiled = ts.transpileModule(fs.readFileSync(absPath, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText;
    const loadedModule = { exports: {} };
    cache.set(absPath, loadedModule);
    const execute = vm.runInContext(
      `(function(require,module,exports){${compiled}\n})`,
      context,
    );
    execute(
      (spec) => {
        if (spec === "next/server") return nextServerStub;
        return load(resolveModulePath(path.dirname(absPath), spec));
      },
      loadedModule,
      loadedModule.exports,
    );
    return loadedModule.exports;
  }

  return {
    snapRoute: load("app/api/midtrans/snap/route.ts"),
    statusRoute: load("app/api/midtrans/status/route.ts"),
    backendCalls,
    midtransCalls,
  };
}

test("POST /api/midtrans/snap returns 401 when missing or invalid auth and never calls Midtrans", async () => {
  const { snapRoute, midtransCalls } = loadMidtransRoutes();

  const missingAuthRes = await snapRoute.POST(
    new Request("https://concertgo.test/api/midtrans/snap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: ORDER_A_ID, amount: 1 }),
    }),
  );
  assert.equal(missingAuthRes.status, 401);

  const invalidAuthRes = await snapRoute.POST(
    new Request("https://concertgo.test/api/midtrans/snap", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer forged-token",
      },
      body: JSON.stringify({ orderId: ORDER_A_ID, amount: 1 }),
    }),
  );
  assert.equal(invalidAuthRes.status, 401);
  assert.equal(midtransCalls.length, 0);
});

test("POST /api/midtrans/snap ignores tampered body.amount, uses server totalAmount, and rejects foreign orders", async () => {
  const { snapRoute, midtransCalls } = loadMidtransRoutes();

  const okRes = await snapRoute.POST(
    new Request("https://concertgo.test/api/midtrans/snap", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-user-a",
      },
      body: JSON.stringify({
        orderId: ORDER_A_ID,
        amount: 1,
        paymentMethod: "QRIS",
      }),
    }),
  );
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.equal(okBody.token, "snap-token-123");
  assert.equal(midtransCalls.length, 1);
  assert.equal(midtransCalls[0].body.transaction_details.gross_amount, 450000);
  assert.equal(midtransCalls[0].body.transaction_details.order_id, "CG-ORD-1001");

  const foreignRes = await snapRoute.POST(
    new Request("https://concertgo.test/api/midtrans/snap", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-user-a",
      },
      body: JSON.stringify({ orderId: ORDER_B_ID, amount: 1 }),
    }),
  );
  assert.equal(foreignRes.status, 403);
  assert.equal(midtransCalls.length, 1);
});

test("POST /api/midtrans/snap ignores spoofed Origin header and uses SITE_URL or request origin", async () => {
  const withSiteUrl = loadMidtransRoutes({ SITE_URL: "https://app.concertgo.id/path" });
  const res1 = await withSiteUrl.snapRoute.POST(
    new Request("https://internal.local:3100/api/midtrans/snap", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-user-a",
        Origin: "https://evil.example",
      },
      body: JSON.stringify({ orderId: ORDER_A_ID }),
    }),
  );
  assert.equal(res1.status, 200);
  assert.equal(
    withSiteUrl.midtransCalls[0].body.callbacks.finish,
    `https://app.concertgo.id/user/orders/${ORDER_A_ID}`,
  );

  const withoutSiteUrl = loadMidtransRoutes();
  const res2 = await withoutSiteUrl.snapRoute.POST(
    new Request("https://concertgo.example/api/midtrans/snap", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-user-a",
        Origin: "https://evil.example",
      },
      body: JSON.stringify({ orderId: ORDER_A_ID }),
    }),
  );
  assert.equal(res2.status, 200);
  assert.equal(
    withoutSiteUrl.midtransCalls[0].body.callbacks.finish,
    `https://concertgo.example/user/orders/${ORDER_A_ID}`,
  );
});

test("GET /api/midtrans/status returns 401 when unauthenticated and never calls Midtrans", async () => {
  const { statusRoute, midtransCalls } = loadMidtransRoutes();

  const res = await statusRoute.GET(
    new Request(`https://concertgo.test/api/midtrans/status?orderId=${ORDER_A_ID}`, {
      method: "GET",
    }),
  );
  assert.equal(res.status, 401);
  assert.equal(midtransCalls.length, 0);
});

test("GET /api/midtrans/status rejects foreign orders and allows owned orders (exact and attempt-suffixed)", async () => {
  const { statusRoute, midtransCalls } = loadMidtransRoutes();

  const foreignByUuid = await statusRoute.GET(
    new Request(`https://concertgo.test/api/midtrans/status?orderId=${ORDER_B_ID}`, {
      method: "GET",
      headers: { Authorization: "Bearer token-user-a" },
    }),
  );
  assert.equal(foreignByUuid.status, 403);
  assert.equal(midtransCalls.length, 0);

  const foreignByCode = await statusRoute.GET(
    new Request("https://concertgo.test/api/midtrans/status?orderId=CG-ORD-2002", {
      method: "GET",
      headers: { Authorization: "Bearer token-user-a" },
    }),
  );
  assert.equal(foreignByCode.status, 404);
  assert.equal(midtransCalls.length, 0);

  const ownedExact = await statusRoute.GET(
    new Request("https://concertgo.test/api/midtrans/status?orderId=CG-ORD-1001", {
      method: "GET",
      headers: { Authorization: "Bearer token-user-a" },
    }),
  );
  assert.equal(ownedExact.status, 200);
  const ownedExactBody = await ownedExact.json();
  assert.equal(ownedExactBody.transactionStatus, "settlement");
  assert.equal(midtransCalls.length, 1);

  const ownedSuffixed = await statusRoute.GET(
    new Request(
      "https://concertgo.test/api/midtrans/status?orderId=CG-ORD-1001-P2-AB12",
      {
        method: "GET",
        headers: { Authorization: "Bearer token-user-a" },
      },
    ),
  );
  assert.equal(ownedSuffixed.status, 200);
  const ownedSuffixedBody = await ownedSuffixed.json();
  assert.equal(ownedSuffixedBody.transactionStatus, "settlement");
  assert.equal(midtransCalls.length, 2);
});
