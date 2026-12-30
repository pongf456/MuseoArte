import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  ejecutarLint,
  ejecutarPruebas,
  filtrarArchivosCodigo,
  obtenerArchivosCambiados,
} from './verificar-cambios.mjs'

const git = (raiz, ...argumentos) =>
  execFileSync('git', ['-c', 'user.email=test@test', '-c', 'user.name=test', ...argumentos], {
    cwd: raiz,
    encoding: 'utf8',
  })

function crearRepositorio() {
  const raiz = mkdtempSync(path.join(os.tmpdir(), 'cambios-'))
  git(raiz, 'init', '-q', '-b', 'main')
  writeFileSync(path.join(raiz, '.gitignore'), 'ignorado.txt\n')
  writeFileSync(path.join(raiz, 'borrado.ts'), 'export const viejo = 1\n')
  writeFileSync(path.join(raiz, 'base.ts'), 'export const base = 1\n')
  git(raiz, 'add', '.')
  git(raiz, 'commit', '-m', 'inicial')
  return raiz
}

describe('obtenerArchivosCambiados', () => {
  it('incluye modificados, staged, renombrados y sin rastrear; excluye borrados e ignorados', () => {
    const raiz = crearRepositorio()
    try {
      writeFileSync(path.join(raiz, 'base.ts'), 'export const base = 2\n')
      writeFileSync(path.join(raiz, 'nuevo preparado.ts'), 'export const nuevo = 1\n')
      git(raiz, 'add', 'nuevo preparado.ts')
      git(raiz, 'mv', 'borrado.ts', 'renombrado.ts')
      mkdirSync(path.join(raiz, 'carpeta con espacios'))
      writeFileSync(path.join(raiz, 'carpeta con espacios', 'canción.ts'), 'export const x = 1\n')
      writeFileSync(path.join(raiz, 'ignorado.txt'), 'no cuenta\n')

      expect(obtenerArchivosCambiados(raiz)).toEqual([
        'base.ts',
        'carpeta con espacios/canción.ts',
        'nuevo preparado.ts',
        'renombrado.ts',
      ])
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })

  it('devuelve lista vacía sin cambios', () => {
    const raiz = crearRepositorio()
    try {
      expect(obtenerArchivosCambiados(raiz)).toEqual([])
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })
})

describe('filtrarArchivosCodigo', () => {
  it('deja solo extensiones de código y excluye documentación', () => {
    expect(
      filtrarArchivosCodigo([
        'app/page.tsx',
        'scripts/verificar-cambios.mjs',
        'package.json',
        'lib/constantes.json',
        'documentación/nota.ts',
        'README.md',
        'eslint.config.mjs',
        'database/schema.sql',
      ]),
    ).toEqual(['app/page.tsx', 'scripts/verificar-cambios.mjs', 'eslint.config.mjs'])
  })
})

describe('modos sin archivos aplicables', () => {
  it('terminan con éxito cuando no hay cambios o solo hay documentación', () => {
    const raiz = crearRepositorio()
    try {
      expect(ejecutarPruebas(raiz)).toBe(0)
      mkdirSync(path.join(raiz, 'documentación'))
      writeFileSync(path.join(raiz, 'documentación', 'nota.md'), '# nota\n')
      expect(ejecutarLint(raiz)).toBe(0)
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })
})
