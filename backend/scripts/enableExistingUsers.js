// enableExistingUsers.js
// Migración RBAC para usuarios existentes.
//
// Contexto: con el nuevo esquema, `isEnabled` tiene default `false`. Los
// usuarios creados ANTES de desplegar RBAC no tienen el campo en MongoDB,
// por lo que al leerlos el default los dejaría como "pendientes de activación"
// y toda la plataforma se quedaría bloqueada.
//
// Este script detecta exactamente esos documentos (donde el campo NO existe
// en la base de datos) y los migra para que mantengan su comportamiento
// anterior: habilitados, con todos los módulos y con visión total de
// solicitudes. Después el SuperAdmin puede recortar permisos desde la
// Gestión de Usuarios.
//
// Uso:
//   node scripts/enableExistingUsers.js            # dry-run (solo informa)
//   node scripts/enableExistingUsers.js --apply    # aplica los cambios
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/userModel');

const ALL_MODULES = ['solicitudes', 'poderes', 'contratos', 'acreedores', 'archivador'];
const APPLY = process.argv.includes('--apply');

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB conectado.');

    // Consulta cruda: los documentos legacy nunca escribieron el campo.
    const legacyUsers = await User.collection
      .find({ isEnabled: { $exists: false } })
      .toArray();

    if (legacyUsers.length === 0) {
      console.log('✅ No hay usuarios pendientes de migrar.');
      return;
    }

    console.log(`Usuarios encontrados sin campo "isEnabled": ${legacyUsers.length}`);
    legacyUsers.forEach((u) => console.log(` - ${u.email} (${u.name})`));

    if (!APPLY) {
      console.log('\n⚠️  DRY-RUN: no se modificó nada. Vuelve a ejecutar con --apply.');
      return;
    }

    const result = await User.collection.updateMany(
      { isEnabled: { $exists: false } },
      {
        $set: {
          isEnabled: true,
          viewAllRequests: true, // Antes del RBAC todos veían todas las solicitudes
        },
        $addToSet: { allowedModules: { $each: ALL_MODULES } },
      }
    );

    console.log(`\n✅ Migración aplicada. Documentos modificados: ${result.modifiedCount}`);
    console.log('Recuerda: crea el SuperAdmin con `node scripts/promoteSuperAdmin.js <email>`.');
  } catch (error) {
    console.error('Error en la migración:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
