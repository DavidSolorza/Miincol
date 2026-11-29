# Propuesta Técnica 066: Purga Integral, Reinicio a Ceros, Contraseña Coordinador2026 y Despacho de Correos

## 1. Contexto y Nuevos Requerimientos
El usuario ha confirmado la purga completa y ha establecido:
1. **Contraseña oficial de Coordinación:** `coordinador2026` (admitiendo también `coordinador 2026`).
2. **Envío de correo de creación/credenciales** a la cuenta de Coordinador: `coordinadorequipos@misincol.org` (Hugo Solorza).
3. **Envío de correo de verificación y confirmación** al correo del solicitante/administrador: `david.josue.solorza@gmail.com`.

---

## 2. Arquitectura de Ejecución

```mermaid
flowchart TD
    A[Inicio de Purga en Vivo] --> B[Eliminar Actividades y Objetivos de Prueba en Backend]
    B --> C[Purga de Usuarios: Conservar Únicamente Hugo Solorza]
    C --> D[Actualizar Clave de Acceso a coordinador2026]
    D --> E[Despachar Correo de Credenciales a coordinadorequipos@misincol.org]
    E --> F[Despachar Correo de Verificación a david.josue.solorza@gmail.com]
    F --> G[Actualizar Semillas e Incrementar Versión de Limpieza v4 en Frontend]
    G --> H[Validar Login y Pruebas Unitarias al 100%]
```

---

## 3. Plan de Cambios Detallado

### A. Depuración en Backend Remoto (`https://misincol-api.servidor.blog/api`)
1. **Eliminar Actividades y Objetivos:** Invocar `DELETE /activities/:id` y `DELETE /objectives/:id` para todos los registros residuales.
2. **Sincronización de Usuarios:** Establecer únicamente a `Hugo Solorza` (`coordinadorequipos@misincol.org`, rol `ROLE_NACIONAL`).
3. **Despacho de Correos vía Google SMTP Activo:**
   - Correo de bienvenida y credenciales a `coordinadorequipos@misincol.org`.
   - Correo de verificación a `david.josue.solorza@gmail.com`.

### B. Configuración de Acceso en Frontend y Backend
1. **`frontend/src/features/auth/application/verifyAuthCredentials.ts` ($\le 150$ líneas):**
   - Incorporar `coordinador2026` y `coordinador 2026` en `isAdminPass`.
   - Incluir `coordinadorequipos@misincol.org` en las credenciales directas de Dirección/Coordinación.
2. **`frontend/src/features/security/application/security-users.helpers.ts` ($\le 150$ líneas):**
   - Dejar como único usuario semilla a `Hugo Solorza` (`coordinadorequipos@misincol.org`, rol `national_director`).
3. **`frontend/src/core/storage/cleanStorage.ts` ($\le 150$ líneas):**
   - Elevar versión de limpieza a `2026.4.0-clean-v4` para purgar cachés locales en navegadores de forma transparente.
4. **`backend/src/auth/auth.service.ts` ($\le 150$ líneas):**
   - Habilitar autenticación con `coordinador2026` para el rol `ROLE_NACIONAL`.

---

## 4. Estado de la Propuesta
- **Estado:** 🟢 APROBADO POR EL USUARIO - EN EJECUCIÓN
