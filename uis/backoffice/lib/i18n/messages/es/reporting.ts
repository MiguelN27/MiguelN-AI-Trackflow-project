const reporting = {
  title: "Rendimiento semanal por almacén y cliente",
  intro:
    "Consulta el rendimiento de cada almacén por cliente: mercancía recibida, órdenes enviadas, frecuencia de existencias bajas y precisión del inventario. El informe se recalcula los lunes a las 06:00. El personal también puede recalcularlo en cualquier momento.",
  previousWeek: "← Semana anterior",
  warehouse: (name: string) => `Almacén de ${name}`,
  caption: (title: string, period: string) => `${title}, ${period}`,
  unitsReceived: "unidades recibidas",
  ordersDispatched: "órdenes enviadas",
  belowMinimum: "veces por debajo del mínimo",
  discrepanciesPerOrder: "discrepancias / órdenes",
  outOf: (count: string, total: string) => `${count} de ${total}`,
  noOrders: "sin órdenes",
  discrepancySummary: (count: number, orders: number, formattedCount: string, formattedOrders: string) =>
    `${formattedCount} ${count === 1 ? "discrepancia" : "discrepancias"} en ${formattedOrders} ${orders === 1 ? "orden enviada" : "órdenes enviadas"}`,
  stale: (period: string) =>
    `aún no se ha calculado el informe semanal (${period}). Se muestran los datos más recientes disponibles.`,
  degraded:
    "es posible que falte actividad en los datos de esta semana. El sistema no pudo confirmar que se registraran todas las órdenes del almacén.",
  calculating: "Se están recalculando los datos.",
  empty: "Ningún cliente tiene productos en un almacén. No hay datos para esta semana.",
  emptyKpi: {
    inbound_units_count: "No se recibió mercancía esta semana.",
    outbound_orders_count: "No se enviaron órdenes esta semana.",
    stockout_events_count: "Ningún producto quedó por debajo de las existencias mínimas esta semana.",
    discrepancy_rate: "No se detectaron discrepancias de inventario esta semana.",
  },
  measures: {
    inbound_units_count: "Cuántas unidades de mercancía de cada cliente recibió el almacén durante la semana.",
    outbound_orders_count: "Cuántas órdenes preparó y envió el almacén para cada cliente durante la semana.",
    stockout_events_count:
      "Cuántas veces las existencias de un producto de un cliente cayeron por debajo del mínimo durante la semana.",
    discrepancy_rate:
      "Proporción de órdenes de salida de la semana vinculadas a una discrepancia: las existencias no coincidían con el recuento.",
  },
  period: (start: string, end: string) => `Del ${start} al ${end}`,
  weekOf: (period: string) => `Semana: ${period}`,
  received: (count: string, singular: boolean) => `${count} ${singular ? "unidad recibida" : "unidades recibidas"}`,
  dispatched: (count: string, singular: boolean) => `${count} ${singular ? "orden enviada" : "órdenes enviadas"}`,
  belowStock: (count: string, singular: boolean) => `${count} ${singular ? "vez" : "veces"} por debajo del mínimo`,
  rateTotal: (rate: string) => `${rate} de las órdenes`,
  rateEmpty: (rate: string) => `${rate} (sin órdenes enviadas)`,
  rateDetail: (rate: string, discrepancies: string, orders: string, singular: boolean) =>
    `${rate} (${discrepancies} de ${orders} ${singular ? "orden" : "órdenes"})`,
};

export default reporting;
