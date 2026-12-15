const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getStats, getSolicitudes, getPoderes, getContratos, uploadAnexo } = require('../controllers/adminController.js');
const { protect, requireModule } = require('../middleware/authMiddleware.js');
// Cada endpoint del panel admin exige su módulo específico (el SuperAdmin
// siempre pasa). La visibilidad de los datos (propios vs. todos) se aplica
// dentro de cada controller.
const requireSolicitudes = requireModule('solicitudes');
const requirePoderes = requireModule('poderes');
const requireContratos = requireModule('contratos');

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = 'uploads/';
    // Ensure the directory exists
    fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Use a more specific name for admin uploads to avoid conflicts
    cb(null, `anexo-admin-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ storage: storage }).single('anexo');

// Todas las rutas de admin requieren autenticación, cuenta habilitada y
// pertenencia al hub de listados (Solicitudes | Poderes | Contratos).
// Cada endpoint exige además su módulo específico. La visibilidad de los
// datos (propios vs. todos) se aplica dentro de cada controller.
router.get('/stats', protect, requireSolicitudes, getStats);
router.get('/solicitudes', protect, requireSolicitudes, getSolicitudes);
router.get('/poderes', protect, requirePoderes, getPoderes);
router.get('/contratos', protect, requireContratos, getContratos);

// Route for uploading an anexo (solo documentos de Solicitudes)
router.post('/upload-anexo/:tipo/:id', protect, requireSolicitudes, upload, uploadAnexo);

module.exports = router;
