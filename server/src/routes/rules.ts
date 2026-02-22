import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { RuleModel } from "../models/Rule";

const router = Router();

router.use(requireAuth);

router.get("/", async (_req, res) => {
  try {
    const rules = await RuleModel.find().sort({ createdAt: -1 });
    res.json(rules);
  } catch (error) {
    res.status(500).json({ error: "failed to fetch rules" });
  }
});

router.post("/", async (req, res) => {
  const body = req.body as {
    name?: string;
    description?: string;
    enabled?: boolean;
    channel?: "in_app";
    event_type?: "payment_received" | "overdue" | "dispute_raised" | "invoice_created";
    min_amount?: number;
    account_id?: string;
  };

  if (!body.name || !body.event_type) {
    res.status(400).json({ error: "name and event_type are required" });
    return;
  }

  try {
    const created = await RuleModel.create({
      name: body.name,
      description: body.description,
      enabled: body.enabled ?? true,
      channel: body.channel || "in_app",
      conditions: {
        eventType: body.event_type,
        minAmount: body.min_amount,
        accountId: body.account_id
      }
    });

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: "failed to create rule" });
  }
});

// Added: toggle a rule on/off without deleting it
router.patch("/:id", async (req, res) => {
  const { enabled } = req.body as { enabled?: boolean };

  if (typeof enabled !== "boolean") {
    res.status(400).json({ error: "enabled (boolean) is required" });
    return;
  }

  try {
    const updated = await RuleModel.findByIdAndUpdate(
      req.params.id,
      { enabled },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ error: "rule not found" });
      return;
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "failed to update rule" });
  }
});

// Added: permanently remove a rule
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await RuleModel.findByIdAndDelete(req.params.id);

    if (!deleted) {
      res.status(404).json({ error: "rule not found" });
      return;
    }

    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: "failed to delete rule" });
  }
});

export default router;
