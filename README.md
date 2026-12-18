# Travel Planner — Road-Trip Cost Calculator (Variant 6)

**Student:** Parkhul Ali  
**Student ID:** 253331  
**Course:** WEB Technologies 2 (Back End) — Assignment 2

## Stack & Architecture
- **Runtime:** Node.js (ES Modules), Express 5, EJS
- **Architecture:** MVC + Service/Repository (`routes/`, `controllers/`, `services/`, `models/`, `middlewares/`, `views/`)
- **Storage:** JSON file (`data/trips.json`)
- **A1 Calculator:** Preserved in `lib/calculator.js` and integrated into `/calculator` and `/api/calculate`

## How to Run
```bash
npm install
npm run dev
npm start
npm test
```

## Business Rules (`services/trips.service.js`)
1. **Unique title:** Creating or updating a trip with an existing title (case-insensitive) returns **409 Conflict**.
2. **State transition:** A trip with status `completed` cannot be moved back to `planned` (**409 Conflict**).
