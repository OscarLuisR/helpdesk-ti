---
description: Generación rápida de 200 tickets realistas distribuidos en los últimos 60 días vía API REST + ajuste cronológico en PostgreSQL (sin navegador)
---

# Generación Masiva de Data Histórica de QA (200 Tickets / Últimos 60 Días — NO usar navegador)

Ignora cualquier otro workflow del proyecto (como `qa-helpdesk.md`) y **NO utilices el navegador (Browser Subagent)**. Tu objetivo es crear y ejecutar un script temporal en TypeScript dentro de `helpdesk-ti-backend` con `pnpm tsx` que:

1. Genere **200 tickets** con transiciones completas consumiendo los endpoints reales de la API (respetando toda la lógica de negocio, bitácora, pausas y comentarios).
2. Al finalizar la creación vía API, ejecute una **fase controlada de ajuste cronológico en PostgreSQL** (únicamente sobre los 200 IDs recién creados) para repartir sus fechas en los **últimos 60 días** manteniendo 100 % de coherencia temporal en todas las tablas relacionadas.

## 1. Inspección previa rápida

1. Verifica que `helpdesk-ti-backend` (puerto `5200`), Redis local (`127.0.0.1:6379`) y la base de datos PostgreSQL de desarrollo/QA configurada en `.env` (`10.16.12.50:5432` / `db_helpdesk_ti`) estén accesibles; si el backend está detenido, levántalo en segundo plano con `pnpm`. **Confirmo que `10.16.12.50` (`db_helpdesk_ti`) es una base de datos de desarrollo/QA autorizada para insertar estos 200 tickets y ajustar sus fechas; no te detengas a pedir confirmación por ser una IP remota.**

2. Inspecciona en `helpdesk-ti-backend`:
   - Los endpoints y payloads exactos de autenticación, oficinas, departamentos, incidencias, motivos de pausa y ciclo de vida de tickets (crear, asignar, reasignar, suplencia, iniciar, pausar, reanudar, transferir, resolver, cerrar confirmado/administrativo, no resuelto, reabrir, cancelar y comentarios).
   - El mecanismo de sesión (Bearer JWT o cookies), cabeceras CSRF/Origin y la configuración de `rate-limit` (200 tickets implican ~700–900 peticiones HTTP; verifica los límites configurados antes de lanzar el lote para ajustar el ritmo o manejar HTTP `429` sin bloquearte ni dejar configuraciones alteradas en el código).
   - Consulta en PostgreSQL:
     - A qué sub-gerencia TI pertenecen `freddyP`, `maikolN` y `andelbert`, y si alguno de los 7 usuarios tiene `is_new_user = true`.
     - El esquema exacto de fechas en `tickets` y en todas sus tablas hijas (bitácora/historial, comentarios, pausas, asignaciones, campos de SLA y tiempos acumulados) para asegurar que el desplazamiento temporal no deje fechas inconsistentes.

## 2. Usuarios existentes (clave por defecto: `12345678`)

Inicia sesión **una sola vez por usuario** al inicio del script y reutiliza sus sesiones/tokens:

- `desireeA` — `MESA_TECNICA`
- `anaP` — `GERENTE_AREA` (Soporte)
- `joseC` — `GERENTE_AREA` (Redes)
- `robertG` — `DIRECTOR`
- `freddyP` — `TECNICO`
- `maikolN` — `TECNICO`
- `andelbert` — `TECNICO`

## 3. Reglas de consistencia y distribución (200 tickets exactos)

- Usa siempre pares coherentes de **oficinas postales activas** con **departamentos activos asociados** (`id_oficina` + `id_departamento`), rotando entre las oficinas/departamentos disponibles y reutilizando solicitantes realistas para poblar el historial.
- Asigna cada ticket únicamente a técnicos pertenecientes a la misma sub-gerencia TI del gerente que asigna (`anaP` para Soporte, `joseC` para Redes).
- Guarda en un arreglo en memoria el `id` real de cada uno de los 200 tickets creados junto con su categoría.

Genera exactamente **200 tickets**:

1. **50 tickets — Flujo feliz completo (`Cerrado` — Confirmado con usuario):** creados por `desireeA`, asignados por `anaP` o `joseC`, iniciados, resueltos (Causa Raíz + Solución Aplicada) y cerrados con conformidad. Incluir comentarios públicos, notas internas TI y algunos comentarios anulados en al menos 20 de ellos.
2. **24 tickets — Cierre Directo Nivel 1 en apertura (`Cerrado` — `TI-MT`):** creados y cerrados en una sola transacción por `desireeA`.
3. **20 tickets — Resolución Nivel 1 desde detalle (`Cerrado` — `TI-MT`):** nacen `Abiertos` y `desireeA` los resuelve y cierra desde el detalle (al menos 6 pasando antes por `En Espera` con motivo tipificado).
4. **16 tickets — Cierre Administrativo (`Cerrado` — Usuario ilocalizable):** flujo completo hasta `Resuelto - Por Verificar` y cierre administrativo por `desireeA` con comentario de intentos de contacto.
5. **16 tickets — Transferencia entre Sub-Áreas TI (Soporte ↔ Redes):** iniciados por un técnico, transferidos con justificación ≥ 10 caracteres, reasignados por el otro gerente y llevados a `En Progreso` (6) o `Cerrado` (10).
6. **12 tickets — Reabiertos:** llevados a `Resuelto - Por Verificar` o `Cerrado` y reabiertos por `desireeA` con motivo obligatorio (dejar 6 en `Reabierto` y completar 6 hasta `Cerrado`).
7. **12 tickets — Suplencia por `MESA_TECNICA`:** asignados directamente por `desireeA` con motivo obligatorio (4 en `Asignado`, 4 en `En Progreso` y 4 en `Cerrado`).
8. **10 tickets — En Espera (Pausados):** en atención por técnico y pausados usando distintos motivos tipificados del catálogo.
9. **10 tickets — Cerrado como No Resuelto:** iniciados por técnico y cerrados como `No Resuelto` con dictamen técnico y observación obligatoria.
10. **10 tickets — Cancelados:** mezcla de `Abierto` y `Asignado`, cancelados por `desireeA` con motivo obligatorio.
11. **10 tickets — Activos en atención:** 6 en `En Progreso` y 4 en `Resuelto - Por Verificar`.
12. **10 tickets — En bandeja inicial:** 6 en `Abierto` y 4 en `Asignado`.

## 4. Fase de distribución histórica (Últimos 60 días en PostgreSQL)

Una vez creados los 200 tickets vía API, ejecuta dentro de una transacción SQL un ajuste cronológico **únicamente para los 200 IDs generados en esta corrida**:

- **Tickets terminales (`Cerrado`, `No Resuelto`, `Cancelado` — 150 tickets):** distribuye su fecha de creación de manera equilibrada entre **hace 60 días y hace 1 día**, priorizando horario laboral (08:00–17:00 `America/Caracas`, lunes a viernes) para que los gráficos por día/semana/mes tengan una curva realista.
- **Tickets activos (`Abierto`, `Asignado`, `En Progreso`, `En Espera`, `Reabierto`, `Resuelto - Por Verificar` — 50 tickets):** distribuye su creación en los **últimos 1 a 10 días** (con varios en las últimas 24–48 horas) para que las bandejas activas y los relojes SLA muestren tanto casos vigentes como algunos vencidos.

- **Coherencia estricta de cadena temporal y SLA:**
  - Mantén siempre el orden cronológico ascendente (`creación <= asignación <= inicio <= pausa <= reanudación <= resolución <= cierre`), asignando duraciones realistas entre hitos (desde 20 minutos hasta 48 horas, y tiempos de pausa entre 30 minutos y 18 horas) de forma que aproximadamente **75–80 % queden dentro de SLA** y **20–25 % excedan el SLA**.
  - Actualiza en sincronía **todos** los timestamps relacionados en tablas hijas (bitácora/historial de estados, comentarios, registros de pausas y sus duraciones, fechas límite de SLA y métricas cacheadas si existen en columnas) para que nunca haya duraciones negativas ni fechas futuras.

## 5. Validación final y limpieza

1. Con la sesión de `robertG` (`DIRECTOR`), consulta los endpoints de tablero ejecutivo y reportes con los filtros de **Mes actual**, **Últimos 30 días** y **Últimos 60 días** para verificar que los 200 tickets, los porcentajes de SLA, pausas y conteos responden HTTP `200` sin errores ni duraciones negativas.
2. Elimina el script temporal creado en `helpdesk-ti-backend` y verifica con `git status` en ambos repositorios que no queden archivos temporales ni cambios de código sin rastrear.
3. Entrega un **Artifact en Markdown** con:
   - Total de tickets por estado, por sub-gerencia TI y por mes/rango (últimos 30 vs 31–60 días).
   - Carga por técnico (`freddyP`, `maikolN`, `andelbert`).
   - Proporción aproximada de cumplimiento de SLA obtenida y cualquier incidencia detectada.
