const forecast = {
  intro: (training?: string, test?: string) =>
    `Previsión de ingresos mensuales. El modelo aprendió de ${training ?? "los años de entrenamiento"} y generó una previsión mes a mes para ${test ?? "los años de prueba"}, sin conocer esos ingresos. Así, la comparación con los ingresos reales es independiente.`,
  coverage: (percent: string) => `El ${percent} de los meses de prueba quedó dentro del intervalo del 80 %.`,
  mean: (amount: string) => `Media mensual: ${amount}.`,
  caption: "Previsión mensual, intervalo, ingresos reales y referencia",
  columns: ["Mes", "Previsión", "Límite inferior", "Límite superior", "Real", "Referencia estacional"],
  comparison: "La referencia estacional repite el dato del mismo mes del año anterior.",
  chart: (start: string, end: string) =>
    `Previsión de ingresos mensuales frente a ingresos reales, de ${start} a ${end}. Usa las flechas izquierda y derecha para consultar cada mes. La tabla contiene todos los valores.`,
  band: "Intervalo del 80 %",
  notYet: "aún no disponible",
  metrics: {
    rmse_eur: ["RMSE", "error típico; los errores grandes pesan más"],
    rmse_pct_of_mean: ["RMSE, % de la media mensual", "el mismo error, en términos relativos"],
    mae_eur: ["MAE", "error absoluto medio"],
    mape_pct: ["MAPE", "error porcentual medio"],
    r2: ["R² (puntuación K2)", "proporción de la variación explicada; 1 es el máximo"],
    gini: ["Gini normalizado", "calidad de la clasificación de los meses; 1 es el máximo"],
  },
  diagnosis: {
    overfitting: [
      "sobreajuste",
      "El modelo se ajusta mucho mejor a los meses de entrenamiento que a los meses que no conoce.",
    ],
    underfitting: ["subajuste", "El modelo no capta los patrones ni siquiera en los meses de entrenamiento."],
    good_fit: ["buen ajuste", "Los errores de entrenamiento y validación son parecidos."],
  },
  correction: (action: string, applied: boolean) =>
    `Corrección propuesta: ${action} (${applied ? "aplicada" : "aún no aplicada"}).`,
  offline: "No se pudo conectar con el servicio de previsión. Revisa tu conexión e inténtalo de nuevo.",
  server:
    "El servicio de previsión no está disponible en este momento. Inténtalo de nuevo y contacta con TrackFlow Tech si el problema persiste.",
  unreadable:
    "El servicio de previsión devolvió resultados ilegibles. Inténtalo de nuevo y contacta con TrackFlow Tech si el problema persiste.",
  unavailable:
    "Los resultados de la previsión aún no están disponibles. TrackFlow Tech puede generarlos con scripts/train_sales_forecast.py.",
};

export default forecast;
