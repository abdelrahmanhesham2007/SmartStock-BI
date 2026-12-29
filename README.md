# SmartStock BI 📊

**Inventory management and business intelligence dashboard for retail stores.**

SmartStock BI is a browser-based academic prototype built as a bonus demo for a Project Management course at Nile University. It illustrates how retail owners could monitor stock levels, record sales, view key business indicators, and plan replenishment using simple demand projections.

## Features

- **Inventory management:** View, search, filter, add, and restock products.
- **Sales tracking:** Record transactions and automatically update stock quantities.
- **Low-stock alerts:** Flag products at or below their reorder thresholds.
- **Business dashboard:** View revenue, gross profit, inventory value, sales trends, and top-selling products.
- **Demand forecasting:** Estimate next-week demand from the last seven days of recorded sales.
- **CSV reports:** Export inventory, sales, and demand forecasts.
- **Local persistence:** Browser `localStorage` retains demo changes across reloads.
- **Reset demo:** Restore the original sample inventory and transactions.

## Tech stack

- HTML5
- CSS3
- Vanilla JavaScript
- Browser localStorage (no backend, packages, or external services)

## Getting started

1. Download or clone this repository.
2. Open `index.html` in a browser, or serve it with VS Code's **Live Server** extension.
3. Use the sample store data to explore the dashboard, record transactions, and generate reports.

No installation, API keys, database, or internet connection is required.

## Suggested demo walkthrough

1. Open the dashboard and inspect sales revenue, gross profit, stock value, and low-stock items.
2. In **Inventory**, find **Wireless Keyboard** (opening stock: 20; reorder threshold: 15).
3. Record a sale of five units. Stock falls to 15 and a low-stock alert appears.
4. Restock ten units. Stock rises to 25 and the alert clears.
5. Add a product with a unique SKU, category, prices, and reorder threshold.
6. Inspect sales, then export a CSV report.
7. Open **BI & Forecast** to view demand estimates and suggested reorder quantities.
8. Reset the sample data to start again.

## How the forecast works

The prototype uses the average daily units sold over the latest seven days, projected over the next seven days. A reorder suggestion is computed from the forecast, configured threshold, and current stock. **This is a simple illustrative calculation, not a trained machine-learning model.**

## Project context and limitations

This is an **academic team project prototype**, not a production retail management system. Data is illustrative and saved in each visitor's browser rather than a central database. It does **not** include real payments, authentication, multi-user access, or production-grade security. Gross profit excludes operating expenses.

The wider Project Management coursework included scope planning, WBS, scheduling, critical-path analysis, resource allocation, budgeting, risk assessment, and quality planning. Team contributions should be credited accurately; the repository does not imply that one person implemented every part of the group project.

## Repository structure

```text
SmartStock-BI/
├── index.html   # UI and page structure
├── style.css    # Responsive design
├── script.js    # Demo data, functionality and calculations
└── README.md    # Project documentation
```
