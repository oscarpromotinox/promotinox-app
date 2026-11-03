# Especificación v1 — App de Evidencia Promotinox

**Fecha:** 2 de noviembre de 2026
**Estado:** Borrador para revisión

---

## 1. Propósito

Registrar la evidencia de cada proyecto entregado: fotos del trabajo y firma de quien recibe. El número de cotización es la llave que une este registro con el expediente en Contpaqi.

---

## 2. Usuarios (v1)

Dos roles activos en esta versión: **administrador** y **vendedor**.

Cada usuario tiene su propia cuenta (correo + contraseña).

### Roles y permisos

| Acción | Administrador | Vendedor |
|---|---|---|
| Ver todos los proyectos | ✅ | ❌ (solo los suyos) |
| Crear proyecto | ✅ | ✅ |
| Editar cualquier proyecto | ✅ | ❌ (solo los suyos) |
| Editar sus propios proyectos | ✅ | ✅ |
| Ver fotos de cualquier proyecto | ✅ | ❌ (solo los suyos) |
| Subir fotos | ✅ | ✅ (solo en los suyos) |
| Ver firma de cualquier proyecto | ✅ | ❌ (solo los suyos) |
| Capturar firma | ✅ | ✅ (solo en los suyos) |
| Gestionar lista de cotizaciones válidas | ✅ | ❌ |

**Administrador:** Oscar. Ve todo, puede editar cualquier proyecto, y es el único que gestiona la lista de números de cotización válidos.

**Vendedor:** Cada vendedor ve y opera únicamente los proyectos que él creó.

---

## 3. Campos del proyecto

| Campo | Tipo | Notas |
|---|---|---|
| Número de cotización | Texto | Llave única. Validado (no se acepta si no está en la lista). |
| Nombre del cliente | Texto | Empresa o persona. |
| Autorizo entrega | Texto | Nombre de quien supervisa y firmará la recepción. |
| Vendedor | Auto | Se asigna al usuario que creó el proyecto. |
| Instaladores | Texto libre | El vendedor escribe los nombres del equipo de instalación. |
| Fecha de entrega | Fecha | |
| Observaciones | Texto | Comentarios o notas del proyecto (sin límite fijo). |
| Estatus | Desplegable | Ver opciones abajo. |

**Opciones de estatus:**
- En fabricación
- En instalación
- Entregado

---

## 4. Fotos

Cada foto pertenece a un proyecto y tiene:

| Campo | Tipo | Notas |
|---|---|---|
| Tipo | Desplegable | Antes / Durante / Entrega |
| Fecha | Auto | Fecha y hora en que se guarda. |
| Nota | Texto corto | Opcional. Descripción breve de la foto. |
| Archivo | Imagen | Desde cámara o galería del celular. |

El archivo se guarda en Storage (Supabase). La BD guarda solo la URL de referencia.

Un proyecto puede tener múltiples fotos.

---

## 5. Firma

La firma se captura una vez por proyecto, al momento de la entrega.

| Campo | Tipo | Notas |
|---|---|---|
| Canvas de firma | Dibujo | Con dedo o stylus. |
| Autorizo entrega | Texto | Nombre de quien firma (se puede pre-llenar del campo del proyecto). |
| Fecha y hora | Auto | Momento en que se guarda la firma. |

La imagen de la firma se guarda en Storage. La BD guarda la URL.

---

## 6. Pantallas (6 mínimas, mobile-first)

### P1 — Login
- Campo correo y contraseña.
- Botón "Entrar".
- Texto de error si las credenciales son incorrectas.
- Sin registro público: las cuentas las crea el administrador (Oscar) desde Supabase.

### P2 — Lista de proyectos
- Tarjeta por proyecto: número de cotización, nombre del cliente, estatus (color), fecha de entrega.
- Orden: más recientes primero.
- Botón flotante "+ Nuevo proyecto".
- Barra de búsqueda por número de cotización o nombre de cliente.

### P3 — Detalle del proyecto
- Todos los campos del proyecto.
- Sección fotos: miniaturas agrupadas por tipo (Antes / Durante / Entrega).
- Botón "Agregar foto".
- Sección firma: muestra la imagen si ya se capturó, o botón "Capturar firma" si no.
- Botón "Editar proyecto" (campos del proyecto, no las fotos ya subidas).

### P4 — Formulario nuevo / editar proyecto
- Todos los campos del proyecto (ver sección 3).
- Validación del número de cotización al salir del campo (consulta en tiempo real).
- Error claro si el número no existe: "Número de cotización no registrado".
- Botón "Guardar".

### P5 — Subir foto
- Vista de cámara o selector de galería.
- Desplegable para elegir tipo (Antes / Durante / Entrega).
- Campo de nota (opcional).
- Botón "Guardar foto".
- Funciona con señal intermitente: si falla la subida, muestra error y permite reintentar.

### P6 — Captura de firma
- Canvas grande, a pantalla completa.
- Campo "Autorizo entrega" arriba del canvas (pre-llenado si ya está en el proyecto).
- Botón "Limpiar" para borrar y volver a firmar.
- Botón "Guardar firma".
- Confirmación antes de guardar: "¿Confirmar firma de [nombre]?"

---

## 7. Flujos principales

### Flujo A — Crear proyecto
1. Vendedor abre la app → P2 (lista).
2. Toca "+ Nuevo proyecto" → P4 (formulario).
3. Llena número de cotización → validación en tiempo real.
4. Llena el resto de campos → "Guardar".
5. App regresa a P2; el proyecto nuevo aparece al inicio de la lista.

### Flujo B — Registrar fotos
1. Vendedor abre proyecto existente → P3 (detalle).
2. Toca "Agregar foto" → P5 (subir foto).
3. Toma foto con cámara o selecciona de galería.
4. Elige tipo, escribe nota opcional → "Guardar foto".
5. Regresa a P3; la foto aparece en la sección correspondiente.

### Flujo C — Capturar firma
1. Vendedor abre proyecto existente → P3 (detalle).
2. Toca "Capturar firma" → P6.
3. Cliente firma con dedo o stylus.
4. Vendedor confirma nombre en "Autorizo entrega" → "Guardar firma".
5. Regresa a P3; la firma aparece en la sección de firma.

---

## 8. Validación del número de cotización

No hay integración con Contpaqi. La validación es contra una tabla `cotizaciones_validas` en Supabase.

**Cómo se mantiene la lista (Opción A — recomendada para v1):**
Oscar (o quien se designe) sube un CSV con los números nuevos desde el dashboard de Supabase. Sin pantalla extra en la app, sin código adicional.

Formato CSV mínimo: `numero_cotizacion` (columna única, una por fila).

---

## 9. Comportamiento con señal intermitente

- La app carga la lista de proyectos con caché local (IndexedDB o similar).
- Si no hay conexión al abrir un proyecto ya visitado, se muestra la última versión guardada.
- Si no hay conexión al guardar foto o firma, muestra mensaje: "Sin conexión. Se guardará cuando recuperes señal."
- El botón "Guardar" se bloquea hasta tener conexión, o se encola y reintenta automáticamente.

---

## 10. Lo que no está en esta versión

- Rol instalador (v2)
- Encuesta de satisfacción por correo al cliente (v2)
- Integración con Contpaqi (no planeada)
- Notificaciones push
- Portal del cliente

---

## 11. Stack técnico

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 14 (App Router) + Tailwind CSS |
| Distribución | PWA instalable en iOS (Safari) y Android (Chrome) |
| Base de datos | Supabase (PostgreSQL) |
| Archivos | Supabase Storage |
| Auth | Supabase Auth (email + contraseña) |
| Hosting | Netlify (cuenta existente) |
| Repo | GitHub (cuenta personal de Oscar) |

---

*Pendiente de aprobación antes de iniciar código.*
