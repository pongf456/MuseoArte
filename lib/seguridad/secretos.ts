// Validación compartida de secretos y contraseñas leídos de variables de entorno.

const PREFIJO_PLACEHOLDER =
  /^(cambia|cambiar|change|changeme|secret|secreto|password|contraseña|contrasena|placeholder|ejemplo|example|your[_-]|tu[_-])/i

const PLACEHOLDERS_CONOCIDOS = new Set([
  "secret",
  "secreto",
  "changeme",
  "change-me",
  "change_me",
  "password",
  "contrasena",
  "contraseña",
  "123456",
  "12345678",
  "admin",
  "demo",
  "cambia_esta_clave",
  "cambia_esta_clave_admin",
  "cambia_esta_clave_demo",
  "cambia_esta_clave_de_firma_boleto",
  "cambia_esta_clave_de_sesion",
])

function esPlaceholder(valor: string): boolean {
  const normalizado = valor.trim().toLowerCase()
  return (
    PLACEHOLDERS_CONOCIDOS.has(normalizado) ||
    PREFIJO_PLACEHOLDER.test(normalizado)
  )
}

function tieneRepeticionTrivial(valor: string): boolean {
  return new Set(valor).size <= 2
}

export function validarVariableRequerida(
  valor: string | undefined,
  variable: string,
): string {
  const recortado = valor?.trim() ?? ""
  if (recortado.length === 0) {
    throw new Error(`Falta la variable de entorno ${variable}: no puede estar vacía`)
  }
  return valor!
}

export function validarSecreto(
  valor: string | undefined,
  variable: string,
  minLongitud = 32,
): string {
  const recortado = valor?.trim() ?? ""
  if (recortado.length === 0) {
    throw new Error(
      `Falta la variable de entorno ${variable}: no puede estar vacía. Genera un valor con: openssl rand -base64 48`,
    )
  }
  if (esPlaceholder(recortado)) {
    throw new Error(
      `${variable} usa un valor placeholder conocido: cámbialo por un secreto real. Genera un valor con: openssl rand -base64 48`,
    )
  }
  if (tieneRepeticionTrivial(recortado)) {
    throw new Error(
      `${variable} tiene un patrón repetitivo trivial: cámbialo por un secreto aleatorio. Genera un valor con: openssl rand -base64 48`,
    )
  }
  if (recortado.length < minLongitud) {
    throw new Error(
      `${variable} es demasiado corto (mínimo ${minLongitud} caracteres). Genera un valor con: openssl rand -base64 48`,
    )
  }
  return valor!
}
