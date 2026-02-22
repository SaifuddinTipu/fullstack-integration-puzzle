# Fixes

## 1. Events weren't actually being saved before responding

In `server/src/routes/webhooks.ts`, the `eventDoc.save()` call was missing an `await`. There was even a FIXME comment about it. What this meant in practice: the server told the caller "yep, got your event" but the event might never make it to MongoDB. Worse, if it was a duplicate `sourceEventId`, the error just vanished — no one would ever know.

I added the `await`. Now the 200 response only goes out after MongoDB confirms the write. Duplicates properly return a 500 instead of lying about it.

## 2. Rule creation was silently broken (field naming mismatch)

This one took me a bit to trace. You could fill in the rule form, click save, and... nothing useful happened. The rule got created in MongoDB but with empty conditions — so it could never match any events.

The problem: the client was sending `eventType`, `minAmount`, `accountId` (camelCase), but the server expected `event_type`, `min_amount`, `account_id` (snake_case). Since `event_type` was always undefined on the server side, it rejected the request with a 400. But here's the sneaky part — `saveRule()` in the client had a catch block that swallowed all errors and returned `null`. So the UI just silently did nothing.

I fixed the mapping in `saveRule()` to convert to snake_case before sending. Also had to parse `minAmount` from string to number since the form input gives you a string.

## 3. JWT tokens never expired

The auth middleware had `ignoreExpiration: true` passed to `jwt.verify()`, with a comment saying it was for "dev convenience." The token was signed with a 1-hour expiry but that check was completely bypassed. Any leaked token would work forever.

Removed the `ignoreExpiration` flag. Tokens now actually expire after 1 hour as configured.

## 4. Auto-refresh was wiping the rule form while typing

After logging in, the dashboard polls the server every 4 seconds. The problem was that each refresh set `loading = true`, and when loading was true with empty lists, the whole page swapped to a spinner. This unmounted the RuleForm component, destroying whatever you'd typed.

I changed `refresh()` to only show the loading spinner on initial page load and after login. The 4-second background polls update data quietly without touching the loading state. Also added proper error handling — if the server rejects your token (expired), it clears localStorage and kicks you back to login instead of looping with console errors.

## 5. Created rules were invisible (no list, no toggle, no delete)

The original code only had a form to create rules — once you saved one, it just disappeared. There was no way to see what rules existed, turn them on/off, or delete them. The server also had no endpoints for updating or deleting rules.

I added:
- `PATCH /rules/:id` to toggle enabled/disabled
- `DELETE /rules/:id` to remove a rule
- A `RuleList` component that shows all rules with their conditions, a toggle switch, and a delete button
