const operations = {
  openLive: (count: string) => `${count} abiertas, con actualizaciones en directo`,
  historyColumns: ["Alerta", "Detección", "Resolución", "Cómo se resolvió"],
  rule: "regla",
  elapsed: (duration: string) => `desde hace ${duration}`,
  expected: (duration: string) => `plazo previsto: ${duration}`,
  overdue: (duration: string) => `${duration} por encima del plazo previsto`,
  lastActivity: {
    warehouse_orders: (date: string) => `última orden: ${date}`,
    scheduled_job: (date: string) => `última ejecución completada: ${date}`,
    rfp_approval: (date: string) => `en espera desde ${date}`,
    incidents: (date: string) => `la más antigua está abierta desde ${date}`,
  },
  never: "aún no ha ocurrido",
  lastRun: (status: string) => `última ejecución: ${status}`,
  notWatched: (label: string) => `Ya no se supervisa: ${label}`,
  warehouse: (outbound: boolean, name?: string, client?: string) =>
    `Se reanudaron ${outbound ? "las órdenes de salida" : "las recepciones"} en ${name ?? "el almacén"}${client ? ` para ${client}` : ""}`,
  jobs: {
    nightly_export: "La exportación nocturna de telemetría",
    weekly_warehouse_client_performance: "El informe semanal de almacenes y clientes",
  },
  job: (job?: string) => `${job ?? "La tarea"} volvió a completarse`,
  resumedApproval: (owner?: string, client?: string) =>
    `${owner ?? "La persona responsable"} ya no tiene pendiente la aprobación de ${client ?? "la solicitud de propuesta"}`,
  resumedIncidents: (branch?: string) => `${branch ?? "La sucursal"} atendió sus incidencias`,
};

export default operations;
