document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    // Configuración de URL base - cambiar según tu servidor
    const API_BASE_URL = window.location.origin; // Usa la URL actual en lugar de hardcodear

    // Mostrar nombre del admin
    const adminName = localStorage.getItem('nombre') || 'Administrador';
    const adminNameElement = document.getElementById('adminName');
    if (adminNameElement) {
        adminNameElement.textContent = `Bienvenido, ${adminName}`;
    }

    // Funcionalidad de Logout
    const logoutBtn = document.getElementById('logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
                localStorage.removeItem('token');
                localStorage.removeItem('nombre');
                localStorage.removeItem('correo');
                localStorage.removeItem('id');
                localStorage.removeItem('_id');
                localStorage.removeItem('realId');
                localStorage.removeItem('rol');
                window.location.href = '/index.html';
            }
        });
    }

    // Mostrar/Ocultar formulario de propiedades
    const addPropertyBtn = document.getElementById('addProperty');
    const propertyForm = document.getElementById('propertyForm');

    if (addPropertyBtn && propertyForm) {
        addPropertyBtn.addEventListener('click', () => {
            propertyForm.classList.remove('hidden');
        });
    }

    // Mostrar/Ocultar formulario de agentes
    const addAgentBtn = document.getElementById('addAgent');
    const agentForm = document.getElementById('agentForm');

    if (addAgentBtn && agentForm) {
        addAgentBtn.addEventListener('click', () => {
            agentForm.classList.remove('hidden');
        });
    }

    // Cargar propiedades - VERSIÓN CORREGIDA
    async function loadProperties() {
        try {
            const token = localStorage.getItem('token');
            
            console.log('Cargando propiedades...');
            
            if (!token) {
                console.error('No hay token de autenticación');
                return;
            }
            
            const response = await fetch(`${API_BASE_URL}/api/propiedades`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const properties = await response.json();
                console.log('Propiedades cargadas:', properties);
                
                const tbody = document.getElementById('propertiesTableBody');
                if (tbody) {
                    tbody.innerHTML = '';
                    
                    if (properties.length === 0) {
                        tbody.innerHTML = '<tr><td colspan="7" class="text-center p-3">No hay propiedades registradas</td></tr>';
                        return;
                    }
                    
                    properties.forEach(property => {
                        const row = `
                            <tr class="border-b">
                                <td class="p-3">${property.title || 'Sin título'}</td>
                                <td class="p-3">${property.location || 'Sin ubicación'}</td>
                                <td class="p-3">$${property.price || 0}</td>
                                <td class="p-3">${property.type === 'sale' ? 'Venta' : 'Alquiler'}</td>
                                <td class="p-3">${property.agent?.nombre || property.agent || 'Sin asignar'}</td>
                                <td class="p-3">${property.image ? `<img src="${property.image}" width="50" height="50" alt="Imagen propiedad" style="object-fit: cover;">` : 'Sin imagen'}</td>
                                <td class="p-3">
                                    <button class="btn btn-edit edit-property-btn" data-id="${property._id}">Editar</button>
                                    <button class="btn btn-delete delete-property-btn" data-id="${property._id}">Eliminar</button>
                                </td>
                            </tr>
                        `;
                        tbody.innerHTML += row;
                    });
                    
                    attachPropertyListeners();
                }
            } else {
                console.error('Error cargando propiedades:', response.status, response.statusText);
                const tbody = document.getElementById('propertiesTableBody');
                if (tbody) {
                    tbody.innerHTML = '<tr><td colspan="7" class="text-center p-3">Error cargando propiedades</td></tr>';
                }
            }
        } catch (error) {
            console.error('Error cargando propiedades:', error);
            const tbody = document.getElementById('propertiesTableBody');
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center p-3">Error de conexión</td></tr>';
            }
        }
    }

    // Cargar agentes - VERSIÓN CORREGIDA
    // Cargar agentes - VERSIÓN MEJORADA CON MÚLTIPLES ENDPOINTS
async function loadAgents() {
    try {
        const token = localStorage.getItem('token');
        
        console.log('Cargando agentes...');
        
        if (!token) {
            console.error('No hay token de autenticación');
            return;
        }
        
        // Lista de endpoints a intentar en orden de prioridad
        const endpointsToTry = [
            `${API_BASE_URL}/api/users?rol=agente`,
            `${API_BASE_URL}/api/usuarios/agentes`,
            `${API_BASE_URL}/api/agentes`,
            `${API_BASE_URL}/api/users/agentes`,
            `${API_BASE_URL}/api/auth/users?rol=agente`,
            `${API_BASE_URL}/api/users`, // Obtener todos los usuarios y filtrar después
        ];
        
        let agents = [];
        let response = null;
        let endpointWorked = false;
        
        for (const endpoint of endpointsToTry) {
            try {
                console.log(`Intentando endpoint: ${endpoint}`);
                response = await fetch(endpoint, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    console.log(`Endpoint ${endpoint} funcionó. Datos recibidos:`, data);
                    
                    // Si obtenemos todos los usuarios, filtrar solo los agentes
                    if (endpoint.includes('/api/users') && !endpoint.includes('rol=agente')) {
                        agents = Array.isArray(data) ? 
                            data.filter(user => user.rol === 'agente' || user.role === 'agente') : 
                            [];
                    } else {
                        agents = Array.isArray(data) ? data : [];
                    }
                    
                    endpointWorked = true;
                    break;
                }
            } catch (error) {
                console.log(`Endpoint ${endpoint} falló:`, error.message);
                continue;
            }
        }
        
        if (!endpointWorked) {
            throw new Error('Ningún endpoint de agentes está disponible');
        }
        
        console.log('Agentes procesados:', agents);
        
        const tbody = document.getElementById('agentsTableBody');
        if (tbody) {
            tbody.innerHTML = '';
            
            if (agents.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center p-3">No hay agentes registrados</td></tr>';
                return;
            }
            
            agents.forEach(agent => {
                const row = `
                    <tr class="border-b">
                        <td class="p-3">${agent._id || agent.id || 'N/A'}</td>
                        <td class="p-3">${agent.nombre || agent.username || agent.name || 'Sin nombre'}</td>
                        <td class="p-3">${agent.email || agent.correo || 'Sin email'}</td>
                        <td class="p-3">${agent.createdAt ? new Date(agent.createdAt).toLocaleDateString() : 'N/A'}</td>
                        <td class="p-3">
                            <button class="btn btn-delete delete-agent-btn" data-id="${agent._id || agent.id}">Eliminar</button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });
            
            attachAgentListeners();
        }
    } catch (error) {
        console.error('Error cargando agentes:', error);
        const tbody = document.getElementById('agentsTableBody');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center p-3">
                        <div class="text-red-600">
                            Error de conexión: ${error.message}
                            <br>
                            <small>Verifica que el servidor esté ejecutándose y que los endpoints estén configurados correctamente.</small>
                        </div>
                    </td>
                </tr>
            `;
        }
    }
}

    // Enviar formulario de propiedades
    const propertyFormSubmit = document.getElementById('propertyFormSubmit');
    if (propertyFormSubmit) {
        propertyFormSubmit.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const title = e.target.title.value.trim();
            const description = e.target.description.value.trim();
            const price = e.target.price.value.trim();
            const location = e.target.location.value.trim();
            const type = e.target.type.value;
            const agent = e.target.agent.value.trim();
            
            if (!title || !description || !price || !location || !type || !agent) {
                alert('Por favor completa todos los campos requeridos');
                return;
            }

            if (isNaN(price) || parseFloat(price) <= 0) {
                alert('Por favor ingresa un precio válido');
                return;
            }

            const formData = new FormData();
            formData.append('title', title);
            formData.append('description', description);
            formData.append('price', parseFloat(price));
            formData.append('location', location);
            formData.append('type', type);
            formData.append('agent', agent);
            
            const imageFile = e.target.image.files[0];
            if (imageFile) {
                const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
                if (!allowedTypes.includes(imageFile.type)) {
                    alert('Por favor selecciona una imagen válida (JPG, PNG, GIF)');
                    return;
                }
                
                if (imageFile.size > 5 * 1024 * 1024) {
                    alert('La imagen no debe superar los 5MB');
                    return;
                }
                
                formData.append('image', imageFile);
            }

            try {
                const token = localStorage.getItem('token');
                
                const response = await fetch(`${API_BASE_URL}/api/propiedades/add`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                });

                if (response.ok) {
                    const data = await response.json();
                    console.log('Propiedad creada:', data);
                    alert('Propiedad agregada exitosamente');
                    e.target.reset();
                    if (propertyForm) propertyForm.classList.add('hidden');
                    loadProperties();
                } else {
                    let errorMessage = 'Error al agregar propiedad';
                    try {
                        const errorData = await response.json();
                        errorMessage = errorData.error || errorData.message || errorMessage;
                    } catch (parseError) {
                        errorMessage = `Error del servidor: ${response.status} ${response.statusText}`;
                    }
                    throw new Error(errorMessage);
                }
            } catch (error) {
                console.error('Error:', error);
                alert(`Error: ${error.message}`);
            }
        });
    }

    // Enviar formulario de agentes
    const agentFormSubmit = document.getElementById('agentFormSubmit');
    if (agentFormSubmit) {
        agentFormSubmit.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const username = e.target.username.value.trim();
            const email = e.target.email.value.trim();
            const password = e.target.password.value;
            
            if (!username || !email || !password) {
                alert('Por favor completa todos los campos');
                return;
            }

            try {
                const token = localStorage.getItem('token');
                
                const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        nombre: username,
                        email: email,
                        password: password,
                        rol: 'agente'
                    })
                });

                if (response.ok) {
                    const data = await response.json();
                    console.log('Agente creado:', data);
                    alert('Agente agregado exitosamente');
                    e.target.reset();
                    if (agentForm) agentForm.classList.add('hidden');
                    loadAgents();
                } else {
                    const errorData = await response.json();
                    throw new Error(errorData.error || errorData.message || 'Error al crear agente');
                }
            } catch (error) {
                console.error('Error:', error);
                alert(`Error: ${error.message}`);
            }
        });
    }

    // Listeners para propiedades
    function attachPropertyListeners() {
        document.querySelectorAll('.edit-property-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.id;
                const newTitle = prompt('Nuevo título:');
                if (!newTitle || !newTitle.trim()) return;
                
                const newPrice = prompt('Nuevo precio:');
                const newDescription = prompt('Nueva descripción:');
                
                if (newPrice && (isNaN(newPrice) || parseFloat(newPrice) <= 0)) {
                    alert('Por favor ingresa un precio válido');
                    return;
                }

                try {
                    const token = localStorage.getItem('token');
                    const updateData = {
                        title: newTitle.trim()
                    };
                    
                    if (newPrice && newPrice.trim()) {
                        updateData.price = parseFloat(newPrice);
                    }
                    
                    if (newDescription && newDescription.trim()) {
                        updateData.description = newDescription.trim();
                    }
                    
                    const response = await fetch(`${API_BASE_URL}/api/propiedades/update/${id}`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify(updateData)
                    });

                    if (response.ok) {
                        alert('Propiedad actualizada exitosamente');
                        loadProperties();
                    } else {
                        const data = await response.json();
                        throw new Error(data.error || 'Error al actualizar propiedad');
                    }
                } catch (error) {
                    console.error('Error:', error);
                    alert(`Error: ${error.message}`);
                }
            });
        });

        document.querySelectorAll('.delete-property-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.id;
                if (!confirm('¿Estás seguro de eliminar esta propiedad?')) return;

                try {
                    const token = localStorage.getItem('token');
                    const response = await fetch(`${API_BASE_URL}/api/propiedades/delete/${id}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    });

                    if (response.ok) {
                        alert('Propiedad eliminada exitosamente');
                        loadProperties();
                    } else {
                        const data = await response.json();
                        throw new Error(data.error || 'Error al eliminar propiedad');
                    }
                } catch (error) {
                    console.error('Error:', error);
                    alert(`Error: ${error.message}`);
                }
            });
        });
    }

    // Listeners para agentes
// Listeners para agentes - VERSIÓN MEJORADA
function attachAgentListeners() {
    document.querySelectorAll('.delete-agent-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            if (!confirm('¿Estás seguro de eliminar este agente?')) return;

            try {
                const token = localStorage.getItem('token');
                
                // Lista de endpoints para eliminar agentes
                const deleteEndpoints = [
                    `${API_BASE_URL}/api/users/${id}`,
                    `${API_BASE_URL}/api/usuarios/delete/${id}`,
                    `${API_BASE_URL}/api/agentes/${id}`,
                    `${API_BASE_URL}/api/auth/users/${id}`,
                    `${API_BASE_URL}/api/usuarios/${id}`
                ];
                
                let deleteSuccessful = false;
                let lastError = null;
                
                for (const endpoint of deleteEndpoints) {
                    try {
                        console.log(`Intentando eliminar con endpoint: ${endpoint}`);
                        const response = await fetch(endpoint, {
                            method: 'DELETE',
                            headers: {
                                'Authorization': `Bearer ${token}`
                            }
                        });
                        
                        if (response.ok) {
                            console.log(`Eliminación exitosa con endpoint: ${endpoint}`);
                            deleteSuccessful = true;
                            break;
                        } else {
                            const errorData = await response.json().catch(() => ({}));
                            lastError = errorData.error || errorData.message || `Error ${response.status}`;
                            console.log(`Endpoint ${endpoint} falló: ${lastError}`);
                        }
                    } catch (error) {
                        lastError = error.message;
                        console.log(`Endpoint ${endpoint} falló con excepción: ${error.message}`);
                        continue;
                    }
                }
                
                if (deleteSuccessful) {
                    alert('Agente eliminado exitosamente');
                    loadAgents();
                } else {
                    throw new Error(lastError || 'No se pudo eliminar el agente con ningún endpoint disponible');
                }
            } catch (error) {
                console.error('Error eliminando agente:', error);
                alert(`Error: ${error.message}`);
            }
        });
    });
}

    // Cargar datos al iniciar
    setTimeout(() => {
        console.log('Iniciando carga de datos del admin...');
        loadProperties();
        loadAgents();
    }, 100);
});