# Propuesta Técnica 085: Generación de Reportes PDF Profesionales con `pdfmake`

**Estado:** 🟢 APROBADA Y EJECUTADA  
**Fecha:** 2026-12-17  
**Alcance:** `frontend/` (`package.json`, `features/reports/`, `app/ui/app-workspace.component.ts`)

---

## 1. Objetivo
Reemplazar la descarga básica/impresión por una generación de **PDF profesional en el cliente usando `pdfmake`** que incluya:
- **Identidad institucional:** Logotipo oficial de MISINCOL (`/img/misincol.png` convertido a DataURL), paleta institucional (`#8B251E` / `#E67324` / `#1C1917`), encabezado y pie de página numerado (`Página X de Y`) con fecha de emisión.
- **Información total del equipo:** Nombre de la misión, etnia, territorio/región, líder, correo institucional, población, año ministerial activo e integrantes del equipo.
- **Resumen ejecutivo y presupuestal:** Presupuesto total consolidado del equipo, ejecutado vs. asignado, avance global (%) y conteo de objetivos/actividades (completadas, en curso, pendientes).
- **Todos los pilares / fases del PDM** (`allPlans` del equipo: *Investigación y Diagnóstico*, *Encarnación y Convivencia*, *Evangelización y Discipulado*, *Entrenamiento*):
  - Por cada pilar: presupuesto del pilar y progreso.
  - Por cada objetivo (en el orden actual de la hoja): título, descripción, etapa/meta y **costo distribuido**.
  - Debajo de cada objetivo: tabla detallada de **actividades** con descripción, responsable, frecuencia, estado y **costo presupuestado**.
- **Diagnóstico e Información de Campo** (`GeneralInfoService`): métricas de evangelismo, discipulado, iglesias y entrenamiento ministerial.
- **Acciones:** Mantener **Ver PDF** (abre el PDF generado en nueva pestaña con `pdfMake.createPdf(...).open()`) y **Descargar PDF** (`pdfMake.createPdf(...).download(...)`), manteniendo como respaldo la opción de imprimir o descargar desde el backend.

---

## 2. Arquitectura Modular (< 150 líneas por archivo)
* **Dependencia:** Instalar `pdfmake` y `@types/pdfmake` en `frontend/package.json`.
* **`frontend/src/features/reports/application/pdfmake/`:**
  * `pdfmake-loader.helper.ts`: carga dinámica (`import('pdfmake/build/pdfmake')` + `vfs_fonts`) para no inflar el bundle inicial y convierte `/img/misincol.png` a Base64 DataURL con caché en memoria.
  * `pdfmake-styles.helper.ts`: estilos tipográficos, colores institucionales, tablas y layout de tarjetas KPI.
  * `pdfmake-team-sections.helper.ts`: constructores de bloques para Cabecera con Logo, Ficha Completa del Equipo e Integrantes, y Resumen de Métricas de Campo.
  * `pdfmake-pillars-section.helper.ts`: constructor de la jerarquía **Pilar → Objetivos (costo distribuido) → Tabla de Actividades (costo presupuestado)**.
  * `pdfmake-report.service.ts`: orquestador principal (`openTeamFullPdf`, `downloadTeamFullPdf`) que reúne `activeTeam`, `allPlans`, `currentInfo` y `ministryReport` del backend.
* **Integración UI:**
  * `app-workspace.component.ts` pasa `allPlans` y `activeTeam` a `report-modal.component.ts`.
  * `report-header-and-summary.component.ts` conecta **Ver PDF** y **Descargar PDF Completo** al nuevo `PdfmakeReportService`.

---

## 3. Pausa para Aprobación
Por favor confirma si apruebas esta propuesta para instalar `pdfmake` e implementar el generador PDF completo.
