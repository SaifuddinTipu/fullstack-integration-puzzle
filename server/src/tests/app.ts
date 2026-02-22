import cors from "cors";
import express from "express";
import webhookRoutes from "../routes/webhooks";
import rulesRoutes from "../routes/rules";
import notificationsRoutes from "../routes/notifications";

export function createTestApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use("/webhooks", webhookRoutes);
  app.use("/rules", rulesRoutes);
  app.use("/notifications", notificationsRoutes);

  app.use(
    (err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(500).json({ error: "internal server error" });
    }
  );

  return app;
}
