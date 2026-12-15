import React, { useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Box, Container, Stack, Typography, Button, Avatar, Chip,
  CircularProgress, alpha, useTheme, Fade, Grow,
} from '@mui/material';
import {
  HourglassBottom as HourglassIcon,
  MarkEmailRead as EmailIcon,
  Logout as LogoutIcon,
} from '@mui/icons-material';
import { AuthContext } from '../App';
import GlassCard from '../components/common/GlassCard';
import { isPendingUser, getHomePath } from '../config/modules';

// Landing informativa para cuentas pendientes de activación por un
// administrador. No muestra navegación interna ni datos del sistema;
// solo informa el estado y ofrece cerrar sesión.
const PendingApprovalPage = () => {
  const { user, loading, logout } = useContext(AuthContext);
  const theme = useTheme();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  // Sin sesión -> login. Ya habilitado (o SuperAdmin) -> panel principal.
  if (!user) return <Navigate to="/login" replace />;
  if (!isPendingUser(user)) return <Navigate to={getHomePath(user)} replace />;

  return (
    <Box
      sx={{
        minHeight: '70vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: { xs: 4, md: 6 },
        background: `
          linear-gradient(135deg, rgba(245, 158, 11, 0.06) 0%, rgba(239, 68, 68, 0.05) 100%),
          radial-gradient(circle at 20% 80%, rgba(245, 158, 11, 0.08), transparent 50%),
          radial-gradient(circle at 80% 20%, rgba(239, 68, 68, 0.06), transparent 50%)
        `,
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
          opacity: 0.03,
          zIndex: -1,
        },
      }}
    >
      <Container maxWidth="sm">
        <Fade in={isVisible} timeout={800}>
          <GlassCard hover={false}>
            <Box sx={{ p: { xs: 3, md: 5 }, textAlign: 'center' }}>
              <Stack spacing={2.5} alignItems="center">
                <Grow in={isVisible} timeout={1200}>
                  <Avatar
                    sx={{
                      width: 84,
                      height: 84,
                      background: `linear-gradient(135deg, ${theme.palette.warning.main}, ${theme.palette.error.main})`,
                      animation: 'pulse 2s ease-in-out infinite',
                      '@keyframes pulse': {
                        '0%': { transform: 'scale(1)' },
                        '50%': { transform: 'scale(1.05)' },
                        '100%': { transform: 'scale(1)' },
                      },
                    }}
                  >
                    <HourglassIcon sx={{ fontSize: 42 }} />
                  </Avatar>
                </Grow>

                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 700,
                    background: `linear-gradient(135deg, ${theme.palette.warning.main}, ${theme.palette.error.main})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontSize: { xs: '1.5rem', md: '2rem' },
                  }}
                >
                  Cuenta pendiente de activación
                </Typography>

                <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                  Hola <strong>{user.name}</strong>, tu cuenta fue registrada correctamente
                  pero aún <strong>no ha sido habilitada por un administrador</strong>.
                  Una vez que sea activada, podrás acceder a los módulos asignados a tu perfil.
                </Typography>

                <Chip
                  icon={<EmailIcon />}
                  label={user.email}
                  variant="outlined"
                  sx={{ maxWidth: '100%', fontWeight: 500 }}
                />

                <Box
                  sx={{
                    width: '100%',
                    p: 2,
                    borderRadius: 2,
                    bgcolor: alpha(theme.palette.warning.main, 0.08),
                    border: `1px solid ${alpha(theme.palette.warning.main, 0.25)}`,
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    ¿No ves cambios en unos minutos? Verifica que tu correo haya sido
                    confirmado o contacta al administrador de la plataforma.
                  </Typography>
                </Box>

                <Button
                  onClick={logout}
                  variant="contained"
                  startIcon={<LogoutIcon />}
                  sx={{
                    mt: 1,
                    borderRadius: '12px',
                    padding: '10px 32px',
                    fontWeight: 600,
                    background: 'linear-gradient(135deg, #dc2626, #b91c1c)',
                    boxShadow: '0 4px 16px rgba(220, 38, 38, 0.35)',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                      boxShadow: '0 6px 20px rgba(220, 38, 38, 0.45)',
                    },
                  }}
                >
                  Cerrar sesión
                </Button>
              </Stack>
            </Box>
          </GlassCard>
        </Fade>
      </Container>
    </Box>
  );
};

export default PendingApprovalPage;
