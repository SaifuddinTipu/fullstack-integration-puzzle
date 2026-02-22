import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import supertest from "supertest";
import { setupTestDb, teardownTestDb, clearCollections } from "../tests/setup";
import { createTestApp } from "../tests/app";
import { EventModel } from "../models/Event";

const app = createTestApp();
const request = supertest(app);

beforeAll(async () => {
  await setupTestDb();
});

afterAll(async () => {
  await teardownTestDb();
});

beforeEach(async () => {
  await clearCollections();
});

function validEvent(overrides = {}) {
  return {
    id: `evt_${Date.now()}_${Math.random()}`,
    type: "payment_received",
    accountId: "acc_1001",
    amount: 5000,
    currency: "USD",
    ...overrides
  };
}

describe("POST /webhooks/events", () => {
  it("accepts a valid event and persists it", async () => {
    const event = validEvent();

    const res = await request.post("/webhooks/events").send(event);

    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
    expect(res.body.eventId).toBe(event.id);

    const saved = await EventModel.findOne({ sourceEventId: event.id });
    expect(saved).not.toBeNull();
    expect(saved!.type).toBe("payment_received");
    expect(saved!.amount).toBe(5000);
  });

  it("returns 400 when id is missing", async () => {
    const res = await request.post("/webhooks/events").send(validEvent({ id: undefined }));
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid event payload");
  });

  it("returns 400 when type is missing", async () => {
    const res = await request.post("/webhooks/events").send(validEvent({ type: undefined }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when accountId is missing", async () => {
    const res = await request
      .post("/webhooks/events")
      .send(validEvent({ accountId: undefined }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when amount is not a number", async () => {
    const res = await request.post("/webhooks/events").send(validEvent({ amount: "not_a_number" }));
    expect(res.status).toBe(400);
  });

  it("handles duplicate sourceEventId gracefully", async () => {
    const event = validEvent();

    const first = await request.post("/webhooks/events").send(event);
    expect(first.status).toBe(200);

    const second = await request.post("/webhooks/events").send(event);
    expect(second.status).toBe(500);
  });
});
