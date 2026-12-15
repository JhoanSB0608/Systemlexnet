// promoteSuperAdmin.js
// Script de bootstrap del RBAC: promueve (o crea) al Super Administrador
// principal, encargado de gestionar a los demás usuarios.
//
// Uso:
//   node scripts/promoteSuperAdmin.js <email-del-usuario>
//
// Si el usuario no existe, se crea con una contraseña aleatoria (deberá
// usar la recuperación/verificación por correo según el flujo del sistema).
require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/userModel');

const email = (process.argv[2] || '').toLowerCase().trim();

if (!email) {
  console.error('Uso: node scripts/promoteSuperAdmin.js <email-del-usuario>');
  process.exit(1);
}

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB conectado.');

    let user = await User.findOne({ email });

    if (!user) {
      // Usuario nuevo: se genera una contraseña temporal aleatoria.
      const temporaryPassword = crypto.randomBytes(12).toString('hex');
      user = new User({
        name: 'Super Administrador',
        email,
        password: temporaryPassword,
        isAdmin: true,
        isVerified: true,
      });
      console.log(`Usuario no existía; creado con contraseña temporal: ${temporaryPassword}`);
      console.log('(Recomendado: forzar cambio de contraseña en el primer inicio).');
    }

    user.isSuperAdmin = true;
    user.isEnabled = true;       // El SuperAdmin siempre tiene acceso
    user.viewAllRequests = true; // Ve todas las solicitudes por definición
    user.isAdmin = true;         // Retrocompatibilidad con el gate legacy
    if (!Array.isArray(user.allowedModules) || user.allowedModules.length === 0) {
      user.allowedModules = ['solicitudes', 'poderes', 'contratos', 'acreedores', 'archivador'];
    }

    await user.save();

    console.log('✅ Usuario promovido correctamente:');
    console.log(JSON.stringify({
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      isEnabled: user.isEnabled,
      viewAllRequests: user.viewAllRequests,
      allowedModules: user.allowedModules,
    }, null, 2));
  } catch (error) {
    console.error('Error al promover superadmin:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
