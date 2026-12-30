import { describe, expect, it } from 'vitest'
import { construirDatabaseUrl } from './construir-database-url.mjs'

const BASE = {
  POSTGRES_USER: 'museoarte',
  POSTGRES_PASSWORD: 'claveSegura123',
  POSTGRES_DB: 'museoarte',
  POSTGRES_HOST: 'db',
  POSTGRES_PORT: '5432',
}

describe('construirDatabaseUrl', () => {
  it('percent-encodea caracteres reservados de la contraseña', () => {
    expect(
      construirDatabaseUrl({ ...BASE, POSTGRES_PASSWORD: 'T+3#x))1v8@d' }),
    ).toBe('postgres://museoarte:T%2B3%23x%29%291v8%40d@db:5432/museoarte')
  })

  it('percent-encodea barra y dos puntos en la contraseña', () => {
    expect(
      construirDatabaseUrl({ ...BASE, POSTGRES_PASSWORD: 'a/b:c' }),
    ).toBe('postgres://museoarte:a%2Fb%3Ac@db:5432/museoarte')
  })

  it('deja intacta una contraseña sin caracteres especiales', () => {
    expect(construirDatabaseUrl(BASE)).toBe(
      'postgres://museoarte:claveSegura123@db:5432/museoarte',
    )
  })

  it('codifica usuario y nombre de base', () => {
    expect(
      construirDatabaseUrl({
        ...BASE,
        POSTGRES_USER: 'usuario@museo',
        POSTGRES_DB: 'base de datos',
      }),
    ).toBe(
      'postgres://usuario%40museo:claveSegura123@db:5432/base%20de%20datos',
    )
  })

  it('falla con mensaje claro si falta una pieza obligatoria', () => {
    for (const nombre of Object.keys(BASE)) {
      const env = { ...BASE }
      delete env[nombre]
      expect(() => construirDatabaseUrl(env)).toThrow(
        new RegExp(`Falta la variable de entorno ${nombre}`),
      )
    }
    expect(() =>
      construirDatabaseUrl({ ...BASE, POSTGRES_PASSWORD: '   ' }),
    ).toThrow(/POSTGRES_PASSWORD/)
  })
})
