// client.js
document.addEventListener('DOMContentLoaded', function() {
    console.log('Client.js cargado correctamente');

    // Mostrar/ocultar loader
    function showLoader() {
        document.querySelector('.loader').classList.add('active');
    }

    function hideLoader() {
        document.querySelector('.loader').classList.remove('active');
    }

    // Función para mostrar mensajes
    function showMessage(message, type = 'info') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.innerHTML = `
            <div style="
                position: fixed;
                top: 20px;
                right: 20px;
                background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
                color: white;
                padding: 15px 25px;
                border-radius: 10px;
                box-shadow: 0 5px 15px rgba(0,0,0,0.2);
                z-index: 10000;
                max-width: 400px;
                animation: slideIn 0.3s ease;
            ">
                ${message}
                <button onclick="this.parentElement.parentElement.remove()" style="
                    background: none;
                    border: none;
                    color: white;
                    float: right;
                    cursor: pointer;
                    margin-left: 10px;
                    font-size: 16px;
                ">×</button>
            </div>
        `;
        document.body.appendChild(messageDiv);

        // Auto-remover después de 5 segundos
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.remove();
            }
        }, 5000);
    }

    // Manejar formulario de registro
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        console.log('Formulario de registro encontrado');
        
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault(); // Prevenir envío normal del formulario
            console.log('Formulario enviado');

            showLoader();

            try {
                // Obtener datos del formulario
                const formData = new FormData(this);
                const userData = {
                    nombre: formData.get('nombre'),
                    email: formData.get('email'),
                    password: formData.get('password'),
                    rol: formData.get('rol')
                };

                // Agregar clave de administrador si es necesario
                if (userData.rol === 'Administrador') {
                    userData.adminKey = formData.get('adminKey');
                }

                console.log('Datos a enviar:', userData);

                // Validaciones básicas
                if (!userData.nombre || !userData.email || !userData.password || !userData.rol) {
                    throw new Error('Todos los campos son requeridos');
                }

                if (userData.rol === 'Administrador' && !userData.adminKey) {
                    throw new Error('La clave de administrador es requerida');
                }

                // Enviar datos al servidor
                const response = await fetch('/api/usuarios/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(userData)
                });

                console.log('Respuesta del servidor:', response.status);

                const result = await response.json();
                console.log('Datos de respuesta:', result);

                if (response.ok) {
                    showMessage('¡Usuario registrado exitosamente! Redirigiendo al login...', 'success');
                    
                    // Limpiar formulario
                    registerForm.reset();
                    
                    // Redirigir después de 2 segundos
                    setTimeout(() => {
                        window.location.href = '/login.html';
                    }, 2000);
                } else {
                    throw new Error(result.error || 'Error en el registro');
                }

            } catch (error) {
                console.error('Error en el registro:', error);
                showMessage(error.message, 'error');
            } finally {
                hideLoader();
            }
        });
    }

    // Manejar formulario de login
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        console.log('Formulario de login encontrado');
        
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            console.log('Login enviado');

            showLoader();

            try {
                const formData = new FormData(this);
                const loginData = {
                    email: formData.get('email'),
                    password: formData.get('password')
                };

                console.log('Datos de login:', { email: loginData.email, password: '***' });

                const response = await fetch('/api/usuarios/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(loginData)
                });

                const result = await response.json();
                console.log('Respuesta login:', result);

                if (response.ok) {
                    showMessage('¡Login exitoso! Redirigiendo...', 'success');
                    
                    // Guardar token en localStorage si existe
                    if (result.token) {
                        localStorage.setItem('token', result.token);
                        localStorage.setItem('user', JSON.stringify(result.user));
                    }

                    // Redirigir según el rol
                    setTimeout(() => {
                        if (result.user.rol === 'Administrador') {
                            window.location.href = '/dashboard_admin.html';
                        } else {
                            window.location.href = '/dashboard.html';
                        }
                    }, 1500);
                } else {
                    throw new Error(result.error || 'Error en el login');
                }

            } catch (error) {
                console.error('Error en login:', error);
                showMessage(error.message, 'error');
            } finally {
                hideLoader();
            }
        });
    }

    // Función para realizar logout
    window.logout = function() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        showMessage('Sesión cerrada correctamente', 'info');
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 1000);
    };

    // Función para verificar autenticación
    window.checkAuth = function() {
        const token = localStorage.getItem('token');
        const user = localStorage.getItem('user');
        
        if (!token || !user) {
            showMessage('Necesitas iniciar sesión', 'error');
            setTimeout(() => {
                window.location.href = '/login.html';
            }, 1500);
            return false;
        }
        
        return JSON.parse(user);
    };

    // API helper function
    window.apiCall = async function(endpoint, method = 'GET', data = null) {
        const token = localStorage.getItem('token');
        
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            }
        };

        if (token) {
            options.headers['Authorization'] = `Bearer ${token}`;
        }

        if (data) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(endpoint, options);
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || `HTTP error! status: ${response.status}`);
            }
            
            return result;
        } catch (error) {
            console.error('API Call error:', error);
            throw error;
        }
    };

    // Validación en tiempo real para el email
    const emailInputs = document.querySelectorAll('input[type="email"]');
    emailInputs.forEach(input => {
        input.addEventListener('blur', function() {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const formGroup = this.closest('.form-group');
            
            if (this.value && !emailRegex.test(this.value)) {
                formGroup.classList.add('error');
                formGroup.classList.remove('success');
            } else if (this.value) {
                formGroup.classList.remove('error');
                formGroup.classList.add('success');
            }
        });
    });

    // Validación en tiempo real para contraseñas
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    passwordInputs.forEach(input => {
        input.addEventListener('blur', function() {
            const formGroup = this.closest('.form-group');
            
            if (this.value && this.value.length < 6) {
                formGroup.classList.add('error');
                formGroup.classList.remove('success');
            } else if (this.value) {
                formGroup.classList.remove('error');
                formGroup.classList.add('success');
            }
        });
    });

    console.log('Client.js inicializado correctamente');
});