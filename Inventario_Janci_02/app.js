// app.js - Versión corregida
const express = require('express');
const http = require('http');
const { connectDB, checkConnection } = require('./connection/database');
const path = require('path');
const multer = require('multer');
const mongoose = require('mongoose');

// Importar modelos
const User = require('./models/User');
const Producto = require('./models/producto');
const Categoria = require('./models/categoria');
const Proveedor = require('./models/proveedor');
const MovimientoInventario = require('./models/movimientoInventario');

// Importar rutas - CORREGIDO: Mover después de los modelos
const userRoutes = require('./routes/userRoutes');

module.exports = {
    User,
    Producto,
    Categoria,
    Proveedor,
    MovimientoInventario
};

// Configuración del servidor       
const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);

// Configuración de multer para subir archivos
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Middleware de logging mejorado
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url}`);
    
    if (process.env.NODE_ENV !== 'production') {
        console.log('Headers:', req.headers);
        if (req.body && Object.keys(req.body).length > 0) {
            console.log('Body:', { 
                ...req.body, 
                password: req.body.password ? '***' : undefined 
            });
        }
    }
    next();
});

// Middleware principal
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Servir archivos estáticos
app.use('/chatsocketio', express.static(path.join(__dirname, 'frontend', 'chatsocketio')));
app.use(express.static(path.join(__dirname, 'frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rutas de la API
app.use('/api/usuarios', userRoutes);

// Función para generar IDs de usuario únicos
const generateUserId = async (rol) => {
    let prefix;
    switch (rol) {
        case 'Administrador':
            prefix = 'ADM';
            break;
        case 'Empleado':
            prefix = 'EMP';
            break;
        default:
            throw new Error('Rol no válido');
    }

    const count = await User.countDocuments({ rol });
    const number = (count + 1).toString().padStart(3, '0');
    return `${prefix}-${number}`;
};

// APIs del inventario

// Obtener todos los productos
app.get('/api/productos', async (req, res) => {
    try {
        const productos = await Producto.find({ activo: true })
            .populate('categoria', 'nombre')
            .populate('proveedor', 'nombre')
            .sort({ fechaCreacion: -1 });
        res.json(productos);
    } catch (error) {
        console.error('Error al obtener productos:', error);
        res.status(500).json({ error: 'Error al obtener productos' });
    }
});

// Agregar producto
app.post('/api/productos/add', async (req, res) => {
    try {
        const producto = new Producto({
            codigo: req.body.codigo,
            nombre: req.body.nombre,
            descripcion: req.body.descripcion,
            categoria: req.body.categoria,
            proveedor: req.body.proveedor,
            precio: req.body.precio,
            stock: req.body.stock || 0,
            stockMinimo: req.body.stockMinimo || 5
        });
        
        await producto.save();
        
        if (producto.stock > 0) {
            const movimiento = new MovimientoInventario({
                producto: producto._id,
                tipo: 'entrada',
                cantidad: producto.stock,
                motivo: 'Stock inicial',
                stockAnterior: 0,
                stockNuevo: producto.stock
            });
            await movimiento.save();
        }
        
        res.json({ message: 'Producto agregado exitosamente', producto });
    } catch (error) {
        console.error('Error al agregar producto:', error);
        if (error.code === 11000) {
            res.status(400).json({ error: 'El código del producto ya existe' });
        } else {
            res.status(500).json({ error: 'Error al agregar producto' });
        }
    }
});

// Actualizar stock de producto
app.put('/api/productos/stock/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { cantidad, tipo, motivo } = req.body;
        
        const producto = await Producto.findById(id);
        if (!producto) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }
        
        const stockAnterior = producto.stock;
        let stockNuevo;
        
        switch (tipo) {
            case 'entrada':
                stockNuevo = stockAnterior + cantidad;
                break;
            case 'salida':
                stockNuevo = Math.max(0, stockAnterior - cantidad);
                break;
            case 'ajuste':
                stockNuevo = cantidad;
                break;
            default:
                return res.status(400).json({ error: 'Tipo de movimiento no válido' });
        }
        
        producto.stock = stockNuevo;
        producto.fechaActualizacion = new Date();
        await producto.save();
        
        const movimiento = new MovimientoInventario({
            producto: id,
            tipo,
            cantidad: Math.abs(stockNuevo - stockAnterior),
            motivo: motivo || 'Movimiento manual',
            stockAnterior,
            stockNuevo
        });
        await movimiento.save();
        
        res.json({ 
            message: 'Stock actualizado exitosamente', 
            stockAnterior, 
            stockNuevo 
        });
    } catch (error) {
        console.error('Error al actualizar stock:', error);
        res.status(500).json({ error: 'Error al actualizar stock' });
    }
});

// Obtener categorías
app.get('/api/categorias', async (req, res) => {
    try {
        const categorias = await Categoria.find({ activo: true })
            .sort({ nombre: 1 });
        res.json(categorias);
    } catch (error) {
        console.error('Error al obtener categorías:', error);
        res.status(500).json({ error: 'Error al obtener categorías' });
    }
});

// Obtener proveedores
app.get('/api/proveedores', async (req, res) => {
    try {
        const proveedores = await Proveedor.find({ activo: true })
            .sort({ nombre: 1 });
        res.json(proveedores);
    } catch (error) {
        console.error('Error al obtener proveedores:', error);
        res.status(500).json({ error: 'Error al obtener proveedores' });
    }
});

// Endpoint de prueba mejorado
app.get('/test', async (req, res) => {
    try {
        const dbStatus = checkConnection();
        const userCount = await User.countDocuments();
        const productCount = await Producto.countDocuments();
        
        res.json({ 
            message: 'Servidor funcionando correctamente!', 
            timestamp: new Date().toISOString(),
            database: {
                status: dbStatus,
                users: userCount,
                products: productCount
            }
        });
    } catch (error) {
        res.status(500).json({ 
            message: 'Servidor funcionando pero hay problemas con la BD', 
            timestamp: new Date().toISOString(),
            error: error.message 
        });
    }
});

// Endpoint para verificar estado de la base de datos
app.get('/api/status', async (req, res) => {
    try {
        const dbStatus = checkConnection();
        const collections = await mongoose.connection.db.listCollections().toArray();
        
        res.json({
            database: {
                status: dbStatus,
                name: mongoose.connection.name,
                collections: collections.map(col => col.name)
            },
            server: {
                uptime: process.uptime(),
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Función principal para iniciar el servidor
async function startServer() {
    try {
        console.log('Iniciando servidor...');
        
        await connectDB();
        console.log('✅ Conexión a MongoDB exitosa');
        
        server.listen(PORT, () => {
            console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);
            console.log(`📊 Panel de estado: http://localhost:${PORT}/api/status`);
            console.log(`🧪 Prueba: http://localhost:${PORT}/test`);
        });
        
    } catch (err) {
        console.error('❌ Fallo al iniciar el servidor:', err);
        process.exit(1);
    }
}

// Manejo de errores no capturados
process.on('unhandledRejection', (err) => {
    console.error('Promesa rechazada no manejada:', err);
    process.exit(1);
});

process.on('uncaughtException', (err) => {
    console.error('Excepción no capturada:', err);
    process.exit(1);
});

// Iniciar el servidor
startServer();