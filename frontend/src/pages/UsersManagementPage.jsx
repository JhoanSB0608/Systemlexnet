import React, { useContext, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box, Container, Stack, Typography, Avatar, Chip, TextField, InputAdornment,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Switch, IconButton, Button, Tooltip, Dialog, DialogTitle, DialogContent,
  DialogActions, Checkbox, FormControlLabel, CircularProgress, Alert, Fade,
  Grow, useTheme, alpha, Skeleton,
} from '@mui/material';
import {
  Group as GroupIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  CheckCircle as CheckCircleIcon,
  HourglassBottom as PendingIcon,
  Shield as ShieldIcon,
  Close as CloseIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { AuthContext } from '../App';
import { getUsers, updateUserPermissions } from '../services/userService';
import { PERMISSION_MODULES } from '../config/modules';
import { showSuccess, handleAxiosError } from '../utils/alert';
import GlassCard from '../components/common/GlassCard';

// ===========================================================================
// Módulo de Gestión de Usuarios (únicamente visible para isSuperAdmin).
// Permite habilitar/deshabilitar cuentas, asignar módulos permitidos y
// definir el alcance de visualización de solicitudes.
// ===========================================================================
const UsersManagementPage = () => {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const { user: currentUser } = useContext(AuthContext);

  const [search, setSearch] = useState('');
  const [savingIds, setSavingIds] = useState([]);
  const [modulesDialog, setModulesDialog] = useState({ open: false, user: null, selected: [] });
  const [isVisible, setIsVisible] = useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // ---- Listado de usuarios ----
  const {
    data: users = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
    staleTime: 15000,
  });

  // ---- Mutación de permisos (con actualización optimista) ----
  const mutation = useMutation({
    mutationFn: ({ id, patch }) => updateUserPermissions(id, patch),
    onMutate: async ({ id, patch }) => {
      setSavingIds((prev) => [...prev, id]);
      await queryClient.cancelQueries({ queryKey: ['users'] });
      const previous = queryClient.getQueryData(['users']);
      queryClient.setQueryData(['users'], (old) =>
        Array.isArray(old) ? old.map((u) => (u._id === id ? { ...u, ...patch } : u)) : old
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      // Revertir el estado optimista si el backend rechazó el cambio
      if (context?.previous) {
        queryClient.setQueryData(['users'], context.previous);
      }
      handleAxiosError(error, 'No se pudieron guardar los permisos del usuario.');
    },
    onSuccess: () => {
      showSuccess('Permisos actualizados correctamente.');
    },
    onSettled: (_data, _error, variables) => {
      if (variables?.id) {
        setSavingIds((prev) => prev.filter((id) => id !== variables.id));
      }
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const handleToggle = (targetUser, patch) => {
    if (mutation.isPending) return;
    mutation.mutate({ id: targetUser._id, patch });
  };

  const handleSaveModules = () => {
    if (!modulesDialog.user) return;
    mutation.mutate(
      { id: modulesDialog.user._id, patch: { allowedModules: modulesDialog.selected } },
      { onSuccess: () => setModulesDialog({ open: false, user: null, selected: [] }) }
    );
  };

  const toggleModuleInDialog = (moduleKey) => {
    setModulesDialog((prev) => ({
      ...prev,
      selected: prev.selected.includes(moduleKey)
        ? prev.selected.filter((k) => k !== moduleKey)
        : [...prev.selected, moduleKey],
    }));
  };

  // ---- Filtrado local por nombre / email ----
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(term) ||
        (u.email || '').toLowerCase().includes(term)
    );
  }, [users, search]);

  const formatDate = (value) =>
    value ? new Date(value).toLocaleDateString('es-CO', {
      year: 'numeric', month: 'short', day: 'numeric',
    }) : 'N/A';

  // ---- Estados de carga / error ----
  const renderBody = () => {
    if (isLoading) {
      return (
        <Stack spacing={1} sx={{ p: 3 }}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={56} sx={{ borderRadius: 2 }} />
          ))}
        </Stack>
      );
    }

    if (isError) {
      return (
        <Box sx={{ p: 3 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={refetch}>
                Reintentar
              </Button>
            }
          >
            No se pudo cargar la lista de usuarios.
          </Alert>
        </Box>
      );
    }

    if (filteredUsers.length === 0) {
      return (
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">
            {search ? 'No se encontraron usuarios que coincidan con la búsqueda.' : 'No hay usuarios registrados.'}
          </Typography>
        </Box>
      );
    }

    return (
      <TableContainer sx={{ maxHeight: '62vh' }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>Usuario</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>Registrado</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>Estado</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>Módulos permitidos</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }} align="center">
                Habilitado
              </TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }} align="center">
                Ver todas las solicitudes
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredUsers.map((u) => {
              const isSelf = currentUser && u._id === currentUser._id;
              const isSaving = savingIds.includes(u._id);
              const isSuperAdmin = !!u.isSuperAdmin;
              const allowed = Array.isArray(u.allowedModules) ? u.allowedModules : [];

              return (
                <TableRow
                  key={u._id}
                  hover
                  sx={{ opacity: isSaving ? 0.6 : 1, transition: 'opacity 0.2s ease' }}
                >
                  {/* Usuario */}
                  <TableCell>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Avatar
                        sx={{
                          width: 36,
                          height: 36,
                          bgcolor: alpha(theme.palette.primary.main, 0.12),
                          color: theme.palette.primary.main,
                          fontWeight: 700,
                        }}
                      >
                        {(u.name || u.email || '?')[0].toUpperCase()}
                      </Avatar>
                      <Box>
                        <Stack direction="row" spacing={0.75} alignItems="center">
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {u.name || 'Sin nombre'}
                          </Typography>
                          {isSelf && (
                            <Chip label="Tú" size="small" color="info" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />
                          )}
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {u.email}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>

                  {/* Fecha de registro */}
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {formatDate(u.createdAt)}
                    </Typography>
                  </TableCell>

                  {/* Estado */}
                  <TableCell>
                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                      {isSuperAdmin ? (
                        <Chip
                          icon={<ShieldIcon sx={{ fontSize: '0.9rem !important' }} />}
                          label="SuperAdmin"
                          color="primary"
                          size="small"
                          sx={{ fontWeight: 600 }}
                        />
                      ) : u.isEnabled ? (
                        <Chip
                          icon={<CheckCircleIcon sx={{ fontSize: '0.9rem !important' }} />}
                          label="Habilitado"
                          color="success"
                          size="small"
                          variant="outlined"
                        />
                      ) : (
                        <Chip
                          icon={<PendingIcon sx={{ fontSize: '0.9rem !important' }} />}
                          label="Pendiente"
                          color="warning"
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Stack>
                  </TableCell>

                  {/* Módulos permitidos */}
                  <TableCell>
                    {isSuperAdmin ? (
                      <Chip label="Todos los módulos" size="small" color="secondary" variant="outlined" />
                    ) : (
                      <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" useFlexGap>
                        {allowed.length === 0 ? (
                          <Typography variant="caption" color="text.secondary">
                            Sin módulos
                          </Typography>
                        ) : (
                          allowed.slice(0, 2).map((key) => (
                            <Chip
                              key={key}
                              label={(PERMISSION_MODULES.find((m) => m.key === key) || { label: key }).label}
                              size="small"
                              variant="outlined"
                              sx={{ height: 20, fontSize: '0.68rem' }}
                            />
                          ))
                        )}
                        {allowed.length > 2 && (
                          <Chip
                            label={`+${allowed.length - 2}`}
                            size="small"
                            sx={{ height: 20, fontSize: '0.68rem' }}
                          />
                        )}
                        <Tooltip title="Editar módulos permitidos">
                          <IconButton
                            size="small"
                            disabled={isSaving}
                            onClick={() =>
                              setModulesDialog({ open: true, user: u, selected: [...allowed] })
                            }
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    )}
                  </TableCell>

                  {/* Switch: habilitar / deshabilitar */}
                  <TableCell align="center">
                    <Tooltip
                      title={
                        isSelf
                          ? 'No puedes deshabilitar tu propia cuenta'
                          : u.isEnabled
                          ? 'Deshabilitar acceso'
                          : 'Habilitar acceso'
                      }
                    >
                      <span>
                        <Switch
                          size="small"
                          checked={!!u.isEnabled || isSuperAdmin}
                          disabled={isSelf || isSuperAdmin || isSaving}
                          onChange={(e) => handleToggle(u, { isEnabled: e.target.checked })}
                          color="success"
                        />
                      </span>
                    </Tooltip>
                  </TableCell>

                  {/* Switch: alcance de visualización de solicitudes */}
                  <TableCell align="center">
                    <Tooltip
                      title={
                        u.viewAllRequests
                          ? 'Ver todas las solicitudes de todos los usuarios'
                          : 'Ver solo sus propias solicitudes'
                      }
                    >
                      <span>
                        <Switch
                          size="small"
                          checked={!!u.viewAllRequests || isSuperAdmin}
                          disabled={isSuperAdmin || isSaving}
                          onChange={(e) => handleToggle(u, { viewAllRequests: e.target.checked })}
                          color="primary"
                        />
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  return (
    <Box
      sx={{
        minHeight: '70vh',
        width: '100%',
        py: { xs: 3, md: 5 },
        background: `
          linear-gradient(135deg, rgba(8, 145, 178, 0.05) 0%, rgba(124, 58, 237, 0.05) 100%),
          radial-gradient(circle at 80% 20%, rgba(8, 145, 178, 0.08), transparent 50%)
        `,
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3}>
          {/* Header */}
          <Fade in={isVisible} timeout={800}>
            <GlassCard hover={false}>
              <Box sx={{ p: { xs: 3, md: 4 } }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2}
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  justifyContent="space-between"
                >
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar
                      sx={{
                        width: 56,
                        height: 56,
                        background: `linear-gradient(135deg, ${theme.palette.primary.main}, #0891b2)`,
                      }}
                    >
                      <GroupIcon sx={{ fontSize: 28 }} />
                    </Avatar>
                    <Box>
                      <Typography
                        variant="h4"
                        sx={{
                          fontWeight: 700,
                          background: `linear-gradient(135deg, ${theme.palette.primary.main}, #0891b2)`,
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          fontSize: { xs: '1.5rem', md: '2rem' },
                        }}
                      >
                        Gestión de Usuarios
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        Administra el acceso, los módulos y el alcance de solicitudes de cada usuario.
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip
                      label={`${users.length} usuario${users.length === 1 ? '' : 's'}`}
                      color="primary"
                      variant="outlined"
                      sx={{ fontWeight: 600 }}
                    />
                    <TextField
                      size="small"
                      placeholder="Buscar por nombre o correo..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                      sx={{ minWidth: { sm: 260 } }}
                    />
                  </Stack>
                </Stack>
              </Box>
            </GlassCard>
          </Fade>

          {/* Tabla de usuarios */}
          <Grow in={isVisible} timeout={1000}>
            <GlassCard hover={false}>
              <Box sx={{ p: { xs: 2, md: 3 } }}>{renderBody()}</Box>
            </GlassCard>
          </Grow>

          {/* Leyenda */}
          <Fade in={isVisible} timeout={1200}>
            <Box>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip
                  icon={<ShieldIcon sx={{ fontSize: '0.9rem !important' }} />}
                  label="SuperAdmin: acceso total y único con Gestión de Usuarios"
                  size="small"
                  variant="outlined"
                />
                <Chip
                  label="Habilitado: accede solo a sus módulos asignados"
                  size="small"
                  variant="outlined"
                />
                <Chip
                  label="Ver todas las solicitudes: ve las de todos los usuarios"
                  size="small"
                  variant="outlined"
                />
              </Stack>
            </Box>
          </Fade>
        </Stack>
      </Container>

      {/* Dialog de edición de módulos */}
      <Dialog
        open={modulesDialog.open}
        onClose={() => setModulesDialog({ open: false, user: null, selected: [] })}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
            <span>Módulos permitidos</span>
            <IconButton size="small" onClick={() => setModulesDialog({ open: false, user: null, selected: [] })}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {modulesDialog.user?.name} ({modulesDialog.user?.email})
          </Typography>
          <Stack spacing={0.5}>
            {PERMISSION_MODULES.map((mod) => (
              <FormControlLabel
                key={mod.key}
                control={
                  <Checkbox
                    checked={modulesDialog.selected.includes(mod.key)}
                    onChange={() => toggleModuleInDialog(mod.key)}
                  />
                }
                label={
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {mod.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {mod.description}
                    </Typography>
                  </Box>
                }
              />
            ))}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setModulesDialog({ open: false, user: null, selected: [] })}
            color="inherit"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSaveModules}
            variant="contained"
            disabled={mutation.isPending}
            startIcon={mutation.isPending ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{ borderRadius: '10px', fontWeight: 600 }}
          >
            Guardar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UsersManagementPage;
