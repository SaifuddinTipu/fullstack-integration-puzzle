import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { EventModel } from "../models/Event";
import { NotificationModel } from "../models/Notification";

const router = Router();

router.use(requireAuth);

router.get("/events", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 100);

    const events = await EventModel.find().sort({ createdAt: -1 }).limit(limit);

    res.json(events);
  } catch (error) {
    res.status(500).json({ error: "failed to fetch events" });
  }
});

router.get("/", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 100);

    const notifications = await NotificationModel.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("eventId")
      .populate("ruleId");

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: "failed to fetch notifications" });
  }
});

export default router;
