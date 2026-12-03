# Order lifecycle and state machines

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

Farmer lists batch → buyer browses → optional sample request/approval → buyer places bulk order → farmer confirms → engine evaluates direct and hub routes → jobs created → transport accepts → goods delivered → buyer confirms receipt → simulated settlement → ratings → aggregate analytics.

Order status: pending → confirmed → inTransit → delivered → completed. pending → rejected/cancelled; confirmed → cancelled only before pickup with TL-approved cancellation logic. No arbitrary status patching. Reserve listing quantity atomically on creation; reject/cancel restores exactly once; completion does not decrement again. One order per listing in MVP. Snapshot price and quantity. Buyer confirms receipt only after final job delivered. Farmer confirms/rejects own orders. Route selection at confirmation; if no feasible route, keep pending and explain.

Job status: available → accepted → pickedUp → delivered. Only assigned partner advances job; capacity must cover quantity and acceptance is atomic. Direct: one job. Hub: firstMile job then hub verifies receipt, then hub dispatch creates lastMile job exactly once; last mile never available before dispatch. Hub receipt records batch quantity and quality; rejected inspection blocks dispatch and escalates. No silent loss or substitution. Final delivery marks order delivered; hub receipt alone does not.

Sample status: requested → accepted → sent → approved/rejected. Sample belongs to listing batch; buyer alone approves/rejects after sent. No automatic bulk order. Procurement requirements: government publishes open requirement; browsing listings and creating normal orders remain separate. Settlement is simulated, never actual payment. Ratings unlock after completed order (and completed relevant job).
