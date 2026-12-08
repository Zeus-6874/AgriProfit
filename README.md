# AgriProfit

![MVP design](https://img.shields.io/badge/MVP%20design-8D562A?style=flat-square) ![Agricultural logistics](https://img.shields.io/badge/Agricultural%20logistics-397251?style=flat-square)

A design for moving bulk crop orders from farms to wholesalers and institutional buyers. The central logistics decision is whether an order should travel directly to the buyer or through a collection hub.

```mermaid
flowchart LR
    A[Farm listing] --> B[Bulk order]
    B --> C[Direct delivery]
    B --> D[Collection hub]
    C --> E[Buyer]
    D --> E
```

## Follow an order through the design

| Question | Document |
| --- | --- |
| Who can list, buy, and deliver? | [MVP requirements](docs/MVP_REQUIREMENTS.md) |
| How does an order move between participants? | [Order flow](docs/ORDER_FLOW.md) |
| How are delivery options compared? | [Optimization design](docs/OPTIMIZATION_ENGINE.md) |
| What would the application store and expose? | [Database schema](docs/DATABASE_SCHEMA.md) · [API contract](docs/API_CONTRACT.md) |

**Implementation stage:** requirements and architecture. The proposed stack is React, Vite, Tailwind CSS, Express, and MongoDB Atlas. [Current project state](docs/PROJECT_STATE.md) · [Implementation plan](docs/PLAN.md) · [Contributor instructions](AGENTS.md) · [Team rules](TEAM_RULES.md)
