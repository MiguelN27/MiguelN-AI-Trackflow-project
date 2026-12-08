const incidents = {
  analysisIntro:
    "Sube el archivo CSV del sistema anterior de soporte para ver cuántas filas son válidas, qué regla incumple cada fila no válida y cómo se reparten las incidencias por categoría, estado y país. También podrás consultar la satisfacción de las incidencias cerradas.",
  analysisCommandBefore: "Es el mismo análisis que ejecuta",
  analysisCommandAfter: ". No se guarda nada ni se muestran los correos de los clientes.",
  csvUpload: (size: number) => `Archivo del centro de soporte (.csv, hasta ${size} MB)`,
  totalsFor: (filename: string) => `Totales de ${filename}`,
  scoreSummary: (average: string, scored: string, total: string) =>
    `Media: ${average}, calculada con ${scored} de ${total} incidencias cerradas.`,
  noScore: "no disponible",
  noId: "(sin ID)",
  seedBefore: "Puedes cargar las filas válidas en el gestor de incidencias con",
  seedAfter: ". Consulta el resultado en",
  back: "← Volver a incidencias",
  listIntro:
    "Consulta paquetes perdidos, fallos de transportistas, discrepancias de inventario y reclamaciones registradas en los almacenes o en la sede. Filtra por estado, origen y sucursal, y actualiza el estado sin salir de la tabla.",
  cached: "Las incidencias que ves son las de la última carga correcta.",
  noFilterMatches: (status?: string, origin?: string, branch?: string) =>
    `No hay registros que coincidan con los filtros (${[status && `estado: ${status}`, origin && `origen: ${origin}`, branch && `sucursal: ${branch}`].filter(Boolean).join(", ")}). Prueba a ampliar o borrar los filtros.`,
  emptyIntro:
    "Si surge un problema en un almacén, con un transportista o con un pedido, regístralo aquí. Aparecerá en esta tabla y en las métricas de arriba.",
  listCaption: "Incidencias registradas. Puedes cambiar su estado en la última columna.",
  summaryIntro: "El resumen incluye todas las incidencias registradas, independientemente de los filtros de abajo.",
  summaryBars: "En cada desglose, la longitud de las barras se compara con el valor más alto de su grupo.",
  sampleTitle: "Salieron dos unidades de menos en el palé",
  sampleDescription:
    "Al palé 42 le faltaban dos unidades al salir del muelle. No se escanearon y tampoco están en la estantería.",
  timestamps: "El número de referencia y las fechas de creación y actualización se generan al enviar la incidencia.",
  filed: (title: string, status: string, branch: string) =>
    `Se registró «${title}» con estado «${status}» en ${branch}.`,
  nextReport: "El formulario está listo para otra incidencia. También puedes",
  openList: "abrir la lista de incidencias",
  branches: {
    central: "Central",
    la_warehouse: "Los Ángeles — Almacén",
    la_office: "Los Ángeles — Oficina",
    zaragoza_warehouse: "Zaragoza — Almacén",
    zaragoza_office: "Zaragoza — Oficina",
  },
  statuses: { open: "Abierta", in_progress: "En curso", resolved: "Resuelta", discarded: "Descartada" },
  origins: { customer: "Cliente", branch: "Sucursal", internal: "Interno" },
  categories: {
    lost_parcel: "Paquete perdido",
    delivery_failure: "Entrega fallida",
    inventory_discrepancy: "Discrepancia de inventario",
    carrier_issue: "Problema con el transportista",
    returns_issue: "Problema con una devolución",
    warehouse_incident: "Incidencia de almacén",
    system_failure: "Fallo del sistema",
    client_complaint: "Reclamación de un cliente",
    other: "Otra",
  },
  originHints: {
    customer: "Notificada por una empresa cliente o un consumidor final.",
    branch: "Detectada por el personal de un almacén u oficina de TrackFlow.",
    internal: "Detectada internamente por tecnología, dirección u operaciones.",
  },
  reportTitle: "Registra una incidencia.",
  reportIntro:
    "Registra cualquier problema de un almacén, un transportista o un pedido. Así queda documentado, clasificado y disponible para su seguimiento.",
  seeIncidents: "Ver las incidencias registradas",
  formHeading: "Datos de la incidencia",
  required: (marker: string) => `Los campos marcados con ${marker} son obligatorios.`,
};

export default incidents;
