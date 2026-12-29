-- ============================================================
-- MuseoArte - Datos semilla (PostgreSQL)
--
-- Script de seeding del sistema.
-- Incluye el catálogo fijo de roles del sistema.
-- El usuario inicial y los catálogos por defecto (3 tipos de
-- entrada e idiomas) se incorporarán en una etapa posterior
-- del seeding (Sprint 0 de la fase 5).
--
-- Uso:
--   psql -U <usuario> -d museoarte -f database/seed.sql
-- ============================================================

BEGIN;

INSERT INTO roles (code, name, description) VALUES
    ('operator', 'Operador', 'Gestiona ventas y reservas de entradas, guías, horarios y visitas guiadas.'),
    ('curator', 'Curador', 'Gestiona museos externos, ubicaciones, exposiciones y convenios temporales.'),
    ('inventory_manager', 'Encargado de inventario', 'Gestiona el inventario de obras de arte y su ubicación.'),
    ('guide', 'Guía', 'Consulta visitas asignadas y gestiona sus idiomas y bloques de trabajo.')
ON CONFLICT (code) DO NOTHING;

COMMIT;
