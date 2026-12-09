# Data QA generada: 200 tickets (últimos 60 días)

BD `10.16.12.50 / db_helpdesk_ti`. La creación se hizo vía API real (853 peticiones, 0 reintentos 429). Después se ajustaron las fechas en PostgreSQL, en una sola transacción y solo sobre los 200 IDs.

## Tickets por estado
| Estado | Tickets |
|---|---|
| Cerrado (114 Confirmado + 16 Administrativo) | 130 |
| En Progreso | 16 |
| Cancelado | 10 |
| En Espera | 10 |
| No Resuelto | 10 |
| Asignado | 8 |
| Reabierto | 6 |
| Abierto | 6 |
| Resuelto - Por Verificar | 4 |
| **Total** | **200** |

Terminales: 150. Activos: 50. Cada categoría respeta la distribución pedida.

## Por sub-gerencia TI
| Área actual | Tickets |
|---|---|
| TI-SOP (Soporte) | 97 |
| TI-RED (Redes) | 59 |
| TI-MT (Mesa Técnica, Nivel 1) | 44 |

Los tickets se asignaron solo a técnicos del área del gerente que asigna. Las asignaciones con técnico de otra área fueron 0.

## Por rango y mes
- Últimos 30 días: 125 tickets. Días 31–60: 75 tickets.
- Por mes de creación: oct-2026 70, nov-2026 102, dic-2026 28.
- Creación entre 2026-10-05 y 2026-12-03. Ninguna cae en fin de semana ni fuera de 08:00–17:00.
- Los 50 activos se crearon en los últimos 10 días, y 16 de ellos en las últimas 48 h.

## Carga por técnico
| Técnico | Área | Tickets | Terminales | Activos |
|---|---|---|---|---|
| freddyP | Soporte | 45 | 31 | 14 |
| andelbert | Soporte | 46 | 31 | 15 |
| maikolN | Redes | 54 | 39 | 15 |
| desireeA (Nivel 1, TI-MT) | Mesa Técnica | 44 | 44 | 0 |

Hay 11 tickets sin técnico (6 `Abierto` y 5 `Cancelado` sin asignar).

## Gobernanza
- Suplencias: 12.
- Transferencias Soporte↔Redes: 16 (8 en cada sentido).
- Reaperturas: 12.
- Pausas por motivo: Repuesto/compra 7, Proveedor externo 7, Usuario no disponible 6, Esperando autorización 6.
- Comentarios manuales: 45 públicos, 30 internos, 15 anulados.

## SLA
- Con el tablero de la app (`/tickets/metricas`, 60 días): cumplimiento de asignación 85,8 % y de resolución 88,4 %. La tasa de reapertura es 9 %.
- Con mi propio cálculo sobre los 200 tickets: 49 (24,5 %) incumplen asignación o resolución (descontando pausas).
  - Asignación: 24 % de los tickets asignados fuera de Mesa Técnica. Las transferencias y las 12 suplencias empujan esa cifra.
  - Resolución: 11 %.

## Validación con `robertG` (DIRECTOR)
`/api/tickets/metricas` y `/api/tickets` respondieron HTTP 200 sin duraciones negativas en los tres rangos:

| Rango | Tickets |
|---|---|
| Mes actual | 28 |
| Últimos 30 días | 125 |
| Últimos 60 días | 200 |

Chequeos de integridad en BD, todos con resultado 0:
- bitácora desordenada;
- comentarios o bitácora anteriores a la creación;
- cadena `creación ≤ asignación ≤ inicio ≤ resolución ≤ cierre` rota;
- anulaciones inválidas;
- fechas futuras.

## Cambios que debes conocer
> [!WARNING]
> - **`is_new_user` pasó de `true` a `false`** en los 7 usuarios (`UPDATE` directo en PostgreSQL, aprobado por ti). Sus contraseñas no se tocaron y siguen siendo `12345678`. Si quieres el comportamiento original, ejecuta `UPDATE usuarios SET is_new_user = true WHERE nick IN (...)`.
> - **Folios renumerados por orden cronológico:** ahora van de `INC-2026-0001` a `INC-2026-0200` según la fecha de creación. `tickets_folio_secuencia` quedó en 200.
> - **Solicitantes:** se ajustaron sus `fecha_creacion` y `fecha_actualizacion` a las de sus tickets. Todos los solicitantes de la BD eran de esta corrida (la tabla estaba vacía).
> - El backend que levanté para la corrida ya está detenido. Al arrancar corre `cargaDataInicial()` (el seed de datos iniciales).

## Limpieza
- Script temporal `tmp_qa/` eliminado.
- `git status` en `helpdesk-ti-backend`: limpio.
- `git status` en `helpdesk-ti`: solo aparece `.agents/workflows/generar-data-qa.md` sin rastrear, que ya existía.

Incidencias: ninguna. Hubo cero errores HTTP 4xx/5xx, y el piloto de 16 tickets pasó a la primera.
