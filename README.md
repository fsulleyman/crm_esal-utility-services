# ESAL Utility Services CRM

Customer-facing and operations-facing utility CRM portal for ESAL Utility Services. The app uses React, Tailwind CSS, and a Node/Express proxy that connects to Odoo for contacts, helpdesk tickets, technicians, inventory, SLA metrics, outage grouping, evidence upload, and technician workflow updates.

## Local Development

```bash
npm install
npm run dev
```

Frontend: `http://127.0.0.1:4173`

Backend proxy: `http://127.0.0.1:3001`

Create `.env.local` from `.env.example` and fill in the Odoo values:

```bash
ODOO_URL=https://your-odoo-instance.odoo.com
ODOO_DB=your-database-name
ODOO_USERNAME=your-odoo-login@example.com
ODOO_API_KEY=your-api-key
PORT=3001
```

## Production Deployment

This repository is prepared for a single Render web service that serves both:

- React frontend from `dist`
- Express/Odoo backend API from `/api`

Render settings:

- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment: Node

Required environment variables:

- `ODOO_URL`
- `ODOO_DB`
- `ODOO_USERNAME`
- `ODOO_API_KEY`
- `NODE_ENV=production`

The included `render.yaml` can be used as a Render Blueprint.

## Important Security Note

Never commit `.env.local` or real API keys. Odoo credentials must be stored only as deployment environment variables.
