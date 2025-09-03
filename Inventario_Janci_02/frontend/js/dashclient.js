document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    // Mostrar nombre del cliente
    const clientName = localStorage.getItem('nombre') || 'Cliente';
    document.getElementById('clientName').textContent = `Bienvenido, ${clientName}`;

    // Funcionalidad de Logout
    const logoutBtn = document.getElementById('logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
                localStorage.removeItem('token');
                localStorage.removeItem('nombre');
                localStorage.removeItem('correo');
                localStorage.removeItem('id');
                localStorage.removeItem('rol');
                window.location.href = '/index.html';
            }
        });
    }

    // Cargar propiedades disponibles
    async function loadProperties() {
        try {
            const response = await fetch('http://localhost:3000/api/propiedades', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            const properties = await response.json();
            const propertiesList = document.getElementById('propertiesList');
            const visitPropertySelect = document.getElementById('visitPropertySelect');

            if (propertiesList) {
                propertiesList.innerHTML = '';
                properties.forEach(property => {
                    const div = document.createElement('div');
                    div.className = 'bg-gray-50 p-4 rounded-lg shadow';
                    div.innerHTML = `
                        <h3 class="text-lg font-semibold">${property.title}</h3>
                        <p>Precio: $${property.price}</p>
                        <p>Ubicación: ${property.location}</p>
                    `;
                    propertiesList.appendChild(div);
                });
            }

            if (visitPropertySelect) {
                visitPropertySelect.innerHTML = '<option value="">Seleccionar propiedad</option>';
                properties.forEach(property => {
                    const option = document.createElement('option');
                    option.value = property._id;
                    option.textContent = property.title;
                    visitPropertySelect.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error cargando propiedades:', error);
        }
    }

    // Cargar agentes para el formulario de visita
    // Cargar agentes para el formulario de visita
async function loadAgents() {
    try {
        const response = await fetch('http://localhost:3000/api/usuarios/agents', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        // Verificar si la respuesta es exitosa
        if (!response.ok) {
            if (response.status === 403) {
                console.error('Error 403: No tienes permisos para acceder a esta información');
                return;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // Verificar que data y data.users existan antes de usar filter
        if (!data || !data.users || !Array.isArray(data.users)) {
            console.error('La respuesta no contiene usuarios válidos:', data);
            return;
        }

        const agents = data.users.filter(user => user.rol === 'Agente');
        const visitAgentSelect = document.getElementById('visitAgentSelect');

        if (visitAgentSelect) {
            visitAgentSelect.innerHTML = '<option value="">Seleccionar agente</option>';
            agents.forEach(agent => {
                const option = document.createElement('option');
                option.value = agent.id;
                option.textContent = agent.nombre;
                visitAgentSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error cargando agentes:', error);
        
        // Mostrar mensaje de error al usuario
        const visitAgentSelect = document.getElementById('visitAgentSelect');
        if (visitAgentSelect) {
            visitAgentSelect.innerHTML = '<option value="">Error cargando agentes</option>';
        }
    }
}

    // Agendar visitas
    const scheduleForm = document.getElementById('scheduleForm');
    if (scheduleForm) {
        scheduleForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const data = {
                client: localStorage.getItem('nombre'),
                clientId: localStorage.getItem('id'),
                property: e.target.property.options[e.target.property.selectedIndex].text,
                propertyId: e.target.property.value,
                agent: e.target.agent.value,
                date: e.target.date.value,
                time: e.target.time.value,
                status: 'Pendiente'
            };
            socket.emit('scheduleVisit', data);
            e.target.reset();
            loadVisits();
        });
    }

    // Cargar contratos
    async function loadContracts() {
        try {
            const clientId = localStorage.getItem('id');
            const response = await fetch(`http://localhost:3000/api/propiedades/contracts/client/${clientId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                const contracts = await response.json();
                const tbody = document.getElementById('contractTableBody');
                if (tbody) {
                    tbody.innerHTML = '';
                    contracts.forEach(contract => {
                        const row = `
                            <tr class="border-b">
                                <td class="p-3">${contract.propertyTitle}</td>
                                <td class="p-3">${contract.status}</td>
                                <td class="p-3">
                                    <button class="download-btn bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded mr-2" data-id="${contract._id}">Descargar PDF</button>
                                    <input type="file" class="upload-signed hidden" data-id="${contract._id}" accept="application/pdf">
                                    <button class="upload-btn bg-green-500 hover:bg-green-600 text-white px-2 py-1 around" data-id="${contract._id}">Subir Contrato Firmado</button>
                                </td>
                            </tr>
                        `;
                        tbody.innerHTML += row;
                    });

                    // Añadir listeners para descargar y subir PDF
                    document.querySelectorAll('.download-btn').forEach(btn => {
                        btn.addEventListener('click', async () => {
                            const contractId = btn.dataset.id;
                            try {
                                const response = await fetch(`http://localhost:3000/api/propiedades/contract/pdf/${contractId}`, {
                                    headers: {
                                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                                    }
                                });
                                const blob = await response.blob();
                                const url = window.URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `contrato-${contractId}.pdf`;
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                            } catch (error) {
                                console.error('Error descargando PDF:', error);
                                alert('Error al descargar el PDF');
                            }
                        });
                    });

                    document.querySelectorAll('.upload-btn').forEach(btn => {
                        btn.addEventListener('click', () => {
                            const contractId = btn.dataset.id;
                            const uploadInput = document.querySelector(`.upload-signed[data-id="${contractId}"]`);
                            uploadInput.click();
                        });
                    });

                    document.querySelectorAll('.upload-signed').forEach(input => {
                        input.addEventListener('change', async (e) => {
                            const contractId = input.dataset.id;
                            const file = e.target.files[0];
                            if (!file) return;

                            const formData = new FormData();
                            formData.append('signedContract', file);

                            try {
                                const response = await fetch(`http://localhost:3000/api/propiedades/contract/upload-signed/${contractId}`, {
                                    method: 'POST',
                                    headers: {
                                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                                    },
                                    body: formData
                                });

                                if (response.ok) {
                                    alert('Contrato firmado subido exitosamente');
                                    loadContracts();
                                } else {
                                    const data = await response.json();
                                    throw new Error(data.error || 'Error al subir contrato firmado');
                                }
                            } catch (error) {
                                console.error('Error:', error);
                                alert(`Error: ${error.message}`);
                            }
                        });
                    });
                }
            }
        } catch (error) {
            console.error('Error cargando contratos:', error);
        }
    }

    // Cargar visitas del cliente
    async function loadVisits() {
        try {
            const clientId = localStorage.getItem('id');
            const response = await fetch(`http://localhost:3000/api/visits/client/${clientId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                const visits = await response.json();
                const tbody = document.getElementById('visitTableBody');
                if (tbody) {
                    tbody.innerHTML = '';
                    visits.forEach(visit => {
                        const row = `
                            <tr class="border-b">
                                <td class="p-3">${visit.property}</td>
                                <td class="p-3">${visit.date}</td>
                                <td class="p-3">${visit.time || 'N/A'}</td>
                                <td class="p-3">${visit.status}</td>
                            </tr>
                        `;
                        tbody.innerHTML += row;
                    });
                }
            }
        } catch (error) {
            console.error('Error cargando visitas:', error);
        }
    }

    // Recibir contratos
    socket.on('receiveContract', (data) => {
        loadContracts();
    });

    // Recibir actualizaciones de estado de visitas
    socket.on('visitStatusUpdated', (data) => {
        loadVisits();
    });

    // Cargar datos al iniciar
    loadProperties();
    loadAgents();
    loadContracts();
    loadVisits();
});