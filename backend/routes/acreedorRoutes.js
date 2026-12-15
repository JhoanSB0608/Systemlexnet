const express = require('express');
const router = express.Router();
const { 
  getAcreedores, 
  getAcreedorById, 
  createAcreedor, 
  updateAcreedor, 
  deleteAcreedor 
} = require('../controllers/acreedorController.js');
const { protect, requireAnyModule } = require('../middleware/authMiddleware.js');
// El directorio de acreedores es un recurso compartido: lo usan el módulo
// Acreedores (CRUD) y los formularios de Solicitudes (Insolvencia/Liquidación).
const requireAcreedores = requireAnyModule('acreedores', 'solicitudes');

// Todas las rutas de acreedores ahora requieren autenticación + módulo
router.route('/').get(protect, requireAcreedores, getAcreedores).post(protect, requireAcreedores, createAcreedor);
router.route('/:id').get(protect, requireAcreedores, getAcreedorById).put(protect, requireAcreedores, updateAcreedor).delete(protect, requireAcreedores, deleteAcreedor);

module.exports = router;
