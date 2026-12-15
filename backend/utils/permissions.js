// permissions.js
// Utilidades centralizadas de autorización (RBAC) para el backend.
// Toda decisión de visibilidad/acceso debe salir de aquí para mantener un
// único punto de verdad y evitar que los controllers diverjan.

/**
 * Determina si un usuario puede ver/editar TODAS las solicitudes.
 * - SuperAdmin: acceso total e irrestricto.
 * - Usuario habilitado con viewAllRequests: ve las solicitudes de todos.
 * - Resto: solo sus propias solicitudes.
 */
const canViewAllRequests = (user) => {
  return !!(user && (user.isSuperAdmin || user.viewAllRequests));
};

/**
 * Determina si un usuario puede gestionar la sección de "Gestión de Usuarios".
 * Únicamente el SuperAdmin.
 */
const canManageUsers = (user) => {
  return !!(user && user.isSuperAdmin);
};

/**
 * Determina si la cuenta tiene acceso a la plataforma.
 * El SuperAdmin siempre tiene acceso; el resto requiere isEnabled: true.
 */
const isAccountEnabled = (user) => {
  return !!(user && (user.isSuperAdmin || user.isEnabled));
};

/**
 * Verifica si un módulo específico está permitido para el usuario.
 * Disponible para validaciones puntuales en endpoints. Nota: la pertenencia
 * a módulos se aplica principalmente en la navegación/guards del frontend;
 * la frontera de seguridad real (datos) es canViewAllRequests + isAccountEnabled.
 */
const isModuleAllowed = (user, moduleKey) => {
  if (!user) return false;
  if (user.isSuperAdmin) return true;
  if (!isAccountEnabled(user)) return false;
  if (!moduleKey) return true;
  return Array.isArray(user.allowedModules) && user.allowedModules.includes(moduleKey);
};

module.exports = {
  canViewAllRequests,
  canManageUsers,
  isAccountEnabled,
  isModuleAllowed,
};
