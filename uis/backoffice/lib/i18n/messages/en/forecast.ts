const forecast = {
  intro: (training?: string, test?: string) =>
    `Monthly revenue predicted by the forecasting model. It learned from ${training ?? "the training years"} and forecast ${test ?? "the test years"} month by month without seeing any of those months, so the comparison with the actual revenue is a fair test.`,
  coverage: (percent: string) => `${percent} of the test months fell inside the 80% band.`,
  mean: (amount: string) => `Mean month: ${amount}.`,
  caption: "Monthly forecast, band, actual revenue and baseline",
  columns: ["Month", "Forecast", "Band low", "Band high", "Actual", "Seasonal naive"],
  comparison: "Against a seasonal naive baseline that repeats last year's month.",
  chart: (start: string, end: string) =>
    `Monthly revenue forecast against actual revenue, ${start} to ${end}. Use the left and right arrow keys to read each month; the table below lists every value.`,
  band: "80% band",
  notYet: "not yet",
  metrics: {
    rmse_eur: ["RMSE", "typical error, large misses weigh more"],
    rmse_pct_of_mean: ["RMSE, % of mean month", "the same, relative"],
    mae_eur: ["MAE", "average absolute error"],
    mape_pct: ["MAPE", "average error in percent"],
    r2: ["R² (K2 score)", "share of the variation explained; 1 is perfect"],
    gini: ["Normalized Gini", "how well months are ranked; 1 is perfect"],
  },
  diagnosis: {
    overfitting: ["overfitting", "The model fits its training months much better than unseen ones."],
    underfitting: ["underfitting", "The model misses patterns even in its training months."],
    good_fit: ["good fit", "Training and validation errors are close."],
  },
  correction: (action: string, applied: boolean) =>
    `Proposed correction: ${action} (${applied ? "applied" : "not applied yet"}).`,
  offline: "Could not reach the forecast service. Check your connection and try again.",
  server:
    "The forecast service is having trouble right now. Please try again in a moment, and contact TrackFlow Tech if it keeps happening.",
  unreadable:
    "The forecast service returned results this page cannot read. Please try again, and contact TrackFlow Tech if it keeps happening.",
  unavailable:
    "The forecast results are not available yet. TrackFlow Tech can produce them with scripts/train_sales_forecast.py.",
};

export default forecast;
