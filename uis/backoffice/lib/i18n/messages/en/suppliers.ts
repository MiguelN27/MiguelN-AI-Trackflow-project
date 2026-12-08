const suppliers = {
  loadingForm: "Loading supplier form...",
  directoryIntro: "Every supplier behind TrackFlow USA and Spain.",
  back: "← Back to the directory",
  regionHint: "Optional, e.g. West Coast",
  emailHint: "Optional, e.g. business@supplier.com",
  notesHint: "Optional context for the operations team",
  rateFor: (supplier: string) => `Rate per shipment for ${supplier}`,
  categories: {
    carrier_last_mile: "Last-mile carrier",
    carrier_international: "International carrier",
    warehouse_supplies: "Warehouse supplies",
    packaging_materials: "Packaging materials",
    reverse_logistics: "Reverse logistics",
    fleet_maintenance: "Fleet maintenance",
    it_and_wms_software: "IT & WMS software",
    cleaning_and_facilities: "Cleaning & facilities",
  },
  statuses: { active: "Active", suspended: "Suspended" },
  countries: { USA: "USA", Spain: "Spain" },
  ratePerShipment: (rate: string) => `${rate} / shipment`,
};

export default suppliers;
