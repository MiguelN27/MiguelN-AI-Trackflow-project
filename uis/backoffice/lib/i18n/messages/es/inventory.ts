const inventory = {
  productName: "Nombre del producto",
  creationDate: "Fecha de creación",
  userUuid: "UUID del usuario",
  orderCount: (count: number, formatted: string) => `${formatted} ${count === 1 ? "orden" : "órdenes"}`,
  productCount: (count: number, formatted: string) => `${formatted} ${count === 1 ? "producto" : "productos"}`,
  unitsAvailable: (count: number) => (count === 1 ? "unidad disponible" : "unidades disponibles"),
  stockLimit: (count: number, formatted: string) =>
    count === 1
      ? "Solo hay 1 unidad disponible. Reduce la cantidad."
      : `Solo hay ${formatted} unidades disponibles. Reduce la cantidad.`,
  quantityRange: (maximum: string) => `Introduce un número entero entre 1 y ${maximum}.`,
  waitForStock: "Espera a que se carguen las existencias actuales antes de enviar la orden.",
  missingProduct: "Ese producto no está disponible. Selecciona un producto de la lista.",
  selectProduct: "Selecciona un producto.",
  registerOrder: { inbound: "Registrar orden de entrada", outbound: "Registrar orden de salida" },
  orderRegistered: (outbound: boolean, count: number, quantity: string, name: string, warehouse: string) =>
    `Orden de ${outbound ? "salida" : "entrada"} registrada: ${quantity} ${count === 1 ? "unidad" : "unidades"} de ${name} (${warehouse}).`,
  productCreated: (name: string, sku: string, warehouse: string) =>
    `Se añadió ${name} (${sku}) a ${warehouse}. Aún no hay existencias.`,
  enterName: "Introduce el nombre del producto.",
  enterSku: "Introduce el SKU.",
  chooseWarehouse: "Elige el almacén donde se guarda.",
  maxLength: (max: number) => `Usa como máximo ${max} caracteres.`,
  serviceError:
    "El servicio de inventario no está disponible. Inténtalo de nuevo y contacta con TrackFlow Tech si el problema persiste.",
  networkError: "No se pudo conectar con el servicio de inventario. Revisa tu conexión e inténtalo de nuevo.",
  expired: "Tu sesión ha caducado. Vuelve a iniciar sesión.",
  unreadable: "El servicio de inventario devolvió una respuesta ilegible. Inténtalo de nuevo.",
};

export default inventory;
