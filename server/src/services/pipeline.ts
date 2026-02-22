import { EventDocument } from "../models/Event";
import { NotificationModel } from "../models/Notification"; // Added — needed to actually create notifications
import { RuleConditions, RuleModel } from "../models/Rule";

function doesRuleLikelyMatch(event: EventDocument, conditions: RuleConditions): boolean {
  if (conditions.eventType && conditions.eventType !== event.type) {
    return false;
  }

  if (typeof conditions.minAmount === "number" && event.amount < conditions.minAmount) {
    return false;
  }

  if (conditions.accountId && conditions.accountId !== event.accountId) {
    return false;
  }

  return true;
}

export async function processEvent(event: EventDocument): Promise<void> {
  const activeRules = await RuleModel.find({ enabled: true }).lean();

  if (activeRules.length === 0) {
    return;
  }

  for (const rule of activeRules) {
    try {
      const maybeMatch = doesRuleLikelyMatch(event, rule.conditions || {});

      if (!maybeMatch) {
        continue;
      }

      // This was the main TODO — create a notification for each matching rule (fan-out).
      // If multiple rules match the same event, each one gets its own notification.
      const message = `Rule "${rule.name}" triggered: ${event.type} of $${event.amount} from ${event.accountId}`;

      await NotificationModel.create({
        eventId: event._id,
        ruleId: rule._id,
        status: "sent", // in_app notifications are "delivered" immediately
        message
      });

      console.log("[pipeline] notification created", {
        eventId: String(event._id),
        ruleId: String(rule._id),
        ruleName: rule.name
      });
    } catch (error) {
      console.error("[pipeline] failed evaluating rule", {
        eventId: String(event._id),
        ruleId: String(rule._id),
        error
      });
    }
  }
}
