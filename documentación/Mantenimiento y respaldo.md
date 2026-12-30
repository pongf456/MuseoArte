# Plan de mantenimiento y respaldo de la base de datos

**Sistema:** MuseoArte  
**Motor:** PostgreSQL  
**Base de datos:** `museoarte`

## 1. Objetivo

Definir las actividades periódicas de mantenimiento y respaldo que garanticen la integridad, disponibilidad y recuperación de la información de la base de datos de MuseoArte ante fallos, errores humanos o pérdida de datos. El esquema actual consta de 17 tablas, incluidas las tablas de autenticación y roles (`roles`, `users`, `users_roles`) y la relación `guides.user_id`.

## 2. Mantenimiento preventivo

| Actividad | Frecuencia | Descripción |
|---|---|---|
| Revisión de logs del servidor | Semanal | Revisar errores, advertencias y fallos de conexión en el registro de PostgreSQL. |
| `VACUUM (ANALYZE)` | Semanal | Recuperar espacio de filas eliminadas y actualizar estadísticas del optimizador. PostgreSQL tiene `autovacuum` activo por defecto, pero se recomienda una ejecución supervisada. |
| Revisión de espacio en disco | Semanal | Verificar el crecimiento de la base, de los índices y del directorio de respaldos. |
| Verificación de integridad | Mensual | Ejecutar consultas de control y revisar que se cumplan las restricciones, claves foráneas y secuencias. |
| Revisión de índices | Trimestral | Identificar índices sin uso o consultas lentas y ajustar según las necesidades del sistema. |
| Actualización de PostgreSQL | Según disponibilidad | Aplicar actualizaciones menores de seguridad y estabilidad en la ventana de mantenimiento. |

Comandos de referencia:

```sql
VACUUM (ANALYZE);
```

## 3. Respaldo (backup)

### Estrategia

Se realizará un respaldo lógico completo con `pg_dump` en formato personalizado (`-Fc`), que permite comprimir el resultado y restaurarlo de forma selectiva con `pg_restore`.

| Tipo de respaldo | Frecuencia | Retención |
|---|---|---|
| Respaldo completo diario | Todos los días al cierre de operaciones (23:00) | 30 días |
| Copia mensual del respaldo | Primer día de cada mes | 12 meses |
| Respaldo antes de cambios estructurales | Manual, antes de cada migración o actualización mayor | Se conserva hasta validar el cambio |

La copia mensual y el respaldo previo a cambios se almacenan en un directorio o medio distinto al del servidor de producción.
El respaldo incluye todas las tablas, incluidas `roles`, `users` y `users_roles`; los hashes de contraseña quedan dentro del respaldo y deben protegerse con la misma confidencialidad que la base de datos.
### Recomendaciones:

- Almacenar las credenciales en un archivo `.pgpass` o en variables de entorno, no en el script.
- Verificar que el archivo de respaldo se haya generado y tenga un tamaño mayor que cero.
- Restringir los permisos del directorio de respaldos a los usuarios autorizados.
- No incluir contraseñas en texto plano en scripts, respaldos ni documentación; los hashes de `users.password_hash` nunca deben exponerse fuera del entorno seguro.
- Mantener `roles` cargado mediante `database/seed.sql` y no modificar el catálogo fijo de roles sin actualizar el esquema y la documentación.

## 4. Restauración

Procedimiento general:

1. Detener la aplicación o impedir nuevas conexiones a la base de datos durante la restauración.
2. Crear una base de datos vacía para la restauración, por ejemplo `museoarte_restore`.
3. Restaurar el archivo con `pg_restore`.
4. Verificar la integridad de los datos (conteos, claves foráneas, secuencias).
5. Verificar que el catálogo `roles` esté presente con los cuatro roles (`operator`, `curator`, `inventory_manager`, `guide`), que `users`/`users_roles` se hayan restaurado correctamente y que `guides.user_id` mantenga su restricción única.
6. Si la restauración es correcta, redirigir la aplicación a la base restaurada o renombrar las bases según corresponda.

### Prueba de restauración:

- Se realizará al menos **una prueba mensual** en un entorno de pruebas, restaurando el respaldo más reciente y verificando que la aplicación pueda conectarse y consultar los datos.
- Los resultados de la prueba se registrarán indicando fecha, archivo utilizado y observaciones.

## 5. Recuperación ante desastre

1. Identificar la causa del incidente y aislar el servidor afectado si corresponde.
2. Seleccionar el respaldo más reciente que esté íntegro.
3. Restaurar en un entorno limpio siguiendo el procedimiento de la sección 4.
4. Validar los datos y las secuencias.
5. Documentar el incidente, el respaldo utilizado y las acciones tomadas.
6. Reestablecer el servicio y comunicar el resultado.

## 6. Resumen de responsabilidades y periodicidad

| Responsable | Actividad |
|---|---|
| Administrador de la base de datos | Configurar y supervisar los respaldos automáticos. |
| Administrador de la base de datos | Verificar semanalmente los logs y el espacio en disco. |
| Administrador de la base de datos | Realizar y registrar la prueba mensual de restauración. |
| Administrador de la base de datos | Restringir el acceso a `users` y `users_roles` y resguardar los hashes de contraseña. |
| Desarrollador / equipo del proyecto | Solicitar un respaldo manual antes de cambios estructurales. |

> Nota: el esquema se encuentra en `database/schema.sql` e incluye las 17 tablas (las 14 de negocio más `roles`, `users` y `users_roles`). El catálogo de roles se carga con `database/seed.sql`; el primer usuario y los catálogos por defecto (3 tipos de entrada e idiomas) se cargan con el seed idempotente del Sprint 0 de la fase 5 (`database/seed.ts`, Drizzle ORM), que incluye además el catálogo demo determinista del museo, junto con la inicialización de la instancia y la configuración definitiva del entorno de ejecución (Docker Compose).
