import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { BrowserRouter as Router, Route, Routes, useNavigate } from 'react-router-dom';
import { Container } from '@mui/material';
import Header from './components/Header';
import LandingPage from './pages/LandingPage'; // Nuevo
import AcreedoresListPage from './pages/AcreedoresListPage';
import AcreedorFormPage from './pages/AcreedorFormPage';
import NuevaSolicitudPage from './pages/NuevaSolicitudPage';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AuthRedirectPage from './pages/AuthRedirectPage';
import VerificationSuccessPage from './pages/VerificationSuccessPage'; // New import
import PrivateRoute from './components/PrivateRoute';
import { login as authLogin, register as authRegister, logout as authLogout, getMe } from './services/userService';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import useIdleTimeout from './hooks/useIdleTimeout';
import SessionTimeoutModal from './components/common/SessionTimeoutModal';
import EditarInsolvenciaPage from './pages/EditarInsolvenciaPage';
import EditarConciliacionPage from './pages/EditarConciliacionPage';
import EditarLiquidacionPage from './pages/EditarLiquidacionPage';
import ArchiverPage from './pages/ArchiverPage'; // New import
import ArchivedRequestsListPage from './pages/ArchivedRequestsListPage';
import PoderPage from './pages/PoderPage';
import EditarPoderPage from './pages/EditarPoderPage';
import ContratoPage from './pages/ContratoPage';
import EditarContratoPage from './pages/EditarContratoPage';
import PendingApprovalPage from './pages/PendingApprovalPage'; // Cuenta pendiente de activación
import UsersManagementPage from './pages/UsersManagementPage'; // Gestión de Usuarios (SuperAdmin)
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { ThemeModeProvider, useThemeMode } from './theme/ThemeContext';
import { isPendingUser, getHomePath } from './config/modules';

export const AuthContext = createContext(null);

const queryClient = new QueryClient();

// El AuthProvider debe estar dentro de un Router para usar useNavigate
const AuthWrapper = ({ children }) => (
  <ThemeModeProvider>
    <Router>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    </Router>
  </ThemeModeProvider>
);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showIdleModal, setShowIdleModal] = useState(false);
  const navigate = useNavigate();
  const { mode } = useThemeMode();

  useEffect(() => {
    const checkUserSession = async () => {
      try {
        const userInfo = localStorage.getItem('userInfo');
        if (userInfo) {
          const parsedUserInfo = JSON.parse(userInfo);
          if (parsedUserInfo.token) {
            // If token exists, try to fetch user profile from backend
            const userProfile = await getMe(); // This will also update localStorage with full user data
            setUser(userProfile);
          } else {
            // If userInfo exists but no token, clear it
            localStorage.removeItem('userInfo');
            setUser(null);
          }
        }
      } catch (error) {
        console.error("Failed to load user session or token invalid", error);
        localStorage.removeItem('userInfo'); // Clear invalid token
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkUserSession();
  }, []);

  const login = useCallback(async (email, password) => {
    const userData = await authLogin(email, password);
    setUser(userData);
    // RBAC: cuenta pendiente -> landing informativa; habilitado -> su primer
    // módulo permitido; SuperAdmin -> panel principal.
    navigate(isPendingUser(userData) ? '/pending-approval' : getHomePath(userData));
  }, [navigate]);

  const register = useCallback(async (name, email, password) => {
    const response = await authRegister(name, email, password);
    // Do not log in or navigate immediately after registration,
    // as email verification is now required.
    return response;
  }, []);

  const logout = useCallback(() => {
    authLogout();
    setUser(null);
    setShowIdleModal(false);
    navigate('/login');
  }, [navigate]);

  const loadUser = useCallback((userData) => {
    localStorage.setItem('userInfo', JSON.stringify(userData));
    setUser(userData);
  }, []);

  // --- Idle Timeout Logic ---
  const handleIdle = () => {
    setShowIdleModal(true);
  };

  const { reset: resetIdleTimer } = useIdleTimeout({
    onIdle: handleIdle,
    idleTime: 14.5 * 60 * 1000, // 9.5 minutes
    enabled: !!user && !loading,
  });

  const handleStay = () => {
    setShowIdleModal(false);
    resetIdleTimer();
  };
  // -------------------------

  const contextValue = useMemo(() => ({
    user,
    loading,
    login,
    register,
    logout,
    loadUser
  }), [user, loading, login, register, logout, loadUser]);

  return (
    <AuthContext.Provider value={contextValue}>
      <Header />
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme={mode === 'dark' ? 'dark' : 'colored'}
      />
      <SessionTimeoutModal
        open={showIdleModal}
        onLogout={logout}
        onStay={handleStay}
      />
      <Container sx={{ mt: 4 }}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/auth/redirect" element={<AuthRedirectPage />} />
          <Route path="/verify-email" element={<VerificationSuccessPage />} /> {/* New route */}
          <Route path="/" element={<LandingPage />} />
          {/* Landing informativa para cuentas pendientes de activación.
              Se-auto-protege: redirige a /login sin sesión o al panel si ya está habilitado. */}
          <Route path="/pending-approval" element={<PendingApprovalPage />} />
          
          {/* Rutas Privadas */}
          <Route path="/acreedores" element={<PrivateRoute><AcreedoresListPage /></PrivateRoute>} />
          <Route path="/acreedores/nuevo" element={<PrivateRoute><AcreedorFormPage /></PrivateRoute>} />
          <Route path="/acreedores/editar/:id" element={<PrivateRoute><AcreedorFormPage /></PrivateRoute>} />
          <Route path="/nueva-solicitud" element={<PrivateRoute><NuevaSolicitudPage /></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute><AdminPage /></PrivateRoute>} />
          <Route path="/admin/editar-solicitud/:id" element={<PrivateRoute><EditarInsolvenciaPage /></PrivateRoute>} />
          <Route path="/admin/editar-conciliacion/:id" element={<PrivateRoute><EditarConciliacionPage /></PrivateRoute>} />
          <Route path="/admin/editar-liquidacion/:id" element={<PrivateRoute><EditarLiquidacionPage /></PrivateRoute>} />
          <Route path="/admin/editar-poder/:id" element={<PrivateRoute><EditarPoderPage /></PrivateRoute>} />
          <Route path="/admin/editar-contrato/:id" element={<PrivateRoute><EditarContratoPage /></PrivateRoute>} />
          <Route path="/archiver-create" element={<PrivateRoute><ArchiverPage /></PrivateRoute>} />
          <Route path="/archiver" element={<PrivateRoute><ArchivedRequestsListPage /></PrivateRoute>} />
          <Route path="/poder" element={<PrivateRoute><PoderPage /></PrivateRoute>} />
          <Route path="/contrato" element={<PrivateRoute><ContratoPage /></PrivateRoute>} />
          {/* Gestión de Usuarios: el guard bloquea a cualquier no-SuperAdmin
              (AccessDenied) y el backend exige requireSuperAdmin en la API. */}
          <Route path="/usuarios" element={<PrivateRoute><UsersManagementPage /></PrivateRoute>} />
        </Routes>
      </Container>
    </AuthContext.Provider>
  );
};

function App() {
  return <AuthWrapper />;
}

export default App;
