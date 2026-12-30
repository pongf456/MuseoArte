import type { RegistrarObra } from "../ports/in/registrar-obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { aObraResumenDTO, type ResultadoRegistroObra } from "./dto"
import { erroresValidacionObra, esquemaNuevaObra } from "./esquema-obra"
import {
  aDatosObra,
  erroresReferenciasObra,
} from "./validar-referencias-obra"

export interface DependenciasServicioRegistrarObra {
  repositorioObras: RepositorioObras
}

export class ServicioRegistrarObra implements RegistrarObra {
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarObra,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRegistroObra> {
    const entrada =
      typeof comando === "object" &&
      comando !== null &&
      (comando as { displayDate?: unknown }).displayDate == null
        ? { ...comando, displayDate: "" }
        : comando
    const parseo = esquemaNuevaObra.safeParse(entrada)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la obra.",
        errores: erroresValidacionObra(parseo.error),
      }
    }

    const datos = aDatosObra(parseo.data)
    const errores = await erroresReferenciasObra(
      this.dependencias.repositorioObras,
      datos,
    )
    if (errores) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la obra.",
        errores,
      }
    }

    const creada = await this.dependencias.repositorioObras.crear(datos)
    return { ok: true, obra: aObraResumenDTO(creada) }
  }
}
