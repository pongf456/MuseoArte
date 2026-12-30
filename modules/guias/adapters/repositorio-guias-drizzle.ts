import { and, asc, eq, inArray, isNull } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import {
  guides,
  guidesLanguages,
  languages,
  users,
} from "@/database/schema"
import type {
  DatosGuia,
  EstadoUsuarioGuia,
  Guia,
  GuiaDetalle,
  Idioma,
  UsuarioCandidato,
} from "../domain/guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"

function crearDb() {
  const databaseUrl = process.env.DATABASE_URL?.trim()
  if (!databaseUrl) {
    throw new Error(
      "Falta la variable de entorno DATABASE_URL: no se puede consultar la base de datos",
    )
  }
  return drizzle(databaseUrl)
}

type ClienteDb = ReturnType<typeof crearDb>

let cliente: ClienteDb | null = null

function obtenerDb(): ClienteDb {
  if (!cliente) cliente = crearDb()
  return cliente
}

const columnasGuia = {
  id: guides.id,
  userId: guides.userId,
  names: guides.names,
  surnames: guides.surnames,
}

const columnasGuiaDetalle = {
  ...columnasGuia,
  usuarioEmail: users.email,
  usuarioNombre: users.fullName,
}

async function listarIdiomasDeGuias(
  guideIds: number[],
): Promise<Map<number, Idioma[]>> {
  const porGuia = new Map<number, Idioma[]>()
  if (guideIds.length === 0) return porGuia

  const filas = await obtenerDb()
    .select({
      guideId: guidesLanguages.guideId,
      id: languages.id,
      tag: languages.tag,
    })
    .from(guidesLanguages)
    .innerJoin(languages, eq(guidesLanguages.languageId, languages.id))
    .where(inArray(guidesLanguages.guideId, guideIds))
    .orderBy(asc(languages.tag), asc(languages.id))

  for (const fila of filas) {
    const lista = porGuia.get(fila.guideId) ?? []
    lista.push({ id: fila.id, tag: fila.tag })
    porGuia.set(fila.guideId, lista)
  }
  return porGuia
}

export class RepositorioGuiasDrizzle implements RepositorioGuias {
  async listarDetalladas(): Promise<GuiaDetalle[]> {
    const filas = await obtenerDb()
      .select(columnasGuiaDetalle)
      .from(guides)
      .innerJoin(users, eq(guides.userId, users.id))
      .orderBy(asc(guides.surnames), asc(guides.names), asc(guides.id))

    const idiomasPorGuia = await listarIdiomasDeGuias(
      filas.map((fila) => fila.id),
    )
    return filas.map((fila) => ({
      ...fila,
      idiomas: idiomasPorGuia.get(fila.id) ?? [],
    }))
  }

  async listarUsuariosCandidatos(): Promise<UsuarioCandidato[]> {
    return obtenerDb()
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
      })
      .from(users)
      .leftJoin(guides, eq(guides.userId, users.id))
      .where(and(eq(users.isActive, true), isNull(guides.id)))
      .orderBy(asc(users.fullName), asc(users.email))
  }

  async listarIdiomas(): Promise<Idioma[]> {
    return obtenerDb()
      .select({ id: languages.id, tag: languages.tag })
      .from(languages)
      .orderBy(asc(languages.tag), asc(languages.id))
  }

  async obtenerUsuario(id: number): Promise<EstadoUsuarioGuia | null> {
    const [fila] = await obtenerDb()
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        isActive: users.isActive,
        guideId: guides.id,
      })
      .from(users)
      .leftJoin(guides, eq(guides.userId, users.id))
      .where(eq(users.id, id))
      .limit(1)
    if (!fila) return null
    return {
      id: fila.id,
      email: fila.email,
      fullName: fila.fullName,
      activo: fila.isActive,
      yaEsGuia: fila.guideId !== null,
    }
  }

  async crear(datos: DatosGuia): Promise<Guia> {
    const [fila] = await obtenerDb()
      .insert(guides)
      .values({
        userId: datos.userId,
        names: datos.names,
        surnames: datos.surnames,
      })
      .returning(columnasGuia)
    if (!fila) {
      throw new Error("No se pudo registrar el guía en la base de datos")
    }
    return fila
  }

  async obtenerDetalle(id: number): Promise<GuiaDetalle | null> {
    const [fila] = await obtenerDb()
      .select(columnasGuiaDetalle)
      .from(guides)
      .innerJoin(users, eq(guides.userId, users.id))
      .where(eq(guides.id, id))
      .limit(1)
    if (!fila) return null
    const idiomas = await obtenerDb()
      .select({ id: languages.id, tag: languages.tag })
      .from(guidesLanguages)
      .innerJoin(languages, eq(guidesLanguages.languageId, languages.id))
      .where(eq(guidesLanguages.guideId, id))
      .orderBy(asc(languages.tag), asc(languages.id))
    return { ...fila, idiomas }
  }

  async obtenerDetallePorUsuario(userId: number): Promise<GuiaDetalle | null> {
    const [fila] = await obtenerDb()
      .select({ id: guides.id })
      .from(guides)
      .where(eq(guides.userId, userId))
      .limit(1)
    if (!fila) return null
    return this.obtenerDetalle(fila.id)
  }

  async asignarIdiomas(guideId: number, languageIds: number[]): Promise<void> {
    if (languageIds.length === 0) return
    await obtenerDb()
      .insert(guidesLanguages)
      .values(languageIds.map((languageId) => ({ guideId, languageId })))
      .onConflictDoNothing()
  }

  async quitarIdioma(guideId: number, languageId: number): Promise<boolean> {
    const eliminadas = await obtenerDb()
      .delete(guidesLanguages)
      .where(
        and(
          eq(guidesLanguages.guideId, guideId),
          eq(guidesLanguages.languageId, languageId),
        ),
      )
      .returning({ guideId: guidesLanguages.guideId })
    return eliminadas.length > 0
  }
}
