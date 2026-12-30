// Valida al arrancar el servidor que existan los secretos de firma.
// Se omite durante `next build` para no romper la compilación sin variables de entorno.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const { validarDatabaseUrl, validarVariableRequerida } = await import(
    "./lib/seguridad/secretos"
  );
  validarDatabaseUrl(
    validarVariableRequerida(process.env.DATABASE_URL, "DATABASE_URL"),
  );

  const { validarSecretoFirmaSerial } = await import(
    "./modules/ventas/adapters/firmador-hmac"
  );
  validarSecretoFirmaSerial();

  const { validarSecretoSesion } = await import(
    "./modules/identidad/adapters/token-sesion"
  );
  validarSecretoSesion();
}
