---
description: Generación aditiva de 150 tickets realistas para diciembre 2026 (01-12-2026 al 04-12-2026) vía API REST + ajuste cronológico en PostgreSQL (sin navegador)
---

# Generación Masiva de Data de Diciembre 2026 (150 Tickets Adicionales — NO usar navegador)

Ignora cualquier otro workflow del proyecto (`qa-helpdesk.md`, `generar-data-qa.md`) y **NO utilices el navegador (Browser Subagent)**. Tu objetivo es crear y ejecutar un script temporal en TypeScript dentro de `helpdesk-ti-backend` con `pnpm tsx` que:

1. Genere **150 tickets adicionales** (sin borrar, truncar ni modificar los tickets ya existentes en la base de datos) consumiendo los endpoints reales de la API.
2. Al finalizar la creación vía API, ejecute una **fase controlada de ajuste cronológico en PostgreSQL exclusivamente sobre los 150 IDs recién creados** para distribuirlos entre el **`2026-12-01`** y el **`2026-12-04`** (sin generar nunca fechas futuras mayores a `NOW()`).

## 1. Inspección previa rápida y autorizaciones explícitas

1. Verifica que `helpdesk-ti-backend` (puerto `5200`), Redis local (`127.0.0.1:6379`) y la base de datos PostgreSQL de desarrollo/QA configurada en `.env` (`10.16.12.50:5432` / `db_helpdesk_ti`) estén accesibles; si el backend ya está corriendo, úsalo directamente sin levantar una segunda instancia.
   - **Autorizaciones previas (no te detengas a preguntar):**
     - Confirmo que `10.16.12.50` (`db_helpdesk_ti`) es una BD de desarrollo/QA autorizada para insertar estos 150 tickets adicionales y ajustar sus fechas.
     - Si alguno de los 7 usuarios llegara a tener `is_new_user = true`, estás autorizado a ejecutar `is_new_user = false` directo en PostgreSQL manteniendo su clave `12345678`.
2. Inspecciona rápidamente en `helpdesk-ti-backend`:
   - Los endpoints, prefijos, payloads y reglas de `rate-limit` activos (150 tickets equivalen a ~600–700 peticiones HTTP; maneja HTTP `429` con espera y reintento automático sin modificar el código del backend).
   - El esquema de fechas en `tickets` y en sus tablas hijas (bitácora/historial, comentarios, pausas, asignaciones y columnas de SLA) para asegurar desplazamiento sincronizado únicamente sobre los 150 IDs nuevos.
   - La sub-gerencia TI real a la que pertenecen `freddyP`, `maikolN` y `andelbert`.

## 2. Usuarios existentes (clave: `12345678`)

Inicia sesión **una sola vez por usuario** al comienzo del script y reutiliza sus sesiones/tokens:

- `desireeA` — `MESA_TECNICA`
- `anaP` — `GERENTE_AREA` (Soporte)
- `joseC` — `GERENTE_AREA` (Redes)
- `robertG` — `DIRECTOR`
- `freddyP` — `TECNICO`
- `maikolN` — `TECNICO`
- `andelbert` — `TECNICO`

## 3. Reglas de consistencia y distribución (150 tickets exactos)

- **No borres ni alteres datos previos:** registra el conteo inicial de tickets antes de empezar y guarda en un arreglo en memoria los **150 `id` exactos** creados en esta corrida junto con su categoría.
- Usa siempre pares coherentes de **oficinas postales activas** con **departamentos activos asociados** (`id_oficina` + `id_departamento`), rotando entre las sedes disponibles y usando solicitantes realistas.
- Asigna cada ticket únicamente a técnicos pertenecientes a la misma sub-gerencia TI del gerente que asigna (`anaP` para Soporte, `joseC` para Redes).

Genera exactamente **150 tickets** (113 terminales + 37 activos):

1. **36 tickets — Flujo feliz completo (`Cerrado` — Confirmado con usuario):** creados por `desireeA`, asignados por `anaP` o `joseC`, iniciados, resueltos (Causa Raíz + Solución Aplicada) y cerrados con conformidad. Incluir comentarios públicos, notas internas TI y algunos comentarios anulados en al menos 15 de ellos.
2. **18 tickets — Cierre Directo Nivel 1 en apertura (`Cerrado` — `TI-MT`):** creados y cerrados en una sola transacción por `desireeA`.
3. **15 tickets — Resolución Nivel 1 desde detalle (`Cerrado` — `TI-MT`):** nacen `Abiertos` y `desireeA` los resuelve y cierra desde el detalle (al menos 5 pasando antes por `En Espera` con motivo tipificado).
4. **12 tickets — Cierre Administrativo (`Cerrado` — Usuario ilocalizable):** flujo completo hasta `Resuelto - Por Verificar` y cierre administrativo por `desireeA` con comentario de intentos de contacto.
5. **12 tickets — Transferencia entre Sub-Áreas TI (Soporte ↔ Redes):** iniciados por un técnico, transferidos con justificación ≥ 10 caracteres, reasignados por el otro gerente y llevados a `En Progreso` (4) o `Cerrado` (8).
6. **10 tickets — Reabiertos:** llevados a `Resuelto - Por Verificar` o `Cerrado` y reabiertos por `desireeA` con motivo obligatorio (dejar 5 en `Reabierto` y completar 5 hasta `Cerrado`).
7. **10 tickets — Suplencia por `MESA_TECNICA`:** asignados directamente por `desireeA` con motivo obligatorio (3 en `Asignado`, 3 en `En Progreso` y 4 en `Cerrado`).
8. **8 tickets — En Espera (Pausados):** en atención por técnico y pausados usando distintos motivos tipificados del catálogo.
9. **7 tickets — Cerrado como No Resuelto:** iniciados por técnico y cerrados como `No Resuelto` con dictamen técnico y observación obligatoria.
10. **8 tickets — Cancelados:** mezcla de `Abierto` y `Asignado`, cancelados por `desireeA` con motivo obligatorio.
11. **8 tickets — Activos en atención:** 5 en `En Progreso` y 3 en `Resuelto - Por Verificar`.
12. **6 tickets — En bandeja inicial:** 4 en `Abierto` y 2 en `Asignado`.

## 4. Fase de distribución histórica (01-12-2026 al 04-12-2026 en PostgreSQL)

Una vez creados los 150 tickets vía API, ejecuta dentro de una transacción SQL el ajuste cronológico **únicamente sobre los 150 IDs generados en esta corrida** (usando zona horaria `America/Caracas`, `UTC-04:00`):

- **Límite estricto de fecha/hora:** ningún timestamp generado (creación, asignación, inicio, pausa, reanudación, resolución, cierre, comentarios ni bitácora) puede ser anterior a `2026-12-01 08:00:00-04` ni posterior a `NOW()` del `2026-12-04`.
- **Tickets terminales (`Cerrado`, `No Resuelto`, `Cancelado` — 113 tickets):**
  - Distribuye su fecha de creación de forma equilibrada entre **`2026-12-01`**, **`2026-12-02`** y **`2026-12-03`** en horario laboral (`08:00` a `17:00 America/Caracas`), más una pequeña fracción (ej. cierres rápidos Nivel 1) en la mañana del **`2026-12-04`** antes de `NOW()`.
  - Ajusta las duraciones entre hitos para que el cierre caiga siempre `<= NOW()` (desde 15 minutos hasta 28 horas, y pausas entre 15 minutos y 6 horas), manteniendo una proporción realista de **~75–80 % dentro de SLA** y **~20–25 % fuera de SLA**.
- **Tickets activos (`Abierto`, `Asignado`, `En Progreso`, `En Espera`, `Reabierto`, `Resuelto - Por Verificar` — 37 tickets):**
  - Concentra la mayoría entre el **`2026-12-03`** y la mañana del **`2026-12-04`** (antes de `NOW()`), dejando algunos pocos creados el `01-12` o `02-12` para que las bandejas activas reflejen tanto tickets vigentes como casos con SLA vencido.
- **Coherencia estricta en todas las tablas hijas:**
  - Garantiza orden cronológico ascendente (`creación <= asignación <= inicio <= pausa <= reanudación <= resolución <= cierre <= NOW()`).
  - Actualiza en sincronía todos los timestamps en tablas hijas (bitácora/historial, comentarios, pausas y sus duraciones, fechas límite de SLA y métricas cacheadas si existen) para evitar duraciones negativas o fechas futuras.

## 5. Validación final y limpieza

1. Verifica en PostgreSQL que el total de tickets aumentó exactamente en **+150**, que los 150 tickets nuevos caen estrictamente entre `2026-12-01` y `2026-12-04` (`<= NOW()`) y que los registros previos permanecieron intactos.
2. Con la sesión de `robertG` (`DIRECTOR`), consulta los endpoints de tablero ejecutivo y reportes filtrando por **Mes actual** (diciembre 2026) y por el rango **`2026-12-01` a `2026-12-04`** para confirmar HTTP `200`, conteo exacto y cero duraciones negativas.
3. Elimina el script temporal creado en `helpdesk-ti-backend` y verifica con `git status` en ambos repositorios que no queden archivos sin rastrear ni modificaciones de código.
4. Entrega un **Artifact en Markdown** con:
   - Total de tickets nuevos creados por día (`01-12`, `02-12`, `03-12`, `04-12`), por estado y por sub-gerencia TI.
   - Carga nueva y acumulada por técnico (`freddyP`, `maikolN`, `andelbert`).
   - Porcentaje de cumplimiento de SLA en diciembre y cualquier incidencia detectada.
