// Valida al arrancar el servidor que exista el secreto de firma de seriales.
// Se omite durante `next build` para no romper la compilación sin variables de entorno.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const { validarSecretoFirmaSerial } = await import(
    "./modules/ventas/adapters/firmador-hmac"
  );
  validarSecretoFirmaSerial();
}
