# Propuesta Técnica 075: Aislamiento Estricto de Vistas para Usuarios Normales vs Administrador

## 1. Contexto y Diagnóstico
El usuario solicitó asegurar que un usuario normal (líder o miembro de equipo) únicamente pueda acceder a su vista de equipo y nunca al tablero de administración:
> *"oye y el ususario normal solo puede entrar a su vista no a la vista de tablaero de admin sino a al vista de usuario de equipo nada mas revisa esa logica"*

### Causas Raíz Identificadas
1. **Escalamiento automático por nombre/correo (`login-view.component.ts` y `app-session.service.ts`):**
   - Al iniciar sesión por `TEAM_VIEW`, `login-view.component.ts` evaluaba `cleanUser.includes('hudisapastos') || cleanUser.includes('hugo')` y enviaba `isNationalAdmin: true`.
   - `handleTeamLogin` en `AppSessionService` también forzaba `role = 'admin'` si el líder se llamaba `"Hugo"` o el correo contenía `"hudisapastos"`, otorgando acceso al tablero nacional a un usuario de equipo (`ROLE_LIDER`).
2. **Falta de guarda explícito en cambios de vista (`AppSessionService` y `AppWorkspaceComponent`):**
   - `ui:view_change` y `onGoToSuperAdmin`/`onGoToSecurity`/`onGoToAudit` no bloqueaban explícitamente el cambio de vista cuando `session.role !== 'admin'`.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas por archivo)
1. **`login-view.component.ts`:** En `TEAM_VIEW`, nunca emitir `isNationalAdmin: true`; si el rol remoto es `ROLE_USUARIO`, entrar como `member`, y si es `ROLE_LIDER`, entrar como `team` (`isNationalAdmin: false`).
2. **`app-session.service.ts`:** En `handleTeamLogin`, respetar estrictamente `isNationalAdmin` (sin forzar `admin` por nombre/correo); en `ui:view_change`, rechazar vistas administrativas (`superadmin`, `security`, `audit`) si `role !== 'admin'`.
3. **`app-workspace.component.ts`:** Proteger `onGoToSuperAdmin`, `onGoToSecurity`, `onGoToAudit` y `onInspectTeam` con `if (!this.isSuperAdmin()) return;`.

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
