# Propuesta Técnica 071: Eliminación de Peticiones 401 Sin Token y Barra de Carga Anti-Sobrecarga

## 1. Contexto y Diagnóstico
El monitoreo del backend reportó 9 respuestas `401 Unauthorized (token=NO)` en `/api/users`, `/api/notifications`, `/api/security/matrix`, `/api/security/users/sync` y `PATCH /api/users/:id/role`, además de múltiples intentos rápidos de login y creación de usuario.

### Causas Raíz
1. **Servicios `providedIn: 'root'` sin verificación de JWT:** `SecurityUsersService`, `SecurityMatrixService`, `NotificationsService` y `AdminDashboardService` ejecutaban `GET` en su `constructor()` aun antes de que el usuario iniciara sesión o tuviera `misincol_auth_token` en `localStorage`.
2. **Falta de indicador de progreso al crear usuario / iniciar sesión:** El botón de creación de usuario cerraba el modal inmediatamente sin barra de carga ni bloqueo temporal durante la sincronización y envío de correo.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas por archivo)
1. **Guardia de Token JWT:** Verificar `localStorage.getItem('misincol_auth_token')` antes de disparar llamadas protegidas y re-sincronizar automáticamente al evento `auth:login`.
2. **Barra de Carga y Confirmación Clara:**
   - Barra de progreso visual y bloqueo de botón en `CreateUserModalComponent` y `LoginViewComponent` mientras la petición está en curso.
   - Mensaje de confirmación explícito tras crear y sincronizar la cuenta en el servidor.

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
