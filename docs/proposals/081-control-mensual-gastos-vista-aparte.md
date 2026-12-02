# Propuesta Técnica 081: Control Mensual de Gastos en Vista Aparte
**Estado:** 🟢 APROBADA Y EJECUTADA

## 1. Requerimiento
Retirar la tabla **Uso Mensual del Presupuesto (COP)** del modal de **Nueva / Editar Actividad** y ubicarla en una **vista aparte** accesible desde un botón encima de **Documentos Base** en la barra lateral, para registrar lo gastado cada mes frente al presupuesto pedido de cada actividad.

## 2. Arquitectura Modular ($\le 150$ líneas por archivo)
- `activity-budget-dates-fields.component.ts` y `activity-modal.component.ts`: se retira la grilla mensual del modal de actividad, dejando únicamente el total pedido y fechas de inicio/fin.
- `sidebar-footer-actions.component.ts`, `plan-sidebar.component.ts`, `app-session.service.ts` y `app-workspace.component.ts`: se agrega el botón **Control Mensual** encima de **Documentos Base** para abrir `activeView = 'monthly-budget'`.
- `monthly-budget-view.component.ts` y `monthly-budget-row.component.ts`: nueva vista dedicada con totales globales (Total Pedido, Total Gastado, Saldo Disponible), filtro por fase y edición mensual (`ENE`–`DIC`) por cada actividad.
- `plan-outbox.helper.ts` y `plan-remote-sync.helper.ts`: soporte de serialización/deserialización de `monthlyBudget` al guardar y sincronizar con el backend.
