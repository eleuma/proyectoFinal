// models/Producto.js
const mongoose = require('mongoose');

const productoSchema = new mongoose.Schema({
    codigo: { 
        type: String, 
        required: true, 
        unique: true,
        uppercase: true,
        trim: true
    },
    nombre: { 
        type: String, 
        required: true,
        trim: true
    },
    descripcion: {
        type: String,
        trim: true
    },
    categoria: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Categoria',
        required: true
    },
    proveedor: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Proveedor',
        required: true
    },
    precio: { 
        type: Number, 
        required: true,
        min: 0
    },
    stock: { 
        type: Number, 
        default: 0,
        min: 0
    },
    stockMinimo: { 
        type: Number, 
        default: 5,
        min: 0
    },
    activo: { 
        type: Boolean, 
        default: true 
    },
    fechaCreacion: { 
        type: Date, 
        default: Date.now 
    },
    fechaActualizacion: { 
        type: Date, 
        default: Date.now 
    }
}, {
    timestamps: true // Esto añade automáticamente createdAt y updatedAt
});

// Middleware para actualizar fechaActualizacion
productoSchema.pre('save', function(next) {
    if (!this.isNew) {
        this.fechaActualizacion = new Date();
    }
    next();
});

// Índices para mejorar rendimiento
productoSchema.index({ codigo: 1 });
productoSchema.index({ nombre: 1 });
productoSchema.index({ categoria: 1 });
productoSchema.index({ activo: 1 });

module.exports = mongoose.models.Producto || mongoose.model('Producto', productoSchema);