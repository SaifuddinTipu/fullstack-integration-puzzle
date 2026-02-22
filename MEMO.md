# Memo: Scaling to 10,000 Events/Minute

## Where the current system breaks down

Right now we can handle the simulator's ~30 events/min without issue. But at 10k/min (~167/sec), three things fall apart:

**Rule evaluation on every event.** Each event triggers a `RuleModel.find({ enabled: true })` and loops through all rules. With 100 active rules, that's 1.67 million evaluations per minute running on the same process that handles HTTP requests.

**Everything runs in one process.** The Express server receives webhooks AND runs the pipeline. Under heavy load, pipeline work blocks the event loop, webhook responses slow down, and upstream callers start timing out.

**Individual database writes.** Each notification is a separate `create()` call. If rules average 5 matches per event, that's 50,000 individual MongoDB inserts per minute.

## What I'd build

### Step 1 — Put a queue between ingestion and processing

Add BullMQ backed by Redis. The webhook handler becomes dead simple: validate, save the event, push a job onto the queue, respond 200. Processing happens in separate worker processes.

```
Webhook → save event → enqueue job → respond 200
                                ↓
              Worker → evaluate rules → batch-insert notifications
```

This keeps webhook response times fast (under 50ms) no matter how backed up the pipeline is. If workers fall behind, the queue absorbs the pressure instead of dropping events.

### Step 2 — Cache the rules

Rules don't change often. Fetching them from MongoDB on every single event is wasteful. I'd cache active rules in memory with a 30-second TTL, grouped by eventType in a Map. Instead of checking all 100 rules, an event only evaluates the ~25 rules that share its type. That's a 4x reduction right there.

### Step 3 — Batch the writes

Instead of inserting notifications one by one, buffer them and flush with `insertMany()` every 500ms or every 100 items. That cuts MongoDB write operations by 50-100x.

### Step 4 — Scale horizontally

Need more throughput? Add more workers. BullMQ handles job distribution and prevents double-processing. If webhook ingestion becomes the bottleneck, put multiple API instances behind a load balancer — the endpoint is stateless so that's straightforward. For reads, a MongoDB replica set lets the dashboard query secondaries.

## What I wouldn't do

**Kafka or Pulsar** — way too much operational overhead for 167 events/sec. Redis + BullMQ handles this volume easily and the team probably already knows Redis.

**Shard MongoDB** — a single replica set handles millions of documents without breaking a sweat. Sharding adds complexity we don't need yet.

**Rewrite in Go/Rust** — the bottleneck is I/O (database writes, network), not CPU. Node.js handles 167 req/sec without trying hard.

## Tradeoffs to be honest about

| What | You gain | You give up |
|---|---|---|
| Queue between webhook and pipeline | Backpressure, independent scaling, retries | Extra infra (Redis), notifications aren't instant anymore |
| In-memory rule cache | No DB query per event | Rule changes take up to 30s to kick in |
| Batched inserts | Way fewer DB operations | Small delay (up to 500ms) before notifications appear |
| Multiple workers | Linear throughput scaling | Need to handle job idempotency, more moving parts |

## You'd also need monitoring

At 10k/min, you can't just tail logs and hope for the best:
- Queue depth — if it keeps growing, workers can't keep up
- End-to-end latency (event received → notification created) — p50, p95, p99
- Worker error rates — catch problems before they cascade
- MongoDB write latency — early signal that the database needs attention
