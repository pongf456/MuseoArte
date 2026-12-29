-- ============================================================
-- MuseoArte - Esquema de base de datos (PostgreSQL)
-- Fase 2: Diseño de la base de datos
--
-- Incluye las tablas de autenticación y roles (roles, users,
-- users_roles) derivadas del modelado del sistema (Fase 3).
--
-- Script de creación del esquema. No incluye datos de prueba;
-- el catálogo de roles se siembra en database/seed.sql (el
-- usuario inicial y los catálogos por defecto se incorporarán
-- al seeding en el Sprint 0 de la fase 5).
--
-- Uso:
--   psql -U <usuario> -d museoarte -f database/schema.sql
--   psql -U <usuario> -d museoarte -f database/seed.sql
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- roles: catálogo de roles del sistema
-- ------------------------------------------------------------
CREATE TABLE roles (
    id          INTEGER GENERATED ALWAYS AS IDENTITY,
    code        VARCHAR(30)  NOT NULL,
    name        VARCHAR(60)  NOT NULL,
    description VARCHAR(200),
    CONSTRAINT pk_roles PRIMARY KEY (id),
    CONSTRAINT uq_roles_code UNIQUE (code),
    CONSTRAINT chk_roles_code
        CHECK (code IN ('operator', 'curator', 'inventory_manager', 'guide'))
);

COMMENT ON TABLE roles IS 'Catálogo de roles del sistema: operador, curador, encargado de inventario y guía.';
COMMENT ON COLUMN roles.id IS 'Identificador único del rol.';
COMMENT ON COLUMN roles.code IS 'Código único del rol.';
COMMENT ON COLUMN roles.name IS 'Nombre legible del rol.';
COMMENT ON COLUMN roles.description IS 'Descripción opcional de las responsabilidades del rol.';

-- ------------------------------------------------------------
-- users: usuarios del sistema
-- ------------------------------------------------------------
CREATE TABLE users (
    id            INTEGER GENERATED ALWAYS AS IDENTITY,
    email         VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(200) NOT NULL,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_email_normalized
        CHECK (email = lower(btrim(email)) AND email <> '')
);

COMMENT ON TABLE users IS 'Cuentas de usuario para autenticación en el sistema.';
COMMENT ON COLUMN users.id IS 'Identificador único del usuario.';
COMMENT ON COLUMN users.email IS 'Correo electrónico único usado como identificador de inicio de sesión.';
COMMENT ON COLUMN users.password_hash IS 'Hash de la contraseña (nunca se almacena en texto plano).';
COMMENT ON COLUMN users.full_name IS 'Nombre completo del usuario.';
COMMENT ON COLUMN users.is_active IS 'Indica si la cuenta está activa (TRUE) o deshabilitada (FALSE).';
COMMENT ON COLUMN users.created_at IS 'Fecha y hora de creación de la cuenta.';
COMMENT ON COLUMN users.last_login_at IS 'Fecha y hora del último inicio de sesión.';

-- ------------------------------------------------------------
-- users_roles: asignación de roles a usuarios
-- ------------------------------------------------------------
CREATE TABLE users_roles (
    user_id     INTEGER NOT NULL,
    role_id     INTEGER NOT NULL,
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_users_roles PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_users_roles_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_users_roles_role
        FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE RESTRICT
);

COMMENT ON TABLE users_roles IS 'Relación N:M entre usuarios y roles del sistema.';
COMMENT ON COLUMN users_roles.user_id IS 'Usuario, parte de la PK compuesta.';
COMMENT ON COLUMN users_roles.role_id IS 'Rol asignado al usuario, parte de la PK compuesta.';
COMMENT ON COLUMN users_roles.assigned_at IS 'Fecha y hora de asignación del rol.';

-- ------------------------------------------------------------
-- locations: salas de exhibición y bóvedas
-- ------------------------------------------------------------
CREATE TABLE locations (
    id   INTEGER GENERATED ALWAYS AS IDENTITY,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(20)  NOT NULL,
    CONSTRAINT pk_locations PRIMARY KEY (id),
    CONSTRAINT uq_locations_name UNIQUE (name),
    CONSTRAINT chk_locations_type CHECK (type IN ('room', 'vault'))
);

COMMENT ON TABLE locations IS 'Salas de exhibición y bóvedas del museo.';
COMMENT ON COLUMN locations.id IS 'Identificador único de la ubicación.';
COMMENT ON COLUMN locations.name IS 'Nombre de la sala de exhibición o bóveda.';
COMMENT ON COLUMN locations.type IS 'Tipo de ubicación: room (sala) o vault (bóveda).';

-- ------------------------------------------------------------
-- external_museums: museos externos que prestan obras
-- ------------------------------------------------------------
CREATE TABLE external_museums (
    id   INTEGER GENERATED ALWAYS AS IDENTITY,
    name VARCHAR(150) NOT NULL,
    CONSTRAINT pk_external_museums PRIMARY KEY (id),
    CONSTRAINT uq_external_museums_name UNIQUE (name)
);

COMMENT ON TABLE external_museums IS 'Museos externos que prestan obras mediante convenios temporales.';
COMMENT ON COLUMN external_museums.id IS 'Identificador único del museo externo.';
COMMENT ON COLUMN external_museums.name IS 'Nombre del museo externo.';

-- ------------------------------------------------------------
-- artworks: inventario de obras de arte
-- ------------------------------------------------------------
CREATE TABLE artworks (
    id                 INTEGER GENERATED ALWAYS AS IDENTITY,
    location_id        INTEGER      NOT NULL,
    owner_museum_id    INTEGER,
    name               VARCHAR(200) NOT NULL,
    type               VARCHAR(20)  NOT NULL,
    author             VARCHAR(150) NOT NULL,
    conservation_status VARCHAR(30) NOT NULL,
    creation_year      SMALLINT     NOT NULL,
    display_date       DATE,
    is_owned           BOOLEAN      NOT NULL,
    insured_value      NUMERIC(12, 2) NOT NULL,
    artistic_movement  VARCHAR(100) NOT NULL,
    CONSTRAINT pk_artworks PRIMARY KEY (id),
    CONSTRAINT fk_artworks_location
        FOREIGN KEY (location_id) REFERENCES locations (id) ON DELETE RESTRICT,
    CONSTRAINT fk_artworks_owner_museum
        FOREIGN KEY (owner_museum_id) REFERENCES external_museums (id) ON DELETE RESTRICT,
    CONSTRAINT chk_artworks_type
        CHECK (type IN ('painting', 'sculpture', 'photography')),
    CONSTRAINT chk_artworks_creation_year
        CHECK (creation_year BETWEEN 1 AND 9999),
    CONSTRAINT chk_artworks_insured_value
        CHECK (insured_value >= 0),
    CONSTRAINT chk_artworks_ownership
        CHECK (
            (is_owned AND owner_museum_id IS NULL)
            OR (NOT is_owned AND owner_museum_id IS NOT NULL)
        )
);

COMMENT ON TABLE artworks IS 'Inventario de obras de arte del museo y de obras prestadas por museos externos.';
COMMENT ON COLUMN artworks.id IS 'Identificador único de la obra de arte.';
COMMENT ON COLUMN artworks.location_id IS 'Ubicación actual de la obra (sala de exhibición o bóveda).';
COMMENT ON COLUMN artworks.owner_museum_id IS 'Museo externo propietario de la obra; NULL si la obra es propia.';
COMMENT ON COLUMN artworks.name IS 'Título o nombre de la obra.';
COMMENT ON COLUMN artworks.type IS 'Tipo de obra: painting (pintura), sculpture (escultura) o photography (fotografía).';
COMMENT ON COLUMN artworks.author IS 'Autor de la obra.';
COMMENT ON COLUMN artworks.conservation_status IS 'Estado de conservación de la obra.';
COMMENT ON COLUMN artworks.creation_year IS 'Año de creación de la obra.';
COMMENT ON COLUMN artworks.display_date IS 'Fecha de exhibición o muestra de la obra.';
COMMENT ON COLUMN artworks.is_owned IS 'Indica si la obra es propia (TRUE) o prestada (FALSE).';
COMMENT ON COLUMN artworks.insured_value IS 'Valor asegurado de la obra.';
COMMENT ON COLUMN artworks.artistic_movement IS 'Corriente artística a la que pertenece la obra.';

-- ------------------------------------------------------------
-- exhibitions: exposiciones permanentes y temporales
-- ------------------------------------------------------------
CREATE TABLE exhibitions (
    id           INTEGER GENERATED ALWAYS AS IDENTITY,
    title        VARCHAR(200)   NOT NULL,
    type         VARCHAR(20)    NOT NULL,
    start_date   DATE,
    end_date     DATE,
    ticket_price NUMERIC(10, 2) NOT NULL,
    CONSTRAINT pk_exhibitions PRIMARY KEY (id),
    CONSTRAINT chk_exhibitions_type
        CHECK (type IN ('permanent', 'temporary')),
    CONSTRAINT chk_exhibitions_ticket_price
        CHECK (ticket_price >= 0),
    CONSTRAINT chk_exhibitions_dates
        CHECK (
            (type = 'permanent' AND start_date IS NULL AND end_date IS NULL)
            OR (type = 'temporary' AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date > start_date)
        )
);

COMMENT ON TABLE exhibitions IS 'Exposiciones permanentes y temporales organizadas por el museo.';
COMMENT ON COLUMN exhibitions.id IS 'Identificador único de la exposición.';
COMMENT ON COLUMN exhibitions.title IS 'Título de la exposición.';
COMMENT ON COLUMN exhibitions.type IS 'Tipo de exposición: permanent (permanente) o temporary (temporal).';
COMMENT ON COLUMN exhibitions.start_date IS 'Fecha de inicio de la exposición temporal; NULL si es permanente.';
COMMENT ON COLUMN exhibitions.end_date IS 'Fecha de cierre de la exposición temporal; NULL si es permanente.';
COMMENT ON COLUMN exhibitions.ticket_price IS 'Precio base de la entrada para la exposición.';

-- ------------------------------------------------------------
-- ticket_types: tipos de entrada
-- ------------------------------------------------------------
CREATE TABLE ticket_types (
    id                  INTEGER GENERATED ALWAYS AS IDENTITY,
    tag                 VARCHAR(50)  NOT NULL,
    discount_percentage NUMERIC(5, 2) NOT NULL,
    CONSTRAINT pk_ticket_types PRIMARY KEY (id),
    CONSTRAINT uq_ticket_types_tag UNIQUE (tag),
    CONSTRAINT chk_ticket_types_discount
        CHECK (discount_percentage BETWEEN 0 AND 100)
);

COMMENT ON TABLE ticket_types IS 'Tipos de entrada disponibles (general, estudiante, tercera edad, etc.).';
COMMENT ON COLUMN ticket_types.id IS 'Identificador único del tipo de entrada.';
COMMENT ON COLUMN ticket_types.tag IS 'Etiqueta del tipo de entrada.';
COMMENT ON COLUMN ticket_types.discount_percentage IS 'Porcentaje de descuento aplicado sobre el precio unitario.';

-- ------------------------------------------------------------
-- guides: guías especializados
-- ------------------------------------------------------------
CREATE TABLE guides (
    id       INTEGER GENERATED ALWAYS AS IDENTITY,
    user_id  INTEGER      NOT NULL,
    names    VARCHAR(100) NOT NULL,
    surnames VARCHAR(100) NOT NULL,
    CONSTRAINT pk_guides PRIMARY KEY (id),
    CONSTRAINT uq_guides_user_id UNIQUE (user_id),
    CONSTRAINT fk_guides_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
);

COMMENT ON TABLE guides IS 'Guías especializados que realizan las visitas guiadas.';
COMMENT ON COLUMN guides.id IS 'Identificador único del guía.';
COMMENT ON COLUMN guides.user_id IS 'Usuario del sistema asociado al guía; relación 1:1.';
COMMENT ON COLUMN guides.names IS 'Nombres del guía.';
COMMENT ON COLUMN guides.surnames IS 'Apellidos del guía.';

-- ------------------------------------------------------------
-- schedules: horarios de visitas guiadas
-- ------------------------------------------------------------
CREATE TABLE schedules (
    id         INTEGER GENERATED ALWAYS AS IDENTITY,
    day        SMALLINT NOT NULL,
    start_time TIME     NOT NULL,
    end_time   TIME     NOT NULL,
    CONSTRAINT pk_schedules PRIMARY KEY (id),
    CONSTRAINT chk_schedules_day
        CHECK (day BETWEEN 1 AND 7),
    CONSTRAINT chk_schedules_time
        CHECK (end_time > start_time)
);

COMMENT ON TABLE schedules IS 'Horarios de atención de las visitas guiadas.';
COMMENT ON COLUMN schedules.id IS 'Identificador único del horario.';
COMMENT ON COLUMN schedules.day IS 'Día de la semana en formato ISO 8601: 1 = lunes ... 7 = domingo.';
COMMENT ON COLUMN schedules.start_time IS 'Hora de inicio del horario.';
COMMENT ON COLUMN schedules.end_time IS 'Hora de finalización del horario.';

-- ------------------------------------------------------------
-- languages: idiomas de los guías
-- ------------------------------------------------------------
CREATE TABLE languages (
    id  INTEGER GENERATED ALWAYS AS IDENTITY,
    tag VARCHAR(30) NOT NULL,
    CONSTRAINT pk_languages PRIMARY KEY (id),
    CONSTRAINT uq_languages_tag UNIQUE (tag)
);

COMMENT ON TABLE languages IS 'Idiomas en los que se pueden realizar las visitas guiadas.';
COMMENT ON COLUMN languages.id IS 'Identificador único del idioma.';
COMMENT ON COLUMN languages.tag IS 'Nombre o código del idioma.';

-- ------------------------------------------------------------
-- tours: asignación de guía y horario para visitas guiadas
-- ------------------------------------------------------------
CREATE TABLE tours (
    id           INTEGER GENERATED ALWAYS AS IDENTITY,
    guide_id     INTEGER NOT NULL,
    schedule_id  INTEGER NOT NULL,
    max_capacity INTEGER NOT NULL,
    CONSTRAINT pk_tours PRIMARY KEY (id),
    CONSTRAINT uq_tours_guide_schedule UNIQUE (guide_id, schedule_id),
    CONSTRAINT fk_tours_guide
        FOREIGN KEY (guide_id) REFERENCES guides (id) ON DELETE RESTRICT,
    CONSTRAINT fk_tours_schedule
        FOREIGN KEY (schedule_id) REFERENCES schedules (id) ON DELETE RESTRICT,
    CONSTRAINT chk_tours_max_capacity
        CHECK (max_capacity > 0)
);

COMMENT ON TABLE tours IS 'Visitas guiadas ofertadas, combinando un guía con un horario.';
COMMENT ON COLUMN tours.id IS 'Identificador único de la visita guiada.';
COMMENT ON COLUMN tours.guide_id IS 'Guía asignado a la visita.';
COMMENT ON COLUMN tours.schedule_id IS 'Horario asignado a la visita.';
COMMENT ON COLUMN tours.max_capacity IS 'Cupo máximo de visitantes para la visita.';

-- ------------------------------------------------------------
-- tickets: entradas vendidas y reservas de visitas guiadas
-- ------------------------------------------------------------
CREATE TABLE tickets (
    id             INTEGER GENERATED ALWAYS AS IDENTITY,
    exhibition_id  INTEGER        NOT NULL,
    ticket_type_id INTEGER        NOT NULL,
    tour_id        INTEGER,
    names          VARCHAR(100)   NOT NULL,
    surnames       VARCHAR(100)   NOT NULL,
    unit_price     NUMERIC(10, 2) NOT NULL,
    final_price    NUMERIC(10, 2) NOT NULL,
    purchased_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    visit_date     DATE           NOT NULL,
    CONSTRAINT pk_tickets PRIMARY KEY (id),
    CONSTRAINT fk_tickets_exhibition
        FOREIGN KEY (exhibition_id) REFERENCES exhibitions (id) ON DELETE RESTRICT,
    CONSTRAINT fk_tickets_ticket_type
        FOREIGN KEY (ticket_type_id) REFERENCES ticket_types (id) ON DELETE RESTRICT,
    CONSTRAINT fk_tickets_tour
        FOREIGN KEY (tour_id) REFERENCES tours (id) ON DELETE RESTRICT,
    CONSTRAINT chk_tickets_prices
        CHECK (unit_price >= 0 AND final_price >= 0 AND final_price <= unit_price)
);

COMMENT ON TABLE tickets IS 'Entradas vendidas y reservas de visitas guiadas.';
COMMENT ON COLUMN tickets.id IS 'Identificador único del boleto.';
COMMENT ON COLUMN tickets.exhibition_id IS 'Exposición a la que corresponde la entrada.';
COMMENT ON COLUMN tickets.ticket_type_id IS 'Tipo de entrada comprada.';
COMMENT ON COLUMN tickets.tour_id IS 'Visita guiada reservada; NULL si la entrada no incluye visita guiada.';
COMMENT ON COLUMN tickets.names IS 'Nombres del visitante.';
COMMENT ON COLUMN tickets.surnames IS 'Apellidos del visitante.';
COMMENT ON COLUMN tickets.unit_price IS 'Precio unitario de la entrada antes del descuento.';
COMMENT ON COLUMN tickets.final_price IS 'Precio final pagado por la entrada.';
COMMENT ON COLUMN tickets.purchased_at IS 'Fecha y hora de compra o reserva de la entrada.';
COMMENT ON COLUMN tickets.visit_date IS 'Fecha de visita asociada a la entrada.';

-- ------------------------------------------------------------
-- exhibitions_artworks: obras expuestas en cada exposición
-- ------------------------------------------------------------
CREATE TABLE exhibitions_artworks (
    exhibition_id INTEGER NOT NULL,
    artwork_id    INTEGER NOT NULL,
    CONSTRAINT pk_exhibitions_artworks PRIMARY KEY (exhibition_id, artwork_id),
    CONSTRAINT fk_exhibitions_artworks_exhibition
        FOREIGN KEY (exhibition_id) REFERENCES exhibitions (id) ON DELETE CASCADE,
    CONSTRAINT fk_exhibitions_artworks_artwork
        FOREIGN KEY (artwork_id) REFERENCES artworks (id) ON DELETE CASCADE
);

COMMENT ON TABLE exhibitions_artworks IS 'Relación N:M entre las exposiciones y las obras que las componen.';
COMMENT ON COLUMN exhibitions_artworks.exhibition_id IS 'Exposición, parte de la PK compuesta.';
COMMENT ON COLUMN exhibitions_artworks.artwork_id IS 'Obra de arte, parte de la PK compuesta.';

-- ------------------------------------------------------------
-- guides_languages: idiomas que domina cada guía
-- ------------------------------------------------------------
CREATE TABLE guides_languages (
    guide_id    INTEGER NOT NULL,
    language_id INTEGER NOT NULL,
    CONSTRAINT pk_guides_languages PRIMARY KEY (guide_id, language_id),
    CONSTRAINT fk_guides_languages_guide
        FOREIGN KEY (guide_id) REFERENCES guides (id) ON DELETE CASCADE,
    CONSTRAINT fk_guides_languages_language
        FOREIGN KEY (language_id) REFERENCES languages (id) ON DELETE CASCADE
);

COMMENT ON TABLE guides_languages IS 'Relación N:M entre los guías y los idiomas que dominan.';
COMMENT ON COLUMN guides_languages.guide_id IS 'Guía, parte de la PK compuesta.';
COMMENT ON COLUMN guides_languages.language_id IS 'Idioma, parte de la PK compuesta.';

-- ------------------------------------------------------------
-- loan_agreements: convenios temporales con museos externos
-- ------------------------------------------------------------
CREATE TABLE loan_agreements (
    id                 INTEGER GENERATED ALWAYS AS IDENTITY,
    external_museum_id INTEGER NOT NULL,
    exhibition_id      INTEGER NOT NULL,
    status             VARCHAR(20) NOT NULL DEFAULT 'requested',
    start_date         DATE NOT NULL,
    end_date           DATE NOT NULL,
    signed_at          DATE,
    CONSTRAINT pk_loan_agreements PRIMARY KEY (id),
    CONSTRAINT uq_loan_agreements_exhibition_museum
        UNIQUE (exhibition_id, external_museum_id),
    CONSTRAINT fk_loan_agreements_external_museum
        FOREIGN KEY (external_museum_id) REFERENCES external_museums (id) ON DELETE RESTRICT,
    CONSTRAINT fk_loan_agreements_exhibition
        FOREIGN KEY (exhibition_id) REFERENCES exhibitions (id) ON DELETE RESTRICT,
    CONSTRAINT chk_loan_agreements_status
        CHECK (status IN ('requested', 'approved', 'rejected', 'formalized', 'closed')),
    CONSTRAINT chk_loan_agreements_dates
        CHECK (end_date > start_date),
    CONSTRAINT chk_loan_agreements_signed
        CHECK (
            (status IN ('formalized', 'closed') AND signed_at IS NOT NULL)
            OR (status IN ('requested', 'approved', 'rejected') AND signed_at IS NULL)
        )
);

COMMENT ON TABLE loan_agreements IS 'Convenios temporales de préstamo de obras con museos externos.';
COMMENT ON COLUMN loan_agreements.id IS 'Identificador único del convenio temporal.';
COMMENT ON COLUMN loan_agreements.external_museum_id IS 'Museo externo que presta las obras.';
COMMENT ON COLUMN loan_agreements.exhibition_id IS 'Exposición temporal amparada por el convenio.';
COMMENT ON COLUMN loan_agreements.status IS 'Estado del convenio: requested, approved, rejected, formalized o closed.';
COMMENT ON COLUMN loan_agreements.start_date IS 'Fecha de inicio del préstamo.';
COMMENT ON COLUMN loan_agreements.end_date IS 'Fecha de finalización del préstamo.';
COMMENT ON COLUMN loan_agreements.signed_at IS 'Fecha de formalización del convenio.';

-- ------------------------------------------------------------
-- loan_items: obras incluidas en cada convenio temporal
-- ------------------------------------------------------------
CREATE TABLE loan_items (
    loan_agreement_id INTEGER NOT NULL,
    artwork_id        INTEGER NOT NULL,
    status            VARCHAR(20) NOT NULL DEFAULT 'requested',
    received_at       TIMESTAMP WITH TIME ZONE,
    returned_at       TIMESTAMP WITH TIME ZONE,
    CONSTRAINT pk_loan_items PRIMARY KEY (loan_agreement_id, artwork_id),
    CONSTRAINT fk_loan_items_loan_agreement
        FOREIGN KEY (loan_agreement_id) REFERENCES loan_agreements (id) ON DELETE CASCADE,
    CONSTRAINT fk_loan_items_artwork
        FOREIGN KEY (artwork_id) REFERENCES artworks (id) ON DELETE RESTRICT,
    CONSTRAINT chk_loan_items_status
        CHECK (status IN ('requested', 'in_transit', 'received', 'verified', 'returned', 'rejected')),
    CONSTRAINT chk_loan_items_state_dates
        CHECK (
            (status IN ('requested', 'in_transit', 'rejected')
                AND received_at IS NULL AND returned_at IS NULL)
            OR (status IN ('received', 'verified')
                AND received_at IS NOT NULL AND returned_at IS NULL)
            OR (status = 'returned'
                AND received_at IS NOT NULL AND returned_at IS NOT NULL
                AND returned_at >= received_at)
        )
);

COMMENT ON TABLE loan_items IS 'Obras amparadas por cada convenio temporal y estado del préstamo.';
COMMENT ON COLUMN loan_items.loan_agreement_id IS 'Convenio temporal, parte de la PK compuesta.';
COMMENT ON COLUMN loan_items.artwork_id IS 'Obra prestada, parte de la PK compuesta.';
COMMENT ON COLUMN loan_items.status IS 'Estado de la obra en el préstamo: requested, in_transit, received, verified, returned o rejected.';
COMMENT ON COLUMN loan_items.received_at IS 'Fecha y hora de recepción de la obra.';
COMMENT ON COLUMN loan_items.returned_at IS 'Fecha y hora de devolución de la obra.';

-- ------------------------------------------------------------
-- Índices sobre claves foráneas
-- ------------------------------------------------------------
CREATE INDEX idx_users_roles_role_id
    ON users_roles (role_id);
CREATE INDEX idx_artworks_location_id
    ON artworks (location_id);
CREATE INDEX idx_artworks_owner_museum_id
    ON artworks (owner_museum_id);
CREATE INDEX idx_tours_schedule_id
    ON tours (schedule_id);
CREATE INDEX idx_tickets_exhibition_id
    ON tickets (exhibition_id);
CREATE INDEX idx_tickets_ticket_type_id
    ON tickets (ticket_type_id);
CREATE INDEX idx_tickets_tour_id
    ON tickets (tour_id);
CREATE INDEX idx_exhibitions_artworks_artwork_id
    ON exhibitions_artworks (artwork_id);
CREATE INDEX idx_guides_languages_language_id
    ON guides_languages (language_id);
CREATE INDEX idx_loan_agreements_external_museum_id
    ON loan_agreements (external_museum_id);
CREATE INDEX idx_loan_items_artwork_id
    ON loan_items (artwork_id);

COMMIT;
