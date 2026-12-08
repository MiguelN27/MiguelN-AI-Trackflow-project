const incidents = {
  analysisIntro:
    "Upload the legacy helpdesk's incident export (CSV) to see how many rows are usable, which rule each unusable row breaks, and how the valid incidents split by category, status and country, with the satisfaction index of the closed ones.",
  analysisCommandBefore: "The same analysis as",
  analysisCommandAfter: "; nothing is stored and no customer email is shown.",
  csvUpload: (size: number) => `Helpdesk export (.csv, up to ${size} MB)`,
  totalsFor: (filename: string) => `Totals for ${filename}`,
  scoreSummary: (average: string, scored: string, total: string) =>
    `Average: ${average} over ${scored} of ${total} closed incidents.`,
  noScore: "n/a",
  noId: "(no id)",
  seedBefore: "Valid rows can be loaded into the incident manager with",
  seedAfter: "; see them in",
  back: "← Back to incidents",
  listIntro:
    "Lost parcels, carrier failures, inventory discrepancies and customer complaints - logged from the warehouse floor or from headquarters, filtered by state, origin and branch, and moved along their lifecycle without leaving the table.",
  cached: "The incidents below are from the last successful load.",
  noFilterMatches: (status?: string, origin?: string, branch?: string) =>
    `Nothing on record is ${[status && `"${status}"`, origin && `from "${origin}"`, branch && `at "${branch}"`].filter(Boolean).join(", ")}. Try widening the filters or clearing them.`,
  emptyIntro:
    "When something goes wrong in a warehouse, with a carrier or with a customer order, report it here and it will show up in this table and in the metrics above.",
  listCaption: "Registered incidents, with the status of each one editable in the last column.",
  summaryIntro: "Every incident on record, whatever the filters below are showing.",
  summaryBars: "In the three breakdowns below, each bar is drawn against the largest value in its own group.",
  sampleTitle: "Pallet left the dock two units short",
  sampleDescription: "Pallet 42 left the dock two units short. Both units are unscanned and not on the shelf.",
  timestamps: "The reference number and the created and updated timestamps are generated when you submit.",
  filed: (title: string, status: string, branch: string) => `“${title}” was filed as ${status} at ${branch}.`,
  nextReport: "The form is cleared and ready for the next report, or",
  openList: "open the incident list",
  branches: {
    central: "Central",
    la_warehouse: "Los Angeles — Warehouse",
    la_office: "Los Angeles — Office",
    zaragoza_warehouse: "Zaragoza — Warehouse",
    zaragoza_office: "Zaragoza — Office",
  },
  statuses: { open: "Open", in_progress: "In progress", resolved: "Resolved", discarded: "Discarded" },
  origins: { customer: "Customer", branch: "Branch", internal: "Internal" },
  categories: {
    lost_parcel: "Lost parcel",
    delivery_failure: "Delivery failure",
    inventory_discrepancy: "Inventory discrepancy",
    carrier_issue: "Carrier issue",
    returns_issue: "Returns issue",
    warehouse_incident: "Warehouse incident",
    system_failure: "System failure",
    client_complaint: "Client complaint",
    other: "Other",
  },
  originHints: {
    customer: "Reported by a client company or an end consumer.",
    branch: "Detected by warehouse or office staff at a TrackFlow facility.",
    internal: "Detected internally by technology, leadership or operations.",
  },
  reportTitle: "Report an incident.",
  reportIntro:
    "Anything that went wrong in a warehouse, with a carrier, or with a customer order. Once it is here it is logged, categorised and traceable - no more WhatsApp messages that nobody can find later.",
  seeIncidents: "See incidents already registered",
  formHeading: "Incident details",
  required: (marker: string) => `Fields marked ${marker} are required.`,
};

export default incidents;
