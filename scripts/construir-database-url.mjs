#!/usr/bin/env node
// Construye DATABASE_URL con percent-encoding desde las variables POSTGRES_*.
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const VARIABLES_REQUERIDAS = [
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
  'POSTGRES_DB',
  'POSTGRES_HOST',
  'POSTGRES_PORT',
]

function codificarComponente(valor) {
  // encodeURIComponent deja sin codificar !'()*; RFC 3986 los exige percent-encoded.
  return encodeURIComponent(valor).replace(
    /[!'()*]/g,
    (caracter) => `%${caracter.charCodeAt(0).toString(16).toUpperCase()}`,
  )
}

export function construirDatabaseUrl(env = process.env) {
  const valores = {}
  for (const nombre of VARIABLES_REQUERIDAS) {
    const crudo = env[nombre]
    if (typeof crudo !== 'string' || crudo.trim().length === 0) {
      throw new Error(
        `Falta la variable de entorno ${nombre}: no se puede construir DATABASE_URL`,
      )
    }
    // La contraseña se conserva tal cual; espacios no se recortan.
    valores[nombre] = nombre === 'POSTGRES_PASSWORD' ? crudo : crudo.trim()
  }

  const { POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB, POSTGRES_HOST, POSTGRES_PORT } =
    valores
  return `postgres://${codificarComponente(POSTGRES_USER)}:${codificarComponente(POSTGRES_PASSWORD)}@${POSTGRES_HOST}:${POSTGRES_PORT}/${codificarComponente(POSTGRES_DB)}`
}

const esEjecucionDirecta =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (esEjecucionDirecta) {
  try {
    process.stdout.write(`${construirDatabaseUrl(process.env)}\n`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }
}
