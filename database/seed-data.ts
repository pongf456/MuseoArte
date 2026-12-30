export const ROLES = [
  {
    code: "operator",
    name: "Operador",
    description:
      "Gestiona ventas y reservas de entradas, guías, horarios y visitas guiadas.",
  },
  {
    code: "curator",
    name: "Curador",
    description:
      "Gestiona museos externos, ubicaciones, exposiciones y convenios temporales.",
  },
  {
    code: "inventory_manager",
    name: "Encargado de inventario",
    description: "Gestiona el inventario de obras de arte y su ubicación.",
  },
  {
    code: "guide",
    name: "Guía",
    description:
      "Consulta visitas asignadas y gestiona sus idiomas y bloques de trabajo.",
  },
] as const;

export const LANGUAGES = [{ tag: "es" }, { tag: "en" }] as const;

const DEFAULT_ADMIN_EMAIL = "admin@museoarte.local";
const DEFAULT_ADMIN_FULL_NAME = "Administrador";

const TICKET_TYPE_DEFAULTS = [
  { tag: "General", envVar: "SEED_TICKET_GENERAL_DISCOUNT", discount: 0 },
  { tag: "Estudiante", envVar: "SEED_TICKET_STUDENT_DISCOUNT", discount: 20 },
  { tag: "Tercera edad", envVar: "SEED_TICKET_SENIOR_DISCOUNT", discount: 50 },
] as const;

export type SeedConfig = {
  databaseUrl: string;
  admin: { email: string; password: string; fullName: string };
  demoPassword: string;
  ticketTypes: { tag: string; discountPercentage: number }[];
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function parseDiscount(
  envVar: string,
  raw: string | undefined,
  fallback: number,
): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(
      `${envVar} debe ser un número entre 0 y 100 (recibido: "${raw}")`,
    );
  }
  return value;
}

export function parseSeedEnv(
  env: Record<string, string | undefined>,
): SeedConfig {
  const required = ["DATABASE_URL", "SEED_ADMIN_PASSWORD"];
  const missing = required.filter((key) => !env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno obligatorias: ${missing.join(", ")}`,
    );
  }

  const databaseUrl = env.DATABASE_URL!.trim();
  const password = env.SEED_ADMIN_PASSWORD!;
  const demoPassword = env.SEED_DEMO_PASSWORD?.trim()
    ? env.SEED_DEMO_PASSWORD
    : password;

  const email = normalizeEmail(env.SEED_ADMIN_EMAIL ?? DEFAULT_ADMIN_EMAIL);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(`SEED_ADMIN_EMAIL inválido: "${email}"`);
  }

  const fullName =
    env.SEED_ADMIN_FULL_NAME?.trim() || DEFAULT_ADMIN_FULL_NAME;

  const ticketTypes = TICKET_TYPE_DEFAULTS.map((item) => ({
    tag: item.tag,
    discountPercentage: parseDiscount(
      item.envVar,
      env[item.envVar],
      item.discount,
    ),
  }));

  return {
    databaseUrl,
    admin: { email, password, fullName },
    demoPassword,
    ticketTypes,
  };
}
