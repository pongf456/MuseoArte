import type { Metadata } from "next";
import { ValidadorBoleto } from "@/components/admin/validar/validador-boleto";
import { RequerirRol } from "@/components/admin/requerir-rol";
import { validarBoletoAction } from "./actions";

export const metadata: Metadata = {
  title: "Validar boleto",
};

export default function ValidarBoletoPage() {
  return (
    <RequerirRol roles={["operator"]}>
      <section
        aria-labelledby="validar-boleto-title"
        className="flex max-w-6xl flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <h1
            id="validar-boleto-title"
            className="font-heading text-3xl font-semibold"
          >
            Validar boleto
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Valida la autenticidad de un boleto escaneando su código QR o
            ingresando el ID y los datos del visitante. La validación no
            modifica el boleto ni consume la entrada.
          </p>
        </header>
        <ValidadorBoleto accionValidar={validarBoletoAction} />
      </section>
    </RequerirRol>
  );
}
