import React, { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../App';
import { CircularProgress, Box } from '@mui/material';
import AccessDenied from './AccessDenied';
import { isPendingUser, canAccessPath, getRouteRequirementLabel } from '../config/modules';

// Guard principal de rutas privadas. Reglas, en orden:
// 1. Sesión cargando -> spinner.
// 2. Sin sesión -> /login.
// 3. Cuenta pendiente de activación (isEnabled: false y no SuperAdmin)
//    -> landing informativa /pending-approval (sin datos ni navegación).
// 4. Módulo no permitido para el usuario -> vista de acceso denegado.
const PrivateRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isPendingUser(user)) {
    return <Navigate to="/pending-approval" replace />;
  }

  if (!canAccessPath(user, location.pathname)) {
    return <AccessDenied requirement={getRouteRequirementLabel(location.pathname)} />;
  }

  return children;
};

export default PrivateRoute;
