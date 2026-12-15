import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { Box, Typography, Button, Stack, Avatar, alpha, useTheme } from '@mui/material';
import { Shield as ShieldAlertIcon, Home as HomeIcon } from '@mui/icons-material';
import { AuthContext } from '../App';
import GlassCard from './common/GlassCard';
import { getHomePath } from '../config/modules';

// Vista mostrada cuando un usuario intenta acceder (por URL) a un módulo
// que no tiene asignado. No expone datos ni navegación del módulo.
// `requirement` es la etiqueta legible de lo que exige la ruta
// (p. ej. "Poderes" o "Solicitudes o Poderes o Contratos").
const AccessDenied = ({ requirement = null }) => {
  const { user } = useContext(AuthContext);
  const theme = useTheme();
  const homePath = getHomePath(user);

  return (
    <Box
      sx={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: 4,
      }}
    >
      <GlassCard hover={false} sx={{ maxWidth: 560, width: '100%' }}>
        <Box sx={{ p: { xs: 3, md: 5 }, textAlign: 'center' }}>
          <Stack spacing={2} alignItems="center">
            <Avatar
              sx={{
                width: 72,
                height: 72,
                bgcolor: alpha(theme.palette.error.main, 0.12),
                color: theme.palette.error.main,
                border: `2px solid ${alpha(theme.palette.error.main, 0.3)}`,
              }}
            >
              <ShieldAlertIcon sx={{ fontSize: 36 }} />
            </Avatar>

            <Typography
              variant="h4"
              sx={{
                fontWeight: 700,
                background: `linear-gradient(135deg, ${theme.palette.error.main}, ${theme.palette.warning.main})`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Acceso denegado
            </Typography>

            <Typography variant="body1" color="text.secondary">
              {requirement ? (
                <>
                  Tu cuenta no tiene asignado acceso a <strong>{requirement}</strong>. Si
                  necesitas acceder a esta sección, solicita a un administrador que
                  habilite el módulo correspondiente en la Gestión de Usuarios.
                </>
              ) : (
                'No tienes permisos para acceder a esta sección de la plataforma.'
              )}
            </Typography>

            <Button
              component={Link}
              to={homePath}
              variant="contained"
              startIcon={<HomeIcon />}
              sx={{
                mt: 2,
                borderRadius: '12px',
                padding: '10px 24px',
                fontWeight: 600,
                background: 'linear-gradient(135deg, #2563eb, #0d9488)',
                boxShadow: '0 4px 16px rgba(37, 99, 235, 0.35)',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: '0 6px 20px rgba(37, 99, 235, 0.45)',
                },
              }}
            >
              Volver al inicio
            </Button>
          </Stack>
        </Box>
      </GlassCard>
    </Box>
  );
};

export default AccessDenied;
