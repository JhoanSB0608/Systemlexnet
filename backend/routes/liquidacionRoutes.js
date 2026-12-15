const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { createLiquidacion, getLiquidacionDocumento, getLiquidacionAnexos, getLiquidacionById, updateLiquidacion, getMisLiquidaciones, saveBorrador, updateBorrador, deleteBorrador } = require('../controllers/liquidacionController.js');
const { protect, requireModule } = require('../middleware/authMiddleware.js');
const requireSolicitudes = requireModule('solicitudes');

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = 'uploads/';
    // Ensure the directory exists
    fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ storage: storage });

const uploadFields = upload.fields([
  { name: 'anexos' },
  { name: 'firma', maxCount: 1 }
]);

router.route('/')
  .post(protect, requireSolicitudes, uploadFields, createLiquidacion)
  .get(protect, requireSolicitudes, getMisLiquidaciones);

// Rutas de borrador (guardado parcial). Se registran antes de /:id para que
// "borrador" no sea interpretado como un ObjectId.
router.route('/borrador')
  .post(protect, requireSolicitudes, saveBorrador);

router.route('/borrador/:id')
  .put(protect, requireSolicitudes, updateBorrador)
  .delete(protect, requireSolicitudes, deleteBorrador);

router.route('/:id')
  .get(protect, requireSolicitudes, getLiquidacionById)
  .put(protect, requireSolicitudes, uploadFields, updateLiquidacion);

router.route('/:id/documento').get(protect, requireSolicitudes, getLiquidacionDocumento);

router.route('/:id/anexos').get(protect, requireSolicitudes, getLiquidacionAnexos);

module.exports = router;