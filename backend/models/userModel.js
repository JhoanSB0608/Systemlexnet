const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto'); // Import crypto module

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  googleId: { type: String },
  isAdmin: { type: Boolean, required: true, default: false },
  isVerified: { type: Boolean, default: false }, // New field for email verification
  verificationToken: String, // New field for verification token
  verificationTokenExpires: Date, // New field for token expiration

  // ==================== RBAC - CONTROL DE ACCESO ====================
  // Administrador principal: acceso total a la plataforma y único con
  // acceso al módulo de Gestión de Usuarios.
  isSuperAdmin: { type: Boolean, default: false },
  // Define si el usuario tiene acceso a la plataforma. Los usuarios
  // existentes (sin el campo) quedan con false hasta ser activados.
  isEnabled: { type: Boolean, default: false },
  // Módulos específicos a los que puede acceder el usuario
  // (ej: ['poderes', 'contratos', 'solicitudes']).
  allowedModules: { type: [String], default: [] },
  // Si es true puede ver las solicitudes de todos los usuarios;
  // si es false solo las suyas propias (createdBy == user._id).
  viewAllRequests: { type: Boolean, default: false },
}, { timestamps: true });

userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false; // Handle users without local password
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.generateVerificationToken = function() {
  const token = crypto.randomBytes(20).toString('hex');
  this.verificationToken = token;
  this.verificationTokenExpires = Date.now() + 86400000; // 24 hours from now
  return token;
};

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.model('User', userSchema);

module.exports = User;
