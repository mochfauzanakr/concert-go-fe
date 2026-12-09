const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadTsModule(relPath, overrides = {}) {
  const fullPath = path.resolve(__dirname, "..", relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });
  const mod = { exports: {} };
  const customRequire = (spec) => {
    if (overrides[spec]) return overrides[spec];
    if (spec.startsWith("@/")) {
      return loadTsModule(`${spec.slice(2)}.ts`, overrides);
    }
    if (spec.startsWith(".")) {
      const resolved = path.resolve(path.dirname(fullPath), `${spec}.ts`);
      return loadTsModule(
        path.relative(path.resolve(__dirname, ".."), resolved),
        overrides,
      );
    }
    return require(spec);
  };
  const fn = new Function("require", "module", "exports", outputText);
  fn(customRequire, mod, mod.exports);
  return mod.exports;
}

function createHarness() {
  const model = loadTsModule("lib/domain/model.ts");
  const { createPlatformActions } = loadTsModule("lib/domain/actions.ts", {
    "./model": model,
  });
  let state = model.createInitialPlatformData();
  const set = (partial) => {
    const patch = typeof partial === "function" ? partial(state) : partial;
    state = { ...state, ...patch };
  };
  const get = () => state;
  const actions = createPlatformActions(set, get);
  return { get, actions, model };
}

test("checkout with COKLAT10 applies 10% discount and instantPay issues scannable QR tickets", () => {
  const { get, actions } = createHarness();
  const event = get().events.find((e) => e.status === "published");
  assert.ok(event);
  const tier = event.ticketTiers[0];
  const orderId = actions.createOrder({
    eventId: event.id,
    tier: tier.name,
    qty: 2,
    name: "Budi Santoso",
    email: "budi@concertgo.id",
    method: "QRIS",
    promoCode: "COKLAT10",
    instantPay: true,
  });
  const order = get().orders.find((o) => o.id === orderId);
  assert.equal(order.status, "paid");
  assert.equal(order.discount, Math.round(tier.price * 2 * 0.1));
  const tickets = get().tickets.filter((t) => t.orderId === orderId);
  assert.equal(tickets.length, 2);

  // Scan first ticket at gate -> succeeds once, rejects duplicate scan
  const holder = actions.scanTicket(tickets[0].code, event.id, "Dina Lestari");
  assert.equal(holder, "Budi Santoso");
  assert.throws(
    () => actions.scanTicket(tickets[0].code, event.id, "Dina Lestari"),
    /sudah pernah digunakan/i,
  );
});

test("organizer event submission enters pending approval and admin can approve or reject", () => {
  const { get, actions } = createHarness();
  const newId = actions.createEvent({
    title: "Malam Senja Akustik",
    artist: "Nadin Amizah",
    genre: "Indie & Folk",
    city: "Bandung",
    venue: "NuArt Amphitheater",
    address: "Setraduta, Bandung",
    eventDate: "2027-02-20T19:30",
    capacity: 250,
    priceFrom: 350000,
    blurb: "Konser akustik intim.",
    promoter: "Aditya Wijaya",
    publishDirectly: false,
  });
  assert.equal(
    get().events.find((e) => e.id === newId).status,
    "pending",
  );
  actions.decideEvent(newId, true, "");
  assert.equal(
    get().events.find((e) => e.id === newId).status,
    "published",
  );
});

test("invitations enforce role hierarchy and activate new user account once", () => {
  const { get, actions } = createHarness();
  assert.throws(
    () => actions.invite("bad@concertgo.id", "SUPER_ADMIN", "ADMIN"),
    /tidak memiliki izin/i,
  );
  const token = actions.invite("tim.baru@concertgo.id", "ORGANIZER", "ADMIN");
  actions.acceptInvite(token, "Tim Baru");
  assert.ok(
    get().users.some(
      (u) => u.email === "tim.baru@concertgo.id" && u.role === "ORGANIZER",
    ),
  );
  assert.throws(
    () => actions.acceptInvite(token, "Tim Baru"),
    /tidak berlaku/i,
  );
});
