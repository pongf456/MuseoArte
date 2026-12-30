import type {
  ItemPrestamoPendienteDTO,
  ResultadoGestionItemPrestamo,
  ResultadoRegistroTransitoItemPrestamo,
} from "../application/dto"
import { ServicioConsultarItemsPendientesTransito } from "../application/servicio-consultar-items-pendientes-transito"
import { ServicioGestionarItemPrestamo } from "../application/servicio-gestionar-item-prestamo"
import { ServicioRegistrarTransitoItemPrestamo } from "../application/servicio-registrar-transito-item-prestamo"
import type { RepositorioPrestamos } from "../ports/out/repositorio-prestamos"
import { RepositorioPrestamosDrizzle } from "./repositorio-prestamos-drizzle"

const repositorioPrestamos: RepositorioPrestamos =
  new RepositorioPrestamosDrizzle()

export function consultarItemsPendientesTransito(): Promise<
  ItemPrestamoPendienteDTO[]
> {
  return new ServicioConsultarItemsPendientesTransito({
    repositorioPrestamos,
  }).ejecutar()
}

export function registrarTransitoItemPrestamo(
  comando: unknown,
): Promise<ResultadoRegistroTransitoItemPrestamo> {
  return new ServicioRegistrarTransitoItemPrestamo({
    repositorioPrestamos,
  }).ejecutar(comando)
}

export function gestionarItemPrestamo(
  comando: unknown,
): Promise<ResultadoGestionItemPrestamo> {
  return new ServicioGestionarItemPrestamo({
    repositorioPrestamos,
  }).ejecutar(comando)
}
