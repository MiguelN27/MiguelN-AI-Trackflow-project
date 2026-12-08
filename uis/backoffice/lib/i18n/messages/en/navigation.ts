const navigation = {
  sections: {
    operations: ["Operations", "Stock, orders, suppliers and alerts for the Monterrey and Zaragoza warehouses."],
    incidents: ["Incidents & support", "Incidents from every branch, helpdesk exports and the first-line assistant."],
    commercial: ["Commercial", "Client proposals and the revenue outlook."],
    insights: ["Insights", "Leadership KPIs, platform telemetry and how the AI agent behaves."],
    admin: ["Admin", "Accounts and who may do what."],
  },
  links: {
    "/backoffice/inventory/products": ["Products", "Stock per SKU and warehouse, and new products."],
    "/backoffice/inventory/orders": ["Orders", "Every inbound and outbound stock movement."],
    "/backoffice/inventory/orders/inbound": ["Inbound order", "Receive stock into a warehouse."],
    "/backoffice/inventory/orders/outbound": ["Outbound order", "Ship stock out of a warehouse."],
    "/suppliers": ["Suppliers", "Carriers and providers, their rates and status."],
    "/operations": ["Alerts", "Expected activity that did not happen in time."],
    "/incidents": ["Incidents", "Every incident, its status and the summary panel."],
    "/incidents/new": ["Report incident", "Register an incident from any branch."],
    "/incidents/analysis": ["Analyze helpdesk CSV", "Validate a helpdesk export and download its metrics."],
    "/knowledge": ["Tracky", "Chat with Tracky, the first-line CX agent: policies, tickets and stock."],
    "/rfp": ["RFP intake", "Client RFPs: department briefs, drafts and approvals."],
    "/forecast": ["Sales forecast", "Monthly revenue forecast and how well the model fits."],
    "/reporting": ["Weekly report", "Warehouse and client KPIs for one week; run the pipeline."],
    "/telemetry-report": ["Telemetry report", "Backoffice usage and performance over a period."],
    "/agent-insights": ["Agent insights", "Guardrail triggers, saved memories and run traces."],
    "/admin/users": ["Users & roles", "Every account, its role and whether it is active."],
    "/account/profile": ["Profile", "Your name and contact details."],
    "/account/change-password": ["Change password", "Set a new password for this account."],
  },
} as const;

export default navigation;
