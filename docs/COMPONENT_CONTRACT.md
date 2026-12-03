# Frontend component contract

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

DEV1 owns source. Proposed routes: `/login`, `/register`, `/app/profile`, `/app/profiles/:id`, `/app/farmer`, `/app/farmer/listings`, `/app/farmer/orders`, `/app/farmer/profit`, `/app/marketplace`, `/app/orders`, `/app/samples`, `/app/delivery`, `/app/delivery/jobs`, `/app/delivery/my-jobs`, `/app/delivery/earnings`, `/app/hub`, `/app/hub/incoming`, `/app/hub/inventory`, `/app/hub/dispatch`, `/app/government`, `/app/government/procurement`, `/app/government/analytics`. Market/order/sample routes shared by buyer roles; farmer samples accessible at `/app/samples`. Route guard maps actual API role, never grants backend access. Direct links reload correctly. Dashboard default redirects by role.

| Component | Props/contract |
|---|---|
| AgpAppShell | user, navigation, children; responsive nav |
| AgpProfileCard | profile (public shape), onView; no private fields |
| AgpProfileForm | user, onSubmit, isSaving, errors; role-specific schema |
| AgpListingCard | listing, farmerProfile?, onView, onOrder |
| AgpOrderCard | order, allowedActions, onAction |
| AgpJobCard | job, onAccept, onStatusChange |
| AgpRatingSummary | ratingAverage, ratingCount, completedCount |
| AgpReviewForm | orderId, recipientId, contextKey, onSubmit |
| AgpProfitComparison | options, recommendedOptionId |
| AgpStatusBadge | status, label? |
| AgpDataState | status, error?, onRetry?, children |
| AgpSourceBadge | source, observedAt?, isSimulated |

API client `agpApiRequest(path, options)` unwraps data; list preserves meta; maps structured errors. Never invent endpoints; mocks match API shape and marked demo. Use shared formatters `agpFormatMoney(paise)`, `agpFormatKg(kg)`. Role profiles and forms use same shared components. Contract changes require TL and affected owners.
