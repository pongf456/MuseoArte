import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"

function InfoMuseo() {
  const { textoInstitucional } = INFORMACION_MUSEO

  return (
    <section
      aria-labelledby="sobre-el-museo"
      className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-10">
        <h2
          id="sobre-el-museo"
          className="font-heading text-3xl font-semibold sm:text-4xl"
        >
          Sobre el museo
        </h2>
        <div className="flex flex-col gap-4 text-base leading-7 text-muted-foreground">
          {textoInstitucional.map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </div>
      </div>
    </section>
  )
}

export { InfoMuseo }
