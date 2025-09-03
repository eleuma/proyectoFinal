// models/Proveedor.js
const mongoose = require('mongoose');

const proveedorSchema = new mongoose.Schema({
    nombre: { 
        type: String, 
        required: true,
        trim: true
    },
    contacto: {
        type: String,
        trim: true
    },
    telefono: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        validate: {
            validator: function(v) {
                return !v || /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(v);
            },
            message: 'Email no válido'
        }
    },
    direccion: {
        type: String,
        trim: true
    },
    activo: { 
        type: Boolean, 
        default: true 
    },
    fechaCreacion: { 
        type: Date, 
        default: Date.now 
    }
}, {
    timestamps: true
});

// Índices
proveedorSchema.index({ nombre: 1 });
proveedorSchema.index({ activo: 1 });

module.exports = mongoose.models.Proveedor || mongoose.model('Proveedor', proveedorSchema);