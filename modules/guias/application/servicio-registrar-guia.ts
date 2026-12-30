import {
  evaluarElegibilidadUsuario,
  MENSAJE_USUARIO_NO_EXISTE,
  normalizarDatosGuia,
} from "../domain/guia"
import type { RegistrarGuia } from "../ports/in/registrar-guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import {
  aGuiaDTO,
  type ErroresValidacionGuia,
  type ResultadoRegistroGuia,
} from "./dto"
import { esquemaRegistroGuia } from "./esquema-registro-guia"

export interface DependenciasServicioRegistrarGuia {
  repositorioGuias: RepositorioGuias
}

export class ServicioRegistrarGuia implements RegistrarGuia {
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarGuia,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRegistroGuia> {
    const parseo = esquemaRegistroGuia.safeParse(comando)
    if (!parseo.success) {
      const errores: ErroresValidacionGuia = {}
      for (const issue of parseo.error.issues) {
        const campo = issue.path[0]
        if (campo === "userId" && !errores.userId) {
          errores.userId = issue.message
        }
        if (campo === "names" && !errores.names) {
          errores.names = issue.message
        }
        if (campo === "surnames" && !errores.surnames) {
          errores.surnames = issue.message
        }
      }
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos del guía.",
        errores,
      }
    }

    let datos
    try {
      datos = normalizarDatosGuia(parseo.data)
    } catch (error) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje:
          error instanceof Error ? error.message : "Los datos no son válidos.",
        errores: {},
      }
    }

    const repositorio = this.dependencias.repositorioGuias
    const usuario = await repositorio.obtenerUsuario(datos.userId)
    if (!usuario) {
      return {
        ok: false,
        codigo: "usuario_no_existe",
        mensaje: MENSAJE_USUARIO_NO_EXISTE,
      }
    }

    const elegibilidad = evaluarElegibilidadUsuario(usuario)
    if (!elegibilidad.elegible) {
      return {
        ok: false,
        codigo: usuario.activo ? "usuario_ya_es_guia" : "usuario_inactivo",
        mensaje: elegibilidad.mensaje,
      }
    }

    const creado = await repositorio.crear(datos)
    return {
      ok: true,
      guia: aGuiaDTO({
        ...creado,
        usuarioEmail: usuario.email,
        usuarioNombre: usuario.fullName,
        idiomas: [],
      }),
    }
  }
}
