# Design

## How rule evaluation works

The pipeline lives in `server/src/services/pipeline.ts`. When an event comes in through the webhook, it gets saved to MongoDB first, then `processEvent()` kicks off.

The flow looks like this:

```
Webhook receives event
  → Save to MongoDB (awaited)
  → processEvent() runs (fire-and-forget from the webhook handler)
    → Pull all enabled rules from the database
    → Check each rule's conditions against the event
    → For every match, create a notification
```

### Condition matching

Each rule can have up to three conditions: `eventType`, `minAmount`, and `accountId`. They work with AND logic — all conditions that are set must pass. If a condition isn't set, it's treated as a wildcard (matches anything).

So for example:
- A rule with `eventType: "overdue"` and `minAmount: 1000` only fires on overdue events above $1000
- A rule with just `eventType: "dispute_raised"` fires on all disputes regardless of amount
- A rule with no conditions at all matches every single event (useful as a catch-all)

## Multiple rules matching the same event

I went with fan-out: if three rules all match the same event, three separate notifications get created. No priority ranking, no "most specific wins" logic.

I asked about this upfront and Koen confirmed fan-out was the expected behavior. It also makes the most sense to me — if someone sets up two rules that overlap, they probably want both notifications. Adding implicit priority would make the system harder to reason about without much benefit.

Quick example: say you have "High Payment Alert" (payment_received, >= $3000) and "All Payments" (payment_received, any amount). A $5000 payment triggers both rules and you get two notifications. That's the intended behavior.

## Error handling and reliability

### Errors don't cascade between rules

Each rule gets its own try/catch. If creating a notification for rule #2 fails (maybe a DB hiccup), rules #3 and #4 still get evaluated normally. The error gets logged with both the event ID and rule ID so you can trace it.

### Event persistence before pipeline

The webhook endpoint awaits the MongoDB save before responding. This way the caller gets a truthful response — if you got a 200, your event is in the database. The pipeline then runs against an event that's definitely persisted.

### Fire-and-forget pipeline

The pipeline runs without blocking the webhook response. After the event is saved, the server responds immediately and lets `processEvent()` do its thing in the background. If the pipeline crashes, it gets caught and logged, but the webhook caller isn't affected.

The tradeoff here is that the caller can't know if notifications were actually created. For in-app notifications that's fine — they show up in the dashboard on the next poll. If we ever add email or SMS channels, we'd want to rethink this (probably move to a proper job queue).

## Where this could go next

The Rule model already has a `channel` field (currently only "in_app"). You could extend the pipeline to route matches to different handlers based on channel — an email sender, a Slack poster, etc.

If rule ordering ever matters, you'd add a `priority` field and sort rules before evaluation. And if notification volume becomes a problem, per-account throttling could sit between matching and creation.
