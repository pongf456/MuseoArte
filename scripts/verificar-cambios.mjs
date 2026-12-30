#!/usr/bin/env node
// Verificación local acotada a los archivos cambiados respecto a HEAD.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const EXTENSIONES_CODIGO = new Set(['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.mts', '.cts'])

function separarNul(salida) {
  return salida.split('\0').filter(Boolean)
}

function ejecutarGit(raiz, argumentos) {
  const resultado = spawnSync('git', argumentos, { cwd: raiz, encoding: 'utf8' })
  if (resultado.error) throw resultado.error
  if (resultado.status !== 0) {
    throw new Error(`git ${argumentos.join(' ')} falló: ${resultado.stderr.trim()}`)
  }
  return resultado.stdout
}

export function obtenerArchivosCambiados(raiz = RAIZ) {
  const rastreados = separarNul(
    ejecutarGit(raiz, ['diff', '--name-only', '--diff-filter=ACMR', '-z', 'HEAD']),
  )
  const sinRastrear = separarNul(
    ejecutarGit(raiz, ['ls-files', '--others', '--exclude-standard', '-z']),
  )
  return [...new Set([...rastreados, ...sinRastrear])].sort()
}

export function filtrarArchivosCodigo(archivos) {
  return archivos
    .filter((archivo) => EXTENSIONES_CODIGO.has(path.extname(archivo)))
    .filter((archivo) => !archivo.startsWith('documentación/'))
}

function rutaBinario(raiz, paquete, nombreBin) {
  const directorio = path.join(raiz, 'node_modules', paquete)
  const pkg = JSON.parse(readFileSync(path.join(directorio, 'package.json'), 'utf8'))
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin[nombreBin]
  return path.join(directorio, bin)
}

function ejecutarBinario(raiz, paquete, nombreBin, argumentos) {
  const resultado = spawnSync(process.execPath, [rutaBinario(raiz, paquete, nombreBin), ...argumentos], {
    cwd: raiz,
    stdio: 'inherit',
  })
  if (resultado.error) throw resultado.error
  return resultado.status ?? 1
}

export function ejecutarPruebas(raiz = RAIZ) {
  const archivos = filtrarArchivosCodigo(obtenerArchivosCambiados(raiz))
  if (archivos.length === 0) {
    console.log('Sin archivos de código cambiados: no se ejecutan pruebas.')
    return 0
  }
  return ejecutarBinario(raiz, 'vitest', 'vitest', ['related', '--run', '--passWithNoTests', ...archivos])
}

export function ejecutarLint(raiz = RAIZ) {
  const archivos = filtrarArchivosCodigo(obtenerArchivosCambiados(raiz))
  if (archivos.length === 0) {
    console.log('Sin archivos de código cambiados: no se ejecuta ESLint.')
    return 0
  }
  return ejecutarBinario(raiz, 'eslint', 'eslint', [
    '--cache',
    '--cache-location',
    'node_modules/.cache/eslint/',
    '--no-warn-ignored',
    ...archivos,
  ])
}

const esEjecucionDirecta =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (esEjecucionDirecta) {
  const modos = { pruebas: ejecutarPruebas, lint: ejecutarLint }
  const modo = process.argv[2]
  if (!modos[modo]) {
    console.error('Uso: node scripts/verificar-cambios.mjs <pruebas|lint>')
    process.exit(1)
  }
  try {
    process.exit(modos[modo]())
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  }
}
