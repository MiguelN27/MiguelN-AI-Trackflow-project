const operations = {
  openLive: (count: string) => `${count} open, updated live`,
  historyColumns: ["What", "Detected", "Resolved", "How"],
  rule: "rule",
  elapsed: (duration: string) => `for ${duration}`,
  expected: (duration: string) => `expected within ${duration}`,
  overdue: (duration: string) => `${duration} past the expected period`,
  lastActivity: {
    warehouse_orders: (date: string) => `last order ${date}`,
    scheduled_job: (date: string) => `last completed run ${date}`,
    rfp_approval: (date: string) => `waiting since ${date}`,
    incidents: (date: string) => `oldest open since ${date}`,
  },
  never: "never happened yet",
  lastRun: (status: string) => `last run ${status}`,
  notWatched: (label: string) => `No longer watched: ${label}`,
  warehouse: (outbound: boolean, name?: string, client?: string) =>
    `${outbound ? "Outbound orders" : "Inbound receipts"} resumed at ${name ?? "the warehouse"}${client ? ` for ${client}` : ""}`,
  jobs: {
    nightly_export: "The nightly telemetry export",
    weekly_warehouse_client_performance: "The weekly warehouse & client report",
  },
  job: (job?: string) => `${job ?? "The job"} completed again`,
  resumedApproval: (owner?: string, client?: string) =>
    `${owner ?? "The owner"} is no longer holding up ${client ?? "the RFP"}`,
  resumedIncidents: (branch?: string) => `${branch ?? "The branch"} picked up its incidents`,
};

export default operations;
