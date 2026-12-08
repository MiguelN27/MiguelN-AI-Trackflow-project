import type { Locale } from "./config";

const spanish: ReadonlyMap<string, string> = new Map([
  ["Incorrect email or password", "El correo o la contraseña no son correctos."],
  ["Inactive user account", "La cuenta está desactivada."],
  ["Current password is incorrect", "La contraseña actual no es correcta."],
  ["You can only act on your own account", "Solo puedes realizar esta acción en tu cuenta."],
  ["No profile is linked to this account", "No hay ningún perfil vinculado a esta cuenta."],
  ["An account with this email address already exists.", "Ya existe una cuenta con este correo electrónico."],
  ["This password reset link is invalid or has expired.", "El enlace de restablecimiento no es válido o ha caducado."],
  ["Email is required.", "Escribe tu correo electrónico."],
  ["Full name is required.", "Escribe el nombre completo."],
  ["Position is required.", "Indica el puesto."],
  ["Status is required.", "Indica el estado."],
  ["Stage is required.", "Indica la etapa."],
  ["Enter a valid email address.", "Escribe un correo electrónico válido."],
  ["Password is required.", "Escribe tu contraseña."],
  ["Confirm your password.", "Confirma tu contraseña."],
  ["Passwords do not match.", "Las contraseñas no coinciden."],
  ["New password is required.", "Escribe una nueva contraseña."],
  ["Confirm your new password.", "Confirma tu nueva contraseña."],
  ["Your current password is required.", "Escribe tu contraseña actual."],
  ["Your session has expired. Please sign in again.", "Tu sesión ha caducado. Vuelve a iniciar sesión."],
  ["Your session has expired. Sign in again.", "Tu sesión ha caducado. Vuelve a iniciar sesión."],
  [
    "Could not reach TrackFlow. Check your connection and try again.",
    "No se pudo conectar con TrackFlow. Comprueba tu conexión e inténtalo de nuevo.",
  ],
  [
    "TrackFlow is having trouble right now. Please try again in a moment, and contact TrackFlow Tech if it keeps happening.",
    "TrackFlow no está disponible en este momento. Inténtalo de nuevo en unos minutos y contacta con TrackFlow Tech si el problema persiste.",
  ],
  [
    "Something went wrong on our side. Please try again, and contact TrackFlow Tech if the problem continues.",
    "Algo salió mal. Inténtalo de nuevo y contacta con TrackFlow Tech si el problema persiste.",
  ],
  ["Field required", "Este campo es obligatorio."],
  ["Input should be a valid number", "Escribe un número válido."],
  ["Input should be a valid integer", "Escribe un número entero válido."],
  ["Input should be a valid string", "Escribe un texto válido."],
]);

const patterns: readonly [RegExp, (arg: string) => string][] = [
  [/^Password must be at least (\d+) characters\.$/, (n) => `La contraseña debe tener al menos ${n} caracteres.`],
  [
    /^(?:Name|Phone|Address) must be (\d+) characters or fewer\.$/,
    (n) => `Este campo admite como máximo ${n} caracteres.`,
  ],
  [/^String should have at least (\d+) characters?$/, (n) => `Escribe al menos ${n} caracteres.`],
  [/^String should have at most (\d+) characters?$/, (n) => `Escribe como máximo ${n} caracteres.`],
  [/^User ([\w-]+) not found$/, (id) => `No se encontró el usuario ${id}.`],
  [/^Supplier ([\w-]+) not found$/, (id) => `No se encontró el proveedor ${id}.`],
];

/** Call only after the usual error filtering; unknown messages stay as received. */
export function localizeApiMessage(message: string, locale: Locale = "en"): string {
  if (locale !== "es") return message;
  const exact = spanish.get(message);
  if (exact !== undefined) return exact;
  for (const [pattern, format] of patterns) {
    const match = message.match(pattern);
    if (match) return format(match[1]);
  }
  return message;
}
