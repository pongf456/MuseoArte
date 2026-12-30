 # Planteamiento del problema
==🔴Sistema de gestión para Museos y Galerías de Arte ("MuseoArte")==

El museo "MuseoArte" requiere un sistema para administrar su patrimonio cultural y la atención al público. Se debe mantener un inventario detallado de las obras de arte (pinturas, esculturas, fotografías), registrando su **autor**, **corriente artística**, **año**, **valor asegurado**, **estado de conservación**  y **sala de exhibición o bóveda donde se encuentra**.

El museo organiza **exposiciones temporales** que agrupan **obras propias** y **obras prestadas** por otros museos mediante **convenios temporales**. Para los **visitantes**, el sistema gestiona la **venta de entradas** en **taquilla** o **web** (**general**, **estudiante**, **tercera edad**) y la **reserva** de **visitas guiadas** con **guías especializados** en idiomas específicos.

# Roadmap
## Fase 1: Modelado del negocio
- [x] Realizar el Diagrama de casos de uso del negocio.
- [x] Realizar los Diagramas de actividad del negocio asociados a cada caso de uso
- [x] Realizar los diagramas de Objeto del negocio asociado a los diagramas de actividad
## Fase 2: Diseño de la base de datos
- [x] Identificar las entidades, atributos y clave primaria
- [x] Establecer la cardinalidad entre las entidades
- [x] Realizar el diagrama Entidad Relación
- [x] Identificar las claves foráneas y nuevas relaciones generadas
- [x] Representar en forma de tablas el resultado obtenido (usaré ERD Crow's foot)
- [x] Realizar el diccionario de datos
- [x] Implementar el SGDB en PostgreSQL *(esquema definido en `database/schema.sql`; inicializado en el Sprint 0 de la fase 5 con Drizzle ORM y Docker Compose)*
- [x] Llenar la tabla con datos para luego ser visualizados (seeding) *(completado en el Sprint 0 de la fase 5 con Drizzle ORM y seed idempotente)*
- [x] Realizar el diagrama de DB usando Graphical Query Builder *(no se utilizará esta herramienta)*
- [x] Generar los scripts de la base de datos
- [x] Describir el plan de mantenimiento y respaldo de la DB
## Fase 3: Modelado del sistema
- [x] Realizar el diagrama de casos de uso del sistema
- [x] Realizar el diagrama de secuencia
- [x] Realizar el diagrama de actividad del sistema
- [x] Realizar el diagrama de clases del sistema
## Fase 4: Diseño de las interfaces de usuario
- [x] Diseñar las interfaces de usuario del sistema
- [x] Desarrollar las interfaces que le permitan interactuar con el sistema, usando los resultados de la fase II y la fase III, permitiendo la inserción, modificación, eliminación, consultas.
# Fase 5 (extendida): Desarrollo del sistema
- [ ] Desarrollar el sistema (aplicando principios de TDD, patrones de diseño, arquitecturas clean, etc)
- [ ] Sacar el sistema a producción (lo que sería la prueba, para que el profesor pueda evaluar la funcionalidad del sistema)
# Notas
- Se utilizará Scrum como metodología de desarrollo de software, cabe recalcar que apoyado con el uso de la inteligencia artificial y harness de IA propios y que solo seré yo en el equipo, solo se utilizarán ciertas partes de la metodología, como el **product backlog**, las **user history**, **MoSCoW**, y la organización base del scrum.
- Como mencionaba en el punto anterior, para el desarrollo real de la aplicación utilizaré un equipo de agentes de IA (un harness de IA), que se encargarán del desarrollo directo y concreto del sistema, con el fin de presentar algo funcional y util. Para eso desarrollaré el harness, cabe recalcar que el desarrollo del harness de IA es una ingeniería propia, ya que el objetivo es tener un conjunto de inteligencias artificiales trabajando en conjunto para completar una tarea.
- La fase 5 tiene ciertas cosas que se irán desarrollando en paralelo con otras fases