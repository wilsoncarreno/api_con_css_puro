// URL de la API pública
const API_URL = "https://todoapitest.juansegaliz.com/Todos";

fetch("https://todoapitest.juansegaliz.com/Todos")
  .then(res => {
    if (!res.ok) {
      throw new Error("Error HTTP: " + res.status);
    }
    return res.json();
  })
  .then(data => {
    console.log("Tareas:", data);
    
  })
  .catch(error => {
    console.error("Error al cargar tareas:", error);
  });
// Variables globales
let tareas = [];
let tareaEditando = null;

// Elementos del DOM
const modal = document.getElementById('modal');
const btnNuevaTarea = document.getElementById('btnNuevaTarea');
const btnCancelar = document.getElementById('btnCancelar');
const closeModal = document.querySelector('.close');
const formTarea = document.getElementById('formTarea');
const cuerpoTareas = document.getElementById('cuerpoTareas');
const modalTitulo = document.getElementById('modalTitulo');
const estadoGroup = document.getElementById('estadoGroup');

// Eventos
btnNuevaTarea.addEventListener('click', abrirModalNuevo);
btnCancelar.addEventListener('click', cerrarModal);
closeModal.addEventListener('click', cerrarModal);
formTarea.addEventListener('submit', guardarTarea);
window.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });

// Inicializar
init();


async function init() {
    await cargarTareas();
    
}
mostrarTareas();
async function cargarTareas() {
  try {
    const response = await fetch("https://todoapitest.juansegaliz.com/Todos");
    if (!response.ok) {
      throw new Error("Error HTTP: " + response.status);
    }
    const result = await response.json();
    console.log("Tareas recibidas:", result.data); // <-- Aquí
    if (result.code === 200 && Array.isArray(result.data)) {
      tareas = result.data;
      mostrarTareas();
    } else {
      mostrarError("Respuesta inesperada: " + JSON.stringify(result));
    }
  } catch (error) {
    mostrarError("Error al cargar tareas: " + error.message);
  }
}
// Cargar todas las tareas
/*async function cargarTareas() {
  try {
    const response = await fetch("https://todoapitest.juansegaliz.com/Todos");

    if (!response.ok) {
      throw new Error("Error HTTP: " + response.status);
    }

    const result = await response.json();

    // Como la API devuelve un array directamente
    if (Array.isArray(result)) {
      tareas = result;
      mostrarTareas();
    } else {
      mostrarError("Error al cargar tareas");
    }
  } catch (error) {
    mostrarError("Error al cargar tareas: " + error.message);
  }
}*/

// Mostrar tareas en la tabla
function mostrarTareas() {
    cuerpoTareas.innerHTML = '';
    if (tareas.length === 0) {
        cuerpoTareas.innerHTML = `<tr><td colspan="7" class="loading">No hay tareas disponibles.</td></tr>`;
        return;
    }
    tareas.forEach(tarea => {
        cuerpoTareas.innerHTML += `
            <tr>
                <td>${tarea.id}</td>
                <td><strong>${escapeHtml(tarea.title)}</strong></td>
                <td>${escapeHtml(tarea.description || '')}</td>
                <td><span class="priority-badge priority-${tarea.priority}">Prioridad ${tarea.priority}</span></td>
                <td>${tarea.dueAt ? formatearFecha(tarea.dueAt) : '-'}</td>
                <td>
                    <span class="badge ${tarea.isCompleted ? 'badge-completada' : 'badge-pendiente'}">
                        <i class="fa-regular fa-clock"></i>
                        ${tarea.isCompleted ? 'COMPLETADA' : 'PENDIENTE'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-small btn-success" title="Completar" onclick="marcarCompletada(${tarea.id})">
                        <i class="fa-solid fa-check"></i>
                    </button>
                    <button class="btn btn-small btn-warning" title="Editar" onclick="editarTarea(${tarea.id})">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-small btn-danger" title="Eliminar" onclick="eliminarTarea(${tarea.id})">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

// Abrir modal para nueva tarea
function abrirModalNuevo() {
    tareaEditando = null;
    modalTitulo.textContent = 'Nueva Tarea';
    estadoGroup.style.display = 'none';
    formTarea.reset();
    modal.classList.add('active');
}

// Abrir modal para editar tarea
async function editarTarea(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        const result = await response.json();
        
        // Cambia aquí la condición
        if ((result.code === 200 || result.code === 0) && result.data) {
            tareaEditando = result.data;
            modalTitulo.textContent = 'Editar Tarea';
            estadoGroup.style.display = 'block';
            
            document.getElementById('titulo').value = tareaEditando.title;
            document.getElementById('descripcion').value = tareaEditando.description || '';
            document.getElementById('prioridad').value = tareaEditando.priority;
            document.getElementById('isCompleted').checked = tareaEditando.isCompleted;
            
            if (tareaEditando.dueAt) {
                const fecha = new Date(tareaEditando.dueAt);
                const fechaLocal = new Date(fecha.getTime() - (fecha.getTimezoneOffset() * 60000))
                    .toISOString()
                    .slice(0, 16);
                document.getElementById('dueAt').value = fechaLocal;
            } else {
                document.getElementById('dueAt').value = '';
            }
            
            modal.classList.add('active');
        } else {
            mostrarError('No se pudo cargar la tarea para editar.');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error al cargar la tarea para editar.');
    }
}

// Guardar tarea (crear o actualizar)
async function guardarTarea(e) {
    e.preventDefault();

    const datos = {
        title: document.getElementById('titulo').value.trim(),
        description: document.getElementById('descripcion').value.trim() || null,
        priority: parseInt(document.getElementById('prioridad').value),
        dueAt: document.getElementById('dueAt').value || null,
        isCompleted: document.getElementById('isCompleted').checked
    };

    if (datos.dueAt) {
        datos.dueAt = new Date(datos.dueAt).toISOString();
    }

    try {
        let response;
        if (tareaEditando) {
            // Editar tarea existente
            response = await fetch(`${API_URL}/${tareaEditando.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datos)
            });
        } else {
            // Crear nueva tarea
            response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datos)
            });
        }

        const text = await response.text();
        const result = text ? JSON.parse(text) : {};

        // Éxito al crear o editar
        if (
            result.code === 0 ||
            (result.messages && (
                result.messages[0] === "Todo created" ||
                result.messages[0] === "Todo updated"
            ))
        ) {
            cerrarModal();
            await cargarTareas();
            mostrarMensaje(tareaEditando ? 'Tarea actualizada exitosamente' : 'Tarea creada exitosamente', 'success');
        } else {
            mostrarError('Error al guardar la tarea: ' + (result.messages?.join(', ') || 'Error desconocido'));
        }
    } catch (error) {
        mostrarError('Error de conexión al guardar la tarea');
    }
}

// Cerrar modal
function cerrarModal() {
    modal.classList.remove('active');
    formTarea.reset();
    tareaEditando = null;
}

// Guardar tarea (crear o actualizar)


// Marcar tarea como completada
// Marcar tarea como completada
async function marcarCompletada(id) {
    try {
        const tarea = tareas.find(t => t.id === id);
        if (!tarea) return;

        const datos = {
            title: tarea.title,
            description: tarea.description,
            priority: tarea.priority,
            dueAt: tarea.dueAt,
            isCompleted: true
        };

        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });

        const text = await response.text();
        const result = text ? JSON.parse(text) : {};

        if (result.code === 0 || (result.messages && result.messages[0] === "Todo updated")) {
            // Actualiza el estado localmente
            tarea.isCompleted = true;
            mostrarTareas(); // Refresca la tabla sin recargar desde la API
            mostrarMensaje('Tarea marcada como completada', 'success');
        } else {
            alert('Error al marcar como completada');
        }
    } catch (error) {
        alert('Error de conexión al marcar como completada');
    }
}









/*
async function marcarCompletada(id) {
    try {
        const tarea = tareas.find(t => t.id === id);
        if (!tarea) return;

        const datos = {
            title: tarea.title,
            description: tarea.description,
            priority: tarea.priority,
            dueAt: tarea.dueAt,
            isCompleted: true
        };

        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        const text = await response.text();
        const result = text ? JSON.parse(text) : {};

        if (result.code === 0) {
            await cargarTareas();
            mostrarMensaje('Tarea marcada como completada', 'success');
        } else {
            alert('Error al completar la tarea');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión al completar la tarea');
    }
}*/

// Eliminar tarea
async function eliminarTarea(id) {
    if (!confirm('¿Estás seguro de que deseas eliminar esta tarea?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        // Si la respuesta es exitosa (200 o 204), elimina la tarea localmente
        if (response.ok) {
            tareas = tareas.filter(t => t.id !== id);
            mostrarTareas();
            mostrarMensaje('Tarea eliminada exitosamente', 'success');
            return;
        }

        // Si hay contenido, intenta mostrar el mensaje de error
        const text = await response.text();
        let errorMsg = 'No tienes permisos para eliminar esta tarea o no existe.';
        if (text) {
            try {
                const result = JSON.parse(text);
                if (result.messages && result.messages.length > 0) {
                    errorMsg = result.messages.join(', ');
                }
            } catch (e) {
                // No es JSON, ignora
            }
        }
        mostrarError('Error al eliminar la tarea: ' + errorMsg);
    } catch (error) {
        console.error('Error:', error);
        mostrarError('Error de conexión al eliminar la tarea');
    }
}
// Utilidades
function formatearFecha(fecha) {
    const date = new Date(fecha);
    const opciones = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('es-ES', opciones);
}

function escapeHtml(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

function mostrarError(mensaje) {
    cuerpoTareas.innerHTML = `<tr><td colspan="7" class="loading" style="color: #dc3545;">${mensaje}</td></tr>`;
}

function mostrarMensaje(mensaje, tipo = 'success') {
    // Crear elemento de notificación
    const notif = document.createElement('div');
    notif.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${tipo === 'success' ? '#4CAF50' : '#dc3545'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        z-index: 2000;
        animation: slideIn 0.3s ease;
    `;
    notif.textContent = mensaje;
    
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

// Añadir animaciones CSS para notificaciones
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Muestra solo la tarea consultada en la tabla
document.getElementById('btnBuscarTitulo').addEventListener('click', () => {
    const titulo = document.getElementById('inputBuscarTitulo').value.trim().toLowerCase();
    if (!titulo) {
        mostrarError('Ingresa un título para buscar');
        return;
    }
    const tareasFiltradas = tareas.filter(t => t.title.toLowerCase().includes(titulo));
    mostrarTareasFiltradas(tareasFiltradas);
});

function mostrarTareasFiltradas(lista) {
    cuerpoTareas.innerHTML = '';
    if (lista.length === 0) {
        cuerpoTareas.innerHTML = `<tr><td colspan="7" class="loading">No se encontraron tareas con ese título.</td></tr>`;
        return;
    }
    lista.forEach(tarea => {
        cuerpoTareas.innerHTML += `
            <tr>
                <td>${tarea.id}</td>
                <td><strong>${escapeHtml(tarea.title)}</strong></td>
                <td>${escapeHtml(tarea.description || '')}</td>
                <td><span class="priority-badge priority-${tarea.priority}">Prioridad ${tarea.priority}</span></td>
                <td>${tarea.dueAt ? formatearFecha(tarea.dueAt) : '-'}</td>
                <td>
                    <span class="badge ${tarea.isCompleted ? 'badge-completada' : 'badge-pendiente'}">
                        <i class="fa-regular fa-clock"></i>
                        ${tarea.isCompleted ? 'COMPLETADA' : 'PENDIENTE'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-small btn-success" title="Completar" onclick="marcarCompletada(${tarea.id})">
                        <i class="fa-solid fa-check"></i>
                    </button>
                    <button class="btn btn-small btn-warning" title="Editar" onclick="editarTarea(${tarea.id})">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-small btn-danger" title="Eliminar" onclick="eliminarTarea(${tarea.id})">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}