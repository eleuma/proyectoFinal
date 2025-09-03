require('dotenv').config();
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User'); // CORREGIDO: Mayúscula en User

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
        case 'Cliente':
            prefix = 'CLI';
            break;
        default:
            throw new Error('Rol no válido');
    }

    const count = await User.countDocuments({ rol });
    const number = (count + 1).toString().padStart(3, '0');
    return `${prefix}-${number}`;
};

// REGISTRO - SIN AUTENTICACIÓN REQUERIDA
router.post('/register', async (req, res) => {
    try {
        console.log('📝 Datos recibidos para registro:', req.body);
        
        const { email, password, nombre, rol, adminKey } = req.body;

        // Validaciones básicas
        if (!email || !password || !nombre || !rol) {
            console.log('❌ Faltan campos requeridos');
            return res.status(400).json({ 
                error: 'Todos los campos son requeridos',
                received: { email: !!email, password: !!password, nombre: !!nombre, rol: !!rol }
            });
        }

        // Validar clave de administrador si es necesario
        if (rol === 'Administrador') {
            if (!adminKey || adminKey !== 'JANCI') {
                console.log('❌ Clave de administrador incorrecta');
                return res.status(403).json({ error: 'Clave de administrador incorrecta' });
            }
        }

        // Verificar si el email ya existe
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            console.log('❌ Email ya existe:', email);
            return res.status(400).json({ error: 'El email ya está registrado' });
        }

        // Generar ID único
        const id = await generateUserId(rol);
        console.log('✅ ID generado:', id);

        // Crear nuevo usuario
        const newUser = new User({ 
            id,
            email, 
            password, // El modelo ya tiene el pre-save hook para encriptar
            nombre, 
            rol 
        });

        console.log('💾 Intentando guardar usuario:', {
            id: newUser.id,
            email: newUser.email,
            nombre: newUser.nombre,
            rol: newUser.rol
        });

        await newUser.save();
        console.log('✅ Usuario guardado exitosamente en la base de datos');

        // Verificar que se guardó
        const savedUser = await User.findOne({ email });
        console.log('🔍 Usuario encontrado después de guardar:', savedUser ? 'SÍ' : 'NO');

        res.status(201).json({
            message: 'Usuario registrado exitosamente',
            user: { 
                id: newUser.id,
                email: newUser.email, 
                nombre: newUser.nombre, 
                rol: newUser.rol 
            },
            redirectTo: '/login.html'
        });

    } catch (error) {
        console.error('❌ Error al registrar usuario:', error);
        console.error('Stack trace:', error.stack);
        res.status(500).json({ 
            error: 'Error interno del servidor', 
            details: error.message 
        });
    }
});

// LOGIN - SIN AUTENTICACIÓN REQUERIDA
router.post('/login', async (req, res) => {
    try {
        console.log('🔐 Intento de login:', req.body);
        
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email y contraseña son requeridos' });
        }

        // Buscar usuario
        const user = await User.findOne({ email });
        if (!user) {
            console.log('❌ Usuario no encontrado:', email);
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        // Verificar contraseña
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            console.log('❌ Contraseña incorrecta para:', email);
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        console.log('✅ Login exitoso para:', user.email);
        
        // Generar token JWT (básico)
        const token = jwt.sign(
            { id: user._id, email: user.email, rol: user.rol },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Inicio de sesión exitoso',
            token,
            user: { 
                id: user.id,
                email: user.email, 
                nombre: user.nombre, 
                rol: user.rol 
            }
        });

    } catch (error) {
        console.error('❌ Error en login:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// OBTENER TODOS LOS USUARIOS (para testing)
router.get('/', async (req, res) => {
    try {
        const users = await User.find({}, '-password');
        console.log(`📊 Total usuarios encontrados: ${users.length}`);
        res.json(users);
    } catch (error) {
        console.error('❌ Error al obtener usuarios:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// ENDPOINT DE PRUEBA - Verificar conexión
router.get('/test', async (req, res) => {
    try {
        const userCount = await User.countDocuments();
        const users = await User.find({}, 'id nombre email rol');
        
        res.json({
            message: 'Conexión exitosa',
            totalUsers: userCount,
            users: users
        });
    } catch (error) {
        console.error('❌ Error en test:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;