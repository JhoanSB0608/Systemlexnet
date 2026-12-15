const express = require('express');
const router = express.Router();
const {
  createArchiverEntry,
  getArchiverEntries,
  getArchiverEntryById,
  uploadArchiverAnexo,
} = require('../controllers/archiverController');
const { protect, requireModule } = require('../middleware/authMiddleware');
const requireArchivador = requireModule('archivador');

// All archiver routes require authentication + módulo Archivador
router.route('/')
  .post(protect, requireArchivador, createArchiverEntry)
  .get(protect, requireArchivador, getArchiverEntries);

router.route('/:id')
  .get(protect, requireArchivador, getArchiverEntryById);

router.route('/:id/anexos')
  .post(protect, requireArchivador, uploadArchiverAnexo);

module.exports = router;
