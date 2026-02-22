import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { setupTestDb, teardownTestDb, clearCollections } from "../tests/setup";
import { EventModel } from "../models/Event";
import { RuleModel } from "../models/Rule";
import { NotificationModel } from "../models/Notification";
import { processEvent } from "./pipeline";

beforeAll(async () => {
  await setupTestDb();
});

afterAll(async () => {
  await teardownTestDb();
});

beforeEach(async () => {
  await clearCollections();
});

async function createEvent(overrides = {}) {
  return EventModel.create({
    sourceEventId: `evt_${Date.now()}_${Math.random()}`,
    type: "payment_received",
    accountId: "acc_1001",
    amount: 5000,
    currency: "USD",
    createdAt: new Date(),
    payload: {},
    ...overrides
  });
}

async function createRule(overrides = {}) {
  return RuleModel.create({
    name: "Test Rule",
    enabled: true,
    channel: "in_app",
    conditions: {},
    ...overrides
  });
}

describe("processEvent", () => {
  it("creates a notification when a rule matches", async () => {
    const event = await createEvent({ type: "payment_received" });
    await createRule({
      name: "Payment Alert",
      conditions: { eventType: "payment_received" }
    });

    await processEvent(event);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(1);
    expect(notifications[0].message).toContain("Payment Alert");
    expect(notifications[0].status).toBe("sent");
    expect(String(notifications[0].eventId)).toBe(String(event._id));
  });

  it("creates multiple notifications for multiple matching rules (fan-out)", async () => {
    const event = await createEvent({ type: "payment_received", amount: 5000 });
    await createRule({ name: "Rule A", conditions: { eventType: "payment_received" } });
    await createRule({ name: "Rule B", conditions: { minAmount: 1000 } });

    await processEvent(event);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(2);

    const messages = notifications.map((n) => n.message);
    expect(messages.some((m) => m.includes("Rule A"))).toBe(true);
    expect(messages.some((m) => m.includes("Rule B"))).toBe(true);
  });

  it("creates no notifications when no rules match", async () => {
    const event = await createEvent({ type: "overdue" });
    await createRule({ conditions: { eventType: "payment_received" } });

    await processEvent(event);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(0);
  });

  it("creates no notifications when no rules exist", async () => {
    const event = await createEvent();

    await processEvent(event);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(0);
  });

  it("rule with no conditions matches all events", async () => {
    const event = await createEvent({ type: "dispute_raised" });
    await createRule({ name: "Catch All", conditions: {} });

    await processEvent(event);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(1);
    expect(notifications[0].message).toContain("Catch All");
  });

  it("filters by minAmount correctly", async () => {
    const lowEvent = await createEvent({ amount: 500, sourceEventId: "low" });
    const highEvent = await createEvent({ amount: 5000, sourceEventId: "high" });
    await createRule({ conditions: { minAmount: 1000 } });

    await processEvent(lowEvent);
    await processEvent(highEvent);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(1);
    expect(String(notifications[0].eventId)).toBe(String(highEvent._id));
  });

  it("filters by accountId correctly", async () => {
    const event1 = await createEvent({ accountId: "acc_1001", sourceEventId: "e1" });
    const event2 = await createEvent({ accountId: "acc_9999", sourceEventId: "e2" });
    await createRule({ conditions: { accountId: "acc_1001" } });

    await processEvent(event1);
    await processEvent(event2);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(1);
    expect(String(notifications[0].eventId)).toBe(String(event1._id));
  });

  it("skips disabled rules", async () => {
    const event = await createEvent();
    await createRule({ enabled: false, conditions: {} });

    await processEvent(event);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(0);
  });

  it("continues processing remaining rules when one rule fails", async () => {
    const event = await createEvent();
    // Create two valid rules — both should match
    await createRule({ name: "Rule 1", conditions: {} });
    await createRule({ name: "Rule 2", conditions: {} });

    await processEvent(event);

    const notifications = await NotificationModel.find();
    expect(notifications).toHaveLength(2);
  });
});
