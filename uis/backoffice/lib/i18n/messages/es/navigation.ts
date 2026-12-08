import type en from "../en/navigation";

type Copy<T> = { [Key in keyof T]: readonly [label: string, description: string] };

const navigation: { sections: Copy<typeof en.sections>; links: Copy<typeof en.links> } = {
  sections: {
    operations: [
      "Operaciones",
      "Existencias, órdenes, proveedores y alertas de los almacenes de Monterrey y Zaragoza.",
    ],
    incidents: [
      "Incidencias y atención",
      "Incidencias de todas las sucursales, exportaciones de asistencia y el asistente.",
    ],
    commercial: ["Comercial", "Propuestas para clientes y previsión de ingresos."],
    insights: ["Análisis", "Indicadores de dirección, telemetría y comportamiento del asistente con IA."],
    admin: ["Administración", "Cuentas y permisos."],
  },
  links: {
    "/backoffice/inventory/products": ["Productos", "Existencias por SKU y almacén, y registro de productos."],
    "/backoffice/inventory/orders": ["Órdenes", "Todos los movimientos de entrada y salida."],
    "/backoffice/inventory/orders/inbound": ["Orden de entrada", "Recibe existencias en un almacén."],
    "/backoffice/inventory/orders/outbound": ["Orden de salida", "Envía existencias desde un almacén."],
    "/suppliers": ["Proveedores", "Transportistas, proveedores, tarifas y estados."],
    "/operations": ["Alertas", "Actividades previstas que no ocurrieron a tiempo."],
    "/incidents": ["Incidencias", "Todas las incidencias, sus estados y el panel de resumen."],
    "/incidents/new": ["Registra una incidencia", "Registra una incidencia de cualquier sucursal."],
    "/incidents/analysis": [
      "Analiza un CSV de asistencia",
      "Valida una exportación de asistencia y descarga sus métricas.",
    ],
    "/knowledge": ["Tracky", "Habla con Tracky sobre políticas, incidencias y existencias."],
    "/rfp": [
      "Solicitudes de propuesta",
      "Solicitudes de clientes, resúmenes por departamento, borradores y aprobaciones.",
    ],
    "/forecast": ["Previsión de ventas", "Previsión mensual de ingresos y calidad del ajuste del modelo."],
    "/reporting": ["Informe semanal", "Indicadores semanales por almacén y cliente, y recálculo de cifras."],
    "/telemetry-report": ["Informe de telemetría", "Uso y rendimiento de la plataforma durante un periodo."],
    "/agent-insights": ["Análisis del asistente", "Activación de controles, memoria guardada y trazas de ejecución."],
    "/admin/users": ["Usuarios y roles", "Todas las cuentas, sus roles y si están activas."],
    "/account/profile": ["Perfil", "Tu nombre y datos de contacto."],
    "/account/change-password": ["Cambia tu contraseña", "Elige una nueva contraseña para esta cuenta."],
  },
};

export default navigation;
