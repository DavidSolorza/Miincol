# Propuesta Técnica 082: Roles Multi-Equipo, Detalle de Usuario, Rol Administradora, Cierre de Notificaciones, Auditoría de Actividades y Biblioteca de Documentos
**Estado:** 🟢 APROBADA Y EJECUTADA

## 1. Alcance del Requerimiento
El usuario solicitó 5 mejoras integrales en la plataforma:
1. **Roles multi-equipo + Botón Detalle de Usuario:** Si una persona es *Usuario equipo* en una misión y *Líder equipo* en otra, deben reflejarse ambos roles en el tablero de Roles y Usuarios; además, incluir un botón **Detalle** para consultar su información web, equipos, actividades asignadas, historial de auditoría y las contraseñas/PIN de acceso de sus equipos.
2. **Notificaciones con cierre al hacer clic fuera:** Permitir cerrar el panel de notificaciones haciendo clic en cualquier lugar fuera del popover, además del botón `X`.
3. **Nuevo Rol `Administradora` (Contadora):** Rol de solo lectura global (no puede crear, editar ni eliminar planes, actividades, equipos ni presupuestos), con permiso exclusivo para **ver** todo y **dejar notas / advertencias** (registrando todas sus acciones en el historial de auditoría).
4. **Revisión integral de guardado de actividades:** Verificar end-to-end que crear, editar, mover estado, registrar gasto mensual y recargar sesión no pierda datos ni genere errores.
5. **Biblioteca de Documentos Base con carga de material y permiso:** Permitir al Coordinador (y a quien tenga el permiso delegado) subir/agregar material para que aparezca a todos los equipos como biblioteca, controlado por un permiso específico en la matriz de seguridad.

---

## 2. Diseño Técnico Propuesto (Modular y $\le 150$ líneas por archivo)

### 2.1. Roles Multi-Equipo y Modal de Detalle de Usuario
- **`SecurityUsersService` & `security-users.types.ts`:**
  - Cambiar la clave de deduplicación de `email` a `email + teamId + role` (o mantener `memberships: { teamId, teamName, role }[]` por usuario) para que si un mismo correo es `team_leader` en una misión y `team_member` en otra, aparezca con **ambas asignaciones** en la tabla y en los contadores/filtros de rol.
- **Nuevo `UserDetailModalComponent` (botón "Detalle" en `SecurityUsersTableRowComponent`):**
  - Muestra: datos personales, lista de equipos y rol en cada uno, **contraseña/PIN (`accessPin`) de cada equipo** (con opción mostrar/copiar), actividades asignadas en esos equipos y últimos registros del historial de auditoría de ese usuario.

### 2.2. Cierre de Notificaciones por Clic Externo
- **`NotificationBellComponent`:**
  - Añadir `@HostListener('document:click', ['$event'])` verificando `!this.elRef.nativeElement.contains(event.target)` (o backdrop invisible `fixed inset-0`) para ejecutar `service.closePopover()` al hacer clic fuera de la campana o el panel.

### 2.3. Nuevo Rol `Administradora` (Contadora)
- **`security.types.ts`, `auth.types.ts` y `AppSessionService`:**
  - Agregar `administradora` a `SystemRoleId` (`Administradora`, badge `Auditoría / Contabilidad`), con acceso de **solo lectura** a las vistas operativas (`general`, `plans`, `monthly-budget`, `superadmin` / selector de equipos) y bloqueando toda edición/creación/eliminación (`canEdit = false`).
  - Habilitar `notes.manage` para que pueda crear notas en `TeamNotesModalComponent` (añadiendo la categoría **`Advertencia`** en `notes.types.ts` y `note-editor-form.component.ts`).
  - Registrar su inicio de sesión y creación de notas en `AuditService` / `auditStorage`.

### 2.4. Verificación de Guardado de Actividades
- Auditar y cubrir con pruebas unitarias el ciclo completo: `addActivity` $\rightarrow$ `OutboxQueueService` $\rightarrow$ `PlanRemoteSync` $\rightarrow$ `updateActivity` $\rightarrow$ recarga de sesión, asegurando preservación de `unitBudget`, `timesPerYear`, `monthlyBudget`, `objectiveId` y `status`.

### 2.5. Biblioteca de Documentos Base + Permiso
- **`security.types.ts`:** Añadir permiso `documents.upload` (`Subir Material a Biblioteca`), activo por defecto para `national_director` y delegable a `team_leader` / `team_member`.
- **`DocumentsLibraryService` + `ReferenceDocumentsModalComponent`:**
  - Convertir la vista en una biblioteca dinámica: los usuarios con permiso `documents.upload` ven el formulario **"Agregar Material"** (título, categoría, descripción, PDF o enlace).
  - *Nota de almacenamiento:* Si los PDFs se suben directamente al backend (`misincolBack`), se requiere un endpoint `POST /documents` (o `app_collections` / carpeta estática); en frontend se soporta de inmediato por enlace URL o carga de archivo (si el backend tiene límite de tamaño, se recomienda URL/PDF alojado o endpoint dedicado).

---

## 3. Impacto y Siguiente Paso
- **Archivos a crear/modificar:** Todos los componentes y servicios se mantendrán estrictamente $\le 150$ líneas bajo Vertical Slicing (`security`, `notifications`, `notes`, `documents`, `plans`).
- **Pendiente de aprobación del usuario** antes de escribir código.
