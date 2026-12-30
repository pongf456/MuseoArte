import type { Metadata } from "next";
import { ConsultaBoleto } from "@/components/portal/consulta-boletos/consulta-boleto";
import {
  cancelarReservaVisitanteAction,
  consultarBoletoVisitanteAction,
} from "./actions";

export const metadata: Metadata = {
  title: "Consultar reserva o boleto",
};

export default function ConsultarReservaPage() {
  return (
    <section
      aria-labelledby="consultar-reserva"
      className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-2 print:hidden">
        <h1
          id="consultar-reserva"
          className="font-heading text-4xl font-semibold sm:text-5xl"
        >
          Consultar reserva o boleto
        </h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground">
          Consulta el detalle de tu boleto o de tu visita guiada con el ID y
          los datos del visitante, o pegando el serial firmado de tu código QR.
        </p>
      </div>
      <ConsultaBoleto
        accionConsultar={consultarBoletoVisitanteAction}
        accionCancelar={cancelarReservaVisitanteAction}
      />
    </section>
  );
}
