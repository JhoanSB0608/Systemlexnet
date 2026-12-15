// poder.routes.js
// Rutas para generación, listado, edición, borradores (auto-save) y descarga del PODER.
const express = require('express');
const router = express.Router();
const {
  generarPoder,
  getMisPoderes,
  getPoderById,
  actualizarPoder,
  getPoderDocumento,
  saveBorrador,
  updateBorrador,
  deleteBorrador,
} = require('../controllers/poderController');
const { protect, requireModule } = require('../middleware/authMiddleware.js');
const requirePoderes = requireModule('poderes');

// POST /api/poder/generar
// Espera el JSON con { destinatario, poderdante, apoderado, siniestro, firma },
// lo guarda en la base de datos (o finaliza el borrador si trae _borradorId)
// y responde con un Buffer PDF (application/pdf).
router.post('/generar', protect, requirePoderes, generarPoder);

// GET /api/poder
// Lista los poderes del usuario autenticado (o todos, si tiene visión global).
router.route('/').get(protect, requirePoderes, getMisPoderes);

// Rutas de borrador (auto-save). Se registran antes de /:id para que
// "borrador" no sea interpretado como un ObjectId.
router.route('/borrador')
  .post(protect, requirePoderes, saveBorrador);

router.route('/borrador/:id')
  .put(protect, requirePoderes, updateBorrador)
  .delete(protect, requirePoderes, deleteBorrador);

// GET /api/poder/:id (edición con firma incluida) | PUT /api/poder/:id (actualizar)
router.route('/:id')
  .get(protect, requirePoderes, getPoderById)
  .put(protect, requirePoderes, actualizarPoder);

// GET /api/poder/:id/documento
// Regenera y descarga el PDF del poder guardado.
// Nota: sin requireModule porque la vista de Solicitudes (Admin) también
// descarga estos documentos; la visibilidad (dueño / visión global) se
// valida dentro del controller.
router.get('/:id/documento', protect, getPoderDocumento);

module.exports = router;

// --------------------- Montaje en index.js (server principal) ---------------------
// const poderRoutes = require('./routes/poder.routes');
// ...
// app.use('/api/poder', poderRoutes);
// -----------------------------------------------------------------------------------