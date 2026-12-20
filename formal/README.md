# Fushar workflow verification

Baseline: production commit `51421d2`. Model checker: TLA-ts 0.0.22, Node 24. The server uses JavaScript modules. The TypeScript model files import the production predicates from `workflow-rules.mjs`; their state transitions abstract the surrounding I/O.

```sh
npm ci
node test/admin-credentials.mjs
node test/formal-workflows.mjs
for name in checkout delivery access provider-recovery; do
  npm exec --yes --package=tla@0.0.22 -- tla "formal/$name.tla.ts" -noTE || exit
done
```

Run `checkout-before.tla.ts` or `delivery-before.tla.ts` with `-noTE -continue` to see baseline model counterexamples. These baseline models are expected to exit nonzero.

| Model | Baseline distinct states | Fixed distinct states | Bounds |
| --- | ---: | ---: | --- |
| Checkout | 33 | 24 | Two orders, one stock unit, one receipt ID, held/past deadline for each order |
| Concurrent delivery | 34 | 16 | One paid order, two workers, one durable lease per attempt |
| Access | — | 198 | One session, two claims, four roles and five representative write routes |
| Provider recovery | — | 14 | One order, two attempts, one provider idempotency key |

## Confirmed differences

- **Expired hold**. Reserve, reach the deadline and receive payment before cleanup. The server previously delivered. It now releases stock and queues a payment alert for manual review. The cutoff is the time at which the server handles payment, consistent with the existing expiration sweep. A delayed event does not automatically trigger a refund.
- **Payment association**. A late receipt recorded against one expired order could also be recorded against a second order. The transaction now checks the receipt's existing association first. Blob revision conflicts cause a fresh transaction on retry.
- **Concurrent delivery**. Two workers could call the supplier before either wrote durable state. The function now checkpoints a conditional lease before starting the remote call. An expired lease can be retried with the same idempotency key. A manual refund or completion is refused while a supplier job is marked running.

## Implementation mapping and assumptions

- Checkout maps to `reserve`, `expire`, `cancel` and `payOrder` in `engine.mjs`. The two model clocks represent positions relative to their own hold deadlines.
- Concurrent delivery maps to `providerDeliver` and `api/panel.mjs`'s checkpoint. The model assumes compare-and-set writes honor one current Blob revision, and defers expiration to the separate recovery model.
- The recovery invariant assumes the supplier durably deduplicates a stable key and returns the same result on retry. The test uses a fixture in place of the supplier. No real seller API or Blob credentials are needed.
- The access model checks the selected route policy, live-session predicate, and claim-order binding. Session persistence, request routing, and recipient identity are represented by fixtures in the server tests.
- These are safety checks. Scheduled progress, production configuration, all endpoint combinations, and larger state spaces were not verified. No production requests or changes are part of these runs.
