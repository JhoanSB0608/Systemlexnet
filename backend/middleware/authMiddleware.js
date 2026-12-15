const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { isAccountEnabled, canManageUsers, isModuleAllowed } = require('../utils/permissions');
// Endpoints de sesión que deben seguir disponibles para cuentas pendientes:
// el frontend los usa (GET /api/auth/me) para determinar a dónde redirigir
// al usuario (landing de "pendiente de aprobación") sin exponer datos.
const SESSION_ENDPOINTS = ['/api/auth/me'];

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret'); // Clave unificada
      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) {
        res.status(401);
        return next(new Error('No autorizado, el usuario ya no existe'));
      }

      // --- RBAC: las cuentas no habilitadas no pueden tocar datos ---
      // Un usuario sin isEnabled (y que no sea SuperAdmin) queda bloqueado
      // en el backend aunque manipule el frontend. Solo los endpoints de
      // sesión quedan disponibles para que la UI pueda redirigirlo.
      const isSessionEndpoint = SESSION_ENDPOINTS.some((p) => req.originalUrl.startsWith(p));
      if (!isSessionEndpoint && !isAccountEnabled(req.user)) {
        res.status(403);
        return next(new Error('Cuenta pendiente de activación: un administrador debe habilitarla.'));
      }

      next();
    } catch (error) {
      console.error(error);
      res.status(401);
      return next(new Error('No autorizado, el token falló'));
    }
  } else {
    res.status(401);
    return next(new Error('No autorizado, no hay token'));
  }
};

// @access  Legacy (mantenido por retrocompatibilidad).
// El control de acceso granular ahora vive en requireModule/requireSuperAdmin.
const admin = (req, res, next) => {
  if (req.user && req.user.isAdmin) {
    next();
  } else {
    res.status(401);
    return next(new Error('No autorizado como administrador'));
  }
};

// Solo el SuperAdmin puede gestionar usuarios (Gestión de Usuarios).
const requireSuperAdmin = (req, res, next) => {
  if (canManageUsers(req.user)) {
    return next();
  }
  res.status(403);
  return next(new Error('Requiere permisos de Super Administrador'));
};

// Exige pertenencia a un módulo específico (los SuperAdmin siempre pasan).
// Se usa como segunda línea de defensa junto a los guards del frontend.
const requireModule = (moduleKey) => (req, res, next) => {
  if (isModuleAllowed(req.user, moduleKey)) {
    return next();
  }
  res.status(403);
  return next(new Error(`No tienes permiso para acceder al módulo "${moduleKey}".`));
};

// Exige pertenencia a AL MENOS uno de los módulos indicados. Uso: recursos
// compartidos entre módulos (p. ej. el directorio de acreedores, que consultan
// tanto el módulo Acreedores como los formularios de Solicitudes).
const requireAnyModule = (...moduleKeys) => (req, res, next) => {
  if (moduleKeys.some((key) => isModuleAllowed(req.user, key))) {
    return next();
  }
  res.status(403);
  return next(new Error(`No tienes permiso para acceder a este recurso.`));
};

module.exports = { protect, admin, requireSuperAdmin, requireModule, requireAnyModule };
