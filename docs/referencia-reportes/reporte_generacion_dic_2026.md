# Reporte de Generación Masiva — Diciembre 2026 (+150 Tickets)

> [!NOTE]
> Se generaron **exactamente 150 tickets adicionales** (`id` **201** al **350**, folios `INC-2026-0201` al `INC-2026-0350`) consumiendo los endpoints reales de `helpdesk-ti-backend` (`http://127.0.0.1:5200/api`) sin utilizar navegador y preservando intactos los **200 tickets previos** (`id` **1** al **200**), alcanzando un total exacto de **350 tickets** en `db_helpdesk_ti`.

---

## 1. Resumen de Integridad y Ventana Temporal

| Indicador | Resultado Verificado |
| :--- | :--- |
| **Conteo previo en BD (`id <= 200`)** | **200** (100 % intactos, 0 filas alteradas) |
| **Nuevos tickets creados vía API (`id 201..350`)** | **+150** (**113 terminales** + **37 activos**) |
| **Total final en PostgreSQL** | **350 tickets** |
| **Primer timestamp del lote nuevo (`America/Caracas`)** | `2026-12-01 08:12:32` (`>= 2026-12-01 08:00:00`) |
| **Último hito registrado del lote nuevo (`America/Caracas`)** | `2026-12-04 09:00:44` (`<= NOW()`) |
| **Inconsistencias de orden o rango (`tickets`, `bitacora`, `comentarios`)** | **0** |
| **Duraciones negativas en relojes reales / API Director** | **0** |

---

## 2. Nuevos Tickets por Día de Creación (`01-12-2026` al `04-12-2026`)

| Fecha (`America/Caracas`) | Nuevos Creados | Terminales (`Cerrado`, `No Resuelto`, `Cancelado`) | Activos en Bandeja |
| :--- | :---: | :---: | :---: |
| **`2026-12-01`** | **38** | 35 | 3 |
| **`2026-12-02`** | **38** | 35 | 3 |
| **`2026-12-03`** | **52** | 34 | 18 |
| **`2026-12-04`** *(mañana `<= NOW()`)* | **22** | 9 | 13 |
| **Total Lote Nuevo** | **150** | **113** | **37** |

---

## 3. Distribución por Estado y por Categoría de Flujo

### 3.1 Conteo por Estado (Nuevos vs. Acumulado en BD)

| Estado | Nuevos (`id 201..350`) | Previos (`id 1..200`) | Total Acumulado BD | Clasificación |
| :--- | :---: | :---: | :---: | :--- |
| **Cerrado** | **98** | 130 | **228** | Terminal |
| **En Progreso** | **12** | 16 | **28** | Activo |
| **Cancelado** | **8** | 10 | **18** | Terminal |
| **En Espera** | **8** | 10 | **18** | Activo |
| **No Resuelto** | **7** | 10 | **17** | Terminal |
| **Asignado** | **5** | 8 | **13** | Activo |
| **Reabierto** | **5** | 6 | **11** | Activo |
| **Abierto** | **4** | 6 | **10** | Activo |
| **Resuelto - Por Verificar** | **3** | 4 | **7** | Activo |
| **Total** | **150** | **200** | **350** | **113 Term. / 37 Act.** |

### 3.2 Cumplimiento Exacto de las 12 Categorías Solicitadas

| # | Categoría | Cantidad | Detalle ejecutado vía API |
| :-: | :--- | :---: | :--- |
| 1 | Flujo feliz completo (`Cerrado` — Confirmado) | **36** | 18 incluyen chat público, nota interna TI y comentario anulado; resto incluye pausas/reanudaciones reales |
| 2 | Cierre Directo Nivel 1 en apertura (`TI-MT`) | **18** | Creados y cerrados en una transacción por `desireeA` |
| 3 | Resolución Nivel 1 desde detalle (`TI-MT`) | **15** | 6 pasando previamente por `En Espera` con motivo tipificado y 9 resueltos/cerrados desde detalle |
| 4 | Cierre Administrativo (Usuario ilocalizable) | **12** | `tipo_cierre = 'Administrativo'`, `conformidad_usuario = false` y registro de intentos de contacto |
| 5 | Transferencia entre Sub-Áreas (`TI-SOP` ↔ `TI-RED`) | **12** | Justificación técnica >= 10 caracteres, reasignación por el otro gerente (**4 `En Progreso` + 8 `Cerrado`**) |
| 6 | Reabiertos | **10** | Reabiertos por `desireeA` con motivo obligatorio (**5 quedan `Reabierto` + 5 completados hasta `Cerrado`**) |
| 7 | Suplencia por `MESA_TECNICA` | **10** | Asignados por `desireeA` con motivo obligatorio (**3 `Asignado` + 3 `En Progreso` + 4 `Cerrado`**) |
| 8 | En Espera (Pausados) | **8** | Rotación de los 4 motivos tipificados del catálogo |
| 9 | Cerrado como `No Resuelto` | **7** | Dictamen técnico (`causa_raiz`) + observación obligatoria |
| 10 | Cancelados | **8** | 4 desde `Abierto` y 4 desde `Asignado`, cancelados por `desireeA` con motivo |
| 11 | Activos en atención | **8** | **5 `En Progreso` + 3 `Resuelto - Por Verificar`** |
| 12 | En bandeja inicial | **6** | **4 `Abierto` + 2 `Asignado`** |

---

## 4. Distribución por Sub-Gerencia TI y Carga por Técnico

### 4.1 Tickets por Sub-Gerencia TI

| Código | Sub-Gerencia TI | Nuevos (`id 201..350`) | Nuevos Terminales | Nuevos Activos | Total en Diciembre 2026 *(incluye 28 previos de dic.)* | Acumulado Histórico BD |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **`TI-SOP`** | Soporte Técnico | **72** | 51 | 21 | **92** | **169** |
| **`TI-RED`** | Redes y Comunicaciones | **44** | 29 | 15 | **51** | **103** |
| **`TI-MT`** | Mesa Técnica (Nivel 1) | **34** | 33 | 1 | **35** | **78** |
| **Total** | — | **150** | **113** | **37** | **178** | **350** |

### 4.2 Carga Nueva y Acumulada por Técnico Especialista

| Usuario (`nick`) | Nombre Completo | Sub-Gerencia | Nuevos Asignados | Nuevos Activos | Nuevos Terminales | Previos (`<=200`) | Acumulado Total | Acumulado Activos |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`freddyP`** | Freddy Parra | `TI-SOP` (Soporte) | **38** | 10 | 28 | 45 | **83** | 24 |
| **`andelbert`** | Andelbert Martinez | `TI-SOP` (Soporte) | **30** | 9 | 21 | 46 | **76** | 24 |
| **`maikolN`** | Maikol Navarro | `TI-RED` (Redes) | **41** | 14 | 27 | 54 | **95** | 29 |

*(Adicionalmente, `desireeA` en `TI-MT` resolvió y cerró los **33** casos Nivel 1 del nuevo lote, alcanzando **77** casos Nivel 1 acumulados).*

---

## 5. Cumplimiento de SLA y Validación de Endpoints (`robertG` — `DIRECTOR`)

### 5.1 Métricas de SLA

- **Lote nuevo de 150 tickets (`id 201..350`, 142 evaluables excluyendo 8 cancelados):**
  - **Cumplimiento integral de SLA (Asignación + Resolución):** **78.87 %** dentro de SLA (**112 / 142**) vs. **21.13 %** fuera de SLA (**30 / 142**), alineado con el objetivo de **75–80 % dentro / 20–25 % fuera**.
  - **SLA de Asignación:** **78.87 %** (`112 / 142`).
  - **SLA de Resolución:** **86.62 %** (`123 / 142` — impulsado por los cierres inmediatos en primer contacto de `TI-MT`, mientras las sub-gerencias especialistas se ubican en ~80–83 %).
- **Consolidado Diciembre 2026 vía `GET /api/tickets/metricas` (`178` tickets en diciembre: `28` previos + `150` nuevos, `169` evaluables):**
  - **SLA de Asignación global diciembre:** **78.70 %** (`TI-SOP`: 77.91 % · `TI-RED`: 72.92 % · `TI-MT`: 88.57 %).
  - **SLA de Resolución global diciembre:** **85.21 %** (`TI-SOP`: 82.56 % · `TI-RED`: 81.25 % · `TI-MT`: 97.14 %).
  - **Gobernanza en diciembre:** 14 suplencias, 12 reaperturas, 14 transferencias entre áreas, 91 cierres confirmados, 12 cierres administrativos y **88.35 %** de conformidad de usuario.

### 5.2 Verificación de Endpoints como `DIRECTOR` (`robertG`)

| Endpoint Consultado | Estado HTTP | Resultado |
| :--- | :---: | :--- |
| `GET /api/tickets/metricas?fecha_desde=2026-12-01&fecha_hasta=2026-12-31` | `200 OK` | `total_tickets: 178`, `duraciones_negativas: 0` |
| `GET /api/tickets/metricas?fecha_desde=2026-12-01&fecha_hasta=2026-12-04` | `200 OK` | `total_tickets: 178`, `duraciones_negativas: 0` |
| `GET /api/tickets?fecha_desde=2026-12-01&fecha_hasta=2026-12-04&page=1&limit=100` | `200 OK` | `pagination.total: 178` |
| `GET /api/tickets/base-soluciones?page=1&limit=20` | `200 OK` | `pagination.total: 235` |

---

## 6. Incidencias Detectadas y Resueltas Durante la Corrida

> [!TIP]
> **Sin código residual ni alteraciones en repositorios:** Todos los scripts temporales fueron eliminados de `helpdesk-ti-backend` y `git status` confirmó cero modificaciones sobre el código fuente.

1. **Regla de máquina de estados en Resolución Nivel 1 (`TI-MT`):** En `tickets.services.ts`, un ticket `Abierto` de `TI-MT` que no pasa por `En Espera` transiciona directamente `Abierto -> Resuelto - Por Verificar -> Cerrado` (no existe transición directa `Abierto -> En Progreso` sin asignación previa). Se ajustó el flujo del script para respetar estrictamente la máquina de estados oficial.
2. **Precisión de zona horaria en PostgreSQL (`timestamp without time zone`):** La validación pre-commit detectó inicialmente un desfase al combinar `TO_TIMESTAMP()` con `AT TIME ZONE`, haciendo `ROLLBACK` automático sin afectar filas. Se corrigió empleando `SET LOCAL TIME ZONE 'America/Caracas'` y aritmética directa de `INTERVAL` sobre `TIMESTAMP '2026-12-01 08:00:00'`, logrando `COMMIT` limpio con **0** registros fuera de rango.
