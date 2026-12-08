const suppliers = {
  loadingForm: "Cargando el formulario de proveedores…",
  directoryIntro: "Consulta los proveedores de TrackFlow en Estados Unidos y España.",
  back: "← Volver al directorio",
  regionHint: "Opcional; p. ej., costa oeste",
  emailHint: "Opcional; p. ej., contacto@proveedor.com",
  notesHint: "Información opcional para el equipo de operaciones",
  rateFor: (supplier: string) => `Tarifa por envío de ${supplier}`,
  categories: {
    carrier_last_mile: "Transportista de última milla",
    carrier_international: "Transportista internacional",
    warehouse_supplies: "Suministros de almacén",
    packaging_materials: "Materiales de embalaje",
    reverse_logistics: "Logística inversa",
    fleet_maintenance: "Mantenimiento de flotas",
    it_and_wms_software: "Software de TI y gestión de almacenes",
    cleaning_and_facilities: "Limpieza y mantenimiento de instalaciones",
  },
  statuses: { active: "Activo", suspended: "Suspendido" },
  countries: { USA: "Estados Unidos", Spain: "España" },
  ratePerShipment: (rate: string) => `${rate} por envío`,
};

export default suppliers;
