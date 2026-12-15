// modules.js
// Registro ÚNICO de módulos de la plataforma (fuente de verdad para el menú
// de navegación, los guards de rutas y la vista de Gestión de Usuarios).
// Al centralizar aquí el catálogo, cualquier módulo nuevo queda disponible
// automáticamente en navegación, permisos y gestión de usuarios.

// ---------------------------------------------------------------------------
// Módulos asignables a los usuarios (sus `key` se guardan en allowedModules)
// ---------------------------------------------------------------------------
export const PERMISSION_MODULES = [
  {
    key: 'solicitudes',
    label: 'Solicitudes',
    description: 'Listado, edición y creación de solicitudes (Insolvencia, Conciliación y Liquidación).',
  },
  {
    key: 'poderes',
    label: 'Poderes',
    description: 'Generación, edición y descarga de documentos de poder.',
  },
  {
    key: 'contratos',
    label: 'Contratos',
    description: 'Generación, edición y descarga de contratos de prestación de servicios.',
  },
  {
    key: 'acreedores',
    label: 'Acreedores',
    description: 'Directorio de acreedores (consultado también desde los formularios de solicitudes).',
  },
  {
    key: 'archivador',
    label: 'Archivador',
    description: 'Entradas archivadas de solicitudes y conciliaciones.',
  },
];

// Módulos que solo el SuperAdmin puede tener (no aparecen como asignables).
const SUPER_ADMIN_ONLY_MODULES = ['usuarios'];

// Módulos con listado propio dentro del panel /admin (el "hub" de listados).
// Lo abren cualquiera de ellos; cada pestaña se filtra por su módulo real.
const ADMIN_HUB_MODULES = ['solicitudes', 'poderes', 'contratos'];

// ---------------------------------------------------------------------------
// Elementos del menú de navegación principal (Header)
// ---------------------------------------------------------------------------
export const NAV_ITEMS = [
  { to: '/acreedores', label: 'Acreedores', color: '#2563eb', icon: '💳', module: 'acreedores' },
  { to: '/nueva-solicitud', label: 'Nueva Solicitud', color: '#16a34a', icon: '➕', module: 'solicitudes' },
  { to: '/archiver', label: 'Archivador', color: '#d97706', icon: '🗄️', module: 'archivador' },
  { to: '/poder', label: 'Poder', color: '#0d9488', icon: '📝', module: 'poderes' },
  { to: '/contrato', label: 'Contrato', color: '#4f46e5', icon: '📄', module: 'contratos' },
  { to: '/admin', label: 'Admin', color: '#7c3aed', icon: '⚙️', anyOf: ADMIN_HUB_MODULES },
  { to: '/usuarios', label: 'Usuarios', color: '#0891b2', icon: '👥', module: 'usuarios', superAdminOnly: true },
];

// ---------------------------------------------------------------------------
// Reglas ruta -> módulo requerido (de más específica a más genérica)
// `anyOf`: basta con tener uno de los módulos listados.
// ---------------------------------------------------------------------------
const ROUTE_MODULE_RULES = [
  { prefix: '/admin/editar-poder', module: 'poderes' },
  { prefix: '/admin/editar-contrato', module: 'contratos' },
  { prefix: '/admin/editar-solicitud', module: 'solicitudes' },
  { prefix: '/admin/editar-conciliacion', module: 'solicitudes' },
  { prefix: '/admin/editar-liquidacion', module: 'solicitudes' },
  { prefix: '/admin', anyOf: ADMIN_HUB_MODULES },
  { prefix: '/nueva-solicitud', module: 'solicitudes' },
  { prefix: '/acreedores', module: 'acreedores' },
  // Ojo: /archiver-create debe ir antes que /archiver para no confundirse
  // con el prefijo compartido.
  { prefix: '/archiver-create', module: 'archivador' },
  { prefix: '/archiver', module: 'archivador' },
  { prefix: '/poder', module: 'poderes' },
  { prefix: '/contrato', module: 'contratos' },
  { prefix: '/usuarios', module: 'usuarios' },
];

// Ruta de inicio preferida por módulo (para el redirect tras login).
// Los módulos de documentos comparten el hub /admin, que es donde se listan.
const MODULE_HOME = {
  solicitudes: '/admin',
  poderes: '/admin',
  contratos: '/admin',
  acreedores: '/acreedores',
  archivador: '/archiver',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Cuenta pendiente de activación: no es SuperAdmin y no está habilitado. */
export const isPendingUser = (user) => !!user && !user.isSuperAdmin && !user.isEnabled;

/** Regla de módulo aplicable a una ruta (null si no aplica). */
export const getRouteRule = (pathname) =>
  ROUTE_MODULE_RULES.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`)
  ) || null;

/**
 * ¿Puede el usuario acceder a la ruta indicada?
 * Soporta reglas con `module` (uno solo) y con `anyOf` (basta con uno).
 */
export const canAccessPath = (user, pathname) => {
  const rule = getRouteRule(pathname);
  if (!rule) return true; // Ruta sin regla (p. ej. públicas).
  if (!user) return false;
  if (user.isSuperAdmin) return true;
  if (isPendingUser(user)) return false;
  if (Array.isArray(rule.anyOf)) {
    return rule.anyOf.some((key) => hasModuleAccess(user, key));
  }
  return hasModuleAccess(user, rule.module);
};

/** Descripción legible de lo que exige una ruta (para la vista denegada). */
export const getRouteRequirementLabel = (pathname) => {
  const rule = getRouteRule(pathname);
  if (!rule) return null;
  if (Array.isArray(rule.anyOf)) {
    return rule.anyOf.map(getModuleLabel).join(' o ');
  }
  return getModuleLabel(rule.module);
};

/**
 * ¿Tiene el usuario acceso al módulo indicado?
 * - SuperAdmin: acceso total.
 * - Cuenta pendiente: nunca.
 * - Resto: solo si el módulo está en allowedModules (y no es exclusivo de SuperAdmin).
 */
export const hasModuleAccess = (user, moduleKey) => {
  if (!user) return false;
  if (user.isSuperAdmin) return true;
  if (isPendingUser(user)) return false;
  if (!moduleKey) return true; // Ruta sin regla: no se bloquea aquí.
  if (SUPER_ADMIN_ONLY_MODULES.includes(moduleKey)) return false;
  return Array.isArray(user.allowedModules) && user.allowedModules.includes(moduleKey);
};

/**
 * Ruta de destino según el estado del usuario:
 * - Pendiente -> landing informativa.
 * - SuperAdmin -> panel principal.
 * - Habilitado -> primer módulo permitido (o landing pública si no tiene ninguno).
 */
export const getHomePath = (user) => {
  if (!user) return '/';
  if (isPendingUser(user)) return '/pending-approval';
  if (user.isSuperAdmin) return MODULE_HOME.solicitudes;
  const allowed = Array.isArray(user.allowedModules) ? user.allowedModules : [];
  for (const mod of PERMISSION_MODULES) {
    if (allowed.includes(mod.key) && MODULE_HOME[mod.key]) {
      return MODULE_HOME[mod.key];
    }
  }
  return '/';
};

/** Etiqueta legible de un módulo. */
export const getModuleLabel = (moduleKey) => {
  const mod = PERMISSION_MODULES.find((m) => m.key === moduleKey);
  if (mod) return mod.label;
  if (moduleKey === 'usuarios') return 'Gestión de Usuarios';
  return moduleKey;
};
