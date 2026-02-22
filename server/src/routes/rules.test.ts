import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import supertest from "supertest";
import jwt from "jsonwebtoken";
import { setupTestDb, teardownTestDb, clearCollections } from "../tests/setup";
import { createTestApp } from "../tests/app";
import { RuleModel } from "../models/Rule";

const app = createTestApp();
const request = supertest(app);

const TEST_SECRET = "dev-secret";

function makeToken() {
  return jwt.sign({ email: "test@example.com" }, TEST_SECRET, {
    subject: "test-user-id",
    expiresIn: "1h"
  });
}

beforeAll(async () => {
  await setupTestDb();
});

afterAll(async () => {
  await teardownTestDb();
});

beforeEach(async () => {
  await clearCollections();
});

describe("POST /rules", () => {
  it("creates a rule with valid data", async () => {
    const token = makeToken();

    const res = await request
      .post("/rules")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "High Payment Alert",
        event_type: "payment_received",
        min_amount: 3000,
        account_id: "acc_1001",
        enabled: true
      });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe("High Payment Alert");
    expect(res.body.conditions.eventType).toBe("payment_received");
    expect(res.body.conditions.minAmount).toBe(3000);
    expect(res.body.conditions.accountId).toBe("acc_1001");
  });

  it("returns 400 when name is missing", async () => {
    const token = makeToken();

    const res = await request
      .post("/rules")
      .set("Authorization", `Bearer ${token}`)
      .send({ event_type: "overdue" });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("name");
  });

  it("returns 400 when event_type is missing", async () => {
    const token = makeToken();

    const res = await request
      .post("/rules")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "My Rule" });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("event_type");
  });

  it("returns 401 without auth token", async () => {
    const res = await request.post("/rules").send({ name: "Test", event_type: "overdue" });
    expect(res.status).toBe(401);
  });
});

describe("GET /rules", () => {
  it("returns all rules sorted newest first", async () => {
    const token = makeToken();

    await RuleModel.create({
      name: "Older Rule",
      enabled: true,
      channel: "in_app",
      conditions: { eventType: "overdue" }
    });

    await RuleModel.create({
      name: "Newer Rule",
      enabled: true,
      channel: "in_app",
      conditions: { eventType: "payment_received" }
    });

    const res = await request.get("/rules").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].name).toBe("Newer Rule");
    expect(res.body[1].name).toBe("Older Rule");
  });

  it("returns 401 without auth token", async () => {
    const res = await request.get("/rules");
    expect(res.status).toBe(401);
  });
});

describe("PATCH /rules/:id", () => {
  it("toggles a rule enabled state", async () => {
    const token = makeToken();

    const rule = await RuleModel.create({
      name: "Toggle Me",
      enabled: true,
      channel: "in_app",
      conditions: { eventType: "overdue" }
    });

    const res = await request
      .patch(`/rules/${rule._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ enabled: false });

    expect(res.status).toBe(200);
    expect(res.body.enabled).toBe(false);
    expect(res.body.name).toBe("Toggle Me");
  });

  it("returns 404 for non-existent rule", async () => {
    const token = makeToken();

    const res = await request
      .patch("/rules/000000000000000000000000")
      .set("Authorization", `Bearer ${token}`)
      .send({ enabled: false });

    expect(res.status).toBe(404);
  });

  it("returns 400 when enabled is not a boolean", async () => {
    const token = makeToken();

    const rule = await RuleModel.create({
      name: "Test",
      enabled: true,
      channel: "in_app",
      conditions: { eventType: "overdue" }
    });

    const res = await request
      .patch(`/rules/${rule._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ enabled: "yes" });

    expect(res.status).toBe(400);
  });
});

describe("DELETE /rules/:id", () => {
  it("deletes an existing rule", async () => {
    const token = makeToken();

    const rule = await RuleModel.create({
      name: "Delete Me",
      enabled: true,
      channel: "in_app",
      conditions: { eventType: "overdue" }
    });

    const res = await request
      .delete(`/rules/${rule._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(204);

    const found = await RuleModel.findById(rule._id);
    expect(found).toBeNull();
  });

  it("returns 404 for non-existent rule", async () => {
    const token = makeToken();

    const res = await request
      .delete("/rules/000000000000000000000000")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});
