## Commodity Stock & Trading Management Backend

NestJS · MongoDB · Mongoose

This service manages agricultural commodities such as dhan, gom, badam and vutta.  
Phase–1 focuses on inventory accuracy, purchase + sales tracking, market price updates and automatic profit/loss computations. Authentication is intentionally skipped for now.

---

### 1. Requirements

- Node.js 20+
- MongoDB 7+ (Atlas or local)
- `MONGODB_URI` in a `.env` file at the project root

```
MONGODB_URI=mongodb://127.0.0.1:27017/commodities
PORT=4000
```

Install packages and start the dev server:

```
npm install
npm run start:dev
```

Swagger docs live at `http://localhost:4000/docs` once the server is running.

---

### 2. Data Model (final keys)

| Collection  | Fields                                                                                                                           |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `items`     | `name` `unit` `market_price` `created_at` `updated_at`                                                                           |
| `purchases` | `item_id` `quantity` `buy_price` `total_cost` `supplier_name` `supplier_address` `notes` `buying_date` `created_at` `updated_at` |
| `sales`     | `item_id` `quantity` `sell_price` `total_sale` `profit` `buyer_name` `sales_date` `created_at` `updated_at`                      |

Automatic calculations:

- `purchases.total_cost = quantity × buy_price`
- `sales.total_sale = quantity × sell_price`
- `sales.profit = (sell_price – average_buy_price_so_far) × quantity`

Inventory metrics (stock, average buy price, total stock value, realized profit, etc.) are computed on the fly from purchase & sale history and exposed by the Items API.

---

### 3. Modules & Endpoints

#### Items

- `POST /items` create commodity
- `GET /items?includeMetrics=true` list commodities (optional analytics)
- `GET /items/:id` fetch one (queriable `includeMetrics=false`)
- `GET /items/:id/metrics` inventory & financial snapshot
- `PATCH /items/:id` update name/unit/market price
- `DELETE /items/:id`

#### Purchases

- `POST /purchases`
- `GET /purchases?itemId=<itemId>`
- `GET /purchases/:id`
- `PATCH /purchases/:id`
- `DELETE /purchases/:id` (guarded so stock never goes negative)

#### Sales

- `POST /sales`
- `GET /sales?itemId=<itemId>`
- `GET /sales/:id`
- `PATCH /sales/:id` (revalidates stock on every edit)
- `DELETE /sales/:id`

---

### 4. Example Requests

#### Create Item

```
curl -X POST http://localhost:4000/items \
  -H 'Content-Type: application/json' \
  -d '{"name":"dhan","unit":"kg","market_price":58.75}'
```

#### Record Purchase

```
curl -X POST http://localhost:4000/purchases \
  -H 'Content-Type: application/json' \
  -d '{
    "item_id": "64f0cbe2d2c54b9f4a0b1234",
    "quantity": 1200,
    "buy_price": 42.5,
    "supplier_name": "M/S Agro Suppliers",
    "buying_date": "2025-01-05"
  }'
```

#### Record Sale

```
curl -X POST http://localhost:4000/sales \
  -H 'Content-Type: application/json' \
  -d '{
    "item_id": "64f0cbe2d2c54b9f4a0b1234",
    "quantity": 300,
    "sell_price": 68.5,
    "buyer_name": "Rahim Traders",
    "sales_date": "2025-01-18"
  }'
```

#### Fetch Stock & Profit Snapshot

```
curl http://localhost:4000/items/64f0cbe2d2c54b9f4a0b1234/metrics
```

Response includes:

```
{
  "total_purchased_qty": 1200,
  "total_purchase_cost": 51000,
  "total_sold_qty": 300,
  "current_stock": 900,
  "average_buy_price": 42.5,
  "average_sell_price": 68.5,
  "total_stock_value": 52875,
  "realized_profit": 7800
}
```

---

### 5. Testing

```
npm run lint
npm test
npm run test:e2e
```

Linting + tests ensure DTO validation works and modules stay healthy.  
Because the project relies on MongoDB, point the test runner at a disposable database or a Dockerized instance.

---

### 6. Next Steps (Phase–2 ideas)

- Add Auth & user roles
- Seed data utilities
- Reporting exports (CSV/PDF)
- WebSocket or queue for real-time stock alerts
