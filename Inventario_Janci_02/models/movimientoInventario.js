// models/MovimientoInventario.js
const mongoose = require('mongoose');

const movimientoInventarioSchema = new mongoose.Schema({
    producto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Producto',
        required: true
    },
    tipo: {
        type: String,
        required: true,
        enum: ['entrada', 'salida', 'ajuste']
    },
    cantidad: {
        type: Number,
        required: true,
        min: 0
    },
    motivo: {
        type: String,
        required: true,
        trim: true
    },
    stockAnterior: {
        type: Number,
        required: true,
        min: 0
    },
    stockNuevo: {
        type: Number,
        required: true,
        min: 0
    },
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    fecha: {
        type: Date,
        default: Date.now
    },
    observaciones: {
        type: String,
        trim: true
    }
}, {
    timestamps: true,
    collection: 'movimientos_inventario'
});

// Índices para mejorar consultas
movimientoInventarioSchema.index({ producto: 1, fecha: -1 });
movimientoInventarioSchema.index({ tipo: 1, fecha: -1 });
movimientoInventarioSchema.index({ fecha: -1 });

// FIXED: Prevent OverwriteModelError
module.exports = mongoose.models.MovimientoInventario || mongoose.model('MovimientoInventario', movimientoInventarioSchema);