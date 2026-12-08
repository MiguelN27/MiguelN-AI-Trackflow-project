const reporting = {
  title: "Weekly Warehouse & Client Performance",
  intro:
    "How each warehouse performed for each client: goods received, orders dispatched, how often stock ran low, and how accurate the inventory was. The pipeline recalculates every Monday at 06:00; staff can recalculate now.",
  previousWeek: "← Previous week",
  warehouse: (name: string) => `${name} warehouse`,
  caption: (title: string, period: string) => `${title}, ${period}, by warehouse and client`,
  unitsReceived: "units received",
  ordersDispatched: "orders dispatched",
  belowMinimum: "times below minimum",
  discrepanciesPerOrder: "discrepancies / orders",
  outOf: (count: string, total: string) => `${count} of ${total}`,
  noOrders: "no orders",
  discrepancySummary: (count: number, orders: number, formattedCount: string, formattedOrders: string) =>
    `${formattedCount} ${count === 1 ? "discrepancy" : "discrepancies"} across ${formattedOrders} ${orders === 1 ? "order" : "orders"} dispatched`,
  stale: (period: string) =>
    `the week of ${period} has not been calculated yet. The figures shown are the most recent available.`,
  degraded:
    "some activity may be missing from this week's figures. The system could not confirm that every warehouse order was recorded.",
  calculating: "The figures are being recalculated right now.",
  empty: "No client has products in a warehouse yet, so there is nothing to report for this week.",
  emptyKpi: {
    inbound_units_count: "No goods were received this week.",
    outbound_orders_count: "No orders were dispatched this week.",
    stockout_events_count: "No product fell below its minimum stock this week.",
    discrepancy_rate: "No inventory discrepancy was detected this week.",
  },
  measures: {
    inbound_units_count: "How many units of each client's goods the warehouse received during the week.",
    outbound_orders_count: "How many orders the warehouse picked and dispatched for each client during the week.",
    stockout_events_count:
      "How many times during the week one of a client's products in the warehouse fell below its minimum stock level.",
    discrepancy_rate:
      "The share of the week's outbound orders linked to a detected inventory discrepancy: stock that did not match the count.",
  },
  period: (start: string, end: string) => `${start} to ${end}`,
  weekOf: (period: string) => `Week of ${period}`,
  received: (count: string, singular: boolean) => `${count} ${singular ? "unit" : "units"} received`,
  dispatched: (count: string, singular: boolean) => `${count} ${singular ? "order" : "orders"} dispatched`,
  belowStock: (count: string, singular: boolean) => `${count} ${singular ? "time" : "times"} below minimum stock`,
  rateTotal: (rate: string) => `${rate} of orders`,
  rateEmpty: (rate: string) => `${rate} (no orders dispatched)`,
  rateDetail: (rate: string, discrepancies: string, orders: string, singular: boolean) =>
    `${rate} (${discrepancies} of ${orders} ${singular ? "order" : "orders"})`,
};

export default reporting;
