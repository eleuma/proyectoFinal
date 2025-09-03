// models/Categoria.js
const mongoose = require('mongoose');

const categoriaSchema = new mongoose.Schema({
    nombre: { 
        type: String, 
        required: true, 
        unique: true,
        trim: true
    },
    descripcion: {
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
categoriaSchema.index({ nombre: 1 });
categoriaSchema.index({ activo: 1 });

module.exports = mongoose.models.Categoria || mongoose.model('Categoria', categoriaSchema);