const inventory = {
  productName: "Product name",
  creationDate: "Creation date",
  userUuid: "User UUID",
  orderCount: (count: number, formatted: string) => `${formatted} ${count === 1 ? "order" : "orders"}`,
  productCount: (count: number, formatted: string) => `${formatted} ${count === 1 ? "product" : "products"}`,
  unitsAvailable: (count: number) => (count === 1 ? "unit available" : "units available"),
  stockLimit: (count: number, formatted: string) =>
    count === 1
      ? "Only 1 unit is available. Reduce the quantity."
      : `Only ${formatted} units are available. Reduce the quantity.`,
  quantityRange: (maximum: string) => `Enter a whole number from 1 to ${maximum}.`,
  waitForStock: "Wait for current stock to load before submitting.",
  missingProduct: "That product is not available. Select a product from the list.",
  selectProduct: "Select a product.",
  registerOrder: { inbound: "Register inbound order", outbound: "Register outbound order" },
  orderRegistered: (outbound: boolean, count: number, quantity: string, name: string, warehouse: string) =>
    `${outbound ? "Outbound" : "Inbound"} order registered: ${quantity} ${count === 1 ? "unit" : "units"} of ${name} (${warehouse}).`,
  productCreated: (name: string, sku: string, warehouse: string) =>
    `${name} (${sku}) was added to ${warehouse} with no stock yet.`,
  enterName: "Enter the product name.",
  enterSku: "Enter the SKU.",
  chooseWarehouse: "Choose the warehouse that stocks it.",
  maxLength: (max: number) => `Use at most ${max} characters.`,
  serviceError:
    "The inventory service is having trouble. Please try again, and contact TrackFlow Tech if it continues.",
  networkError: "Could not reach the inventory service. Check your connection and try again.",
  expired: "Your session has expired. Please sign in again.",
  unreadable: "The inventory service returned an unreadable response. Please try again.",
};

export default inventory;
