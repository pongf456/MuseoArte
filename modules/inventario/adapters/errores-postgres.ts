// Los códigos vienen en el error o anidados en `cause` según el driver.
export function codigoErrorPostgres(
  error: unknown,
  profundidad = 0,
): string | undefined {
  if (profundidad > 3 || typeof error !== "object" || error === null) {
    return undefined
  }
  const codigo = (error as { code?: unknown }).code
  if (typeof codigo === "string") return codigo
  return codigoErrorPostgres(
    (error as { cause?: unknown }).cause,
    profundidad + 1,
  )
}
