<template>
  <q-page class="q-pa-md q-pa-sm-lg admin-page">
    <div class="row items-end justify-between q-gutter-y-sm q-mb-lg">
      <div class="col-12 col-sm-auto">
        <span class="page-eyebrow">
          <q-icon name="timer" size="14px" />
          Administración · Acuerdos SLA
        </span>
        <h1 class="page-title">Prioridades y Configuración de SLAs</h1>
        <p class="page-subtitle">
          Matriz objetiva de prioridades (Impacto × Urgencia), metas de respuesta y reglas de
          suplencia.
        </p>
      </div>
      <div class="col-12 col-sm-auto">
        <q-btn
          color="primary"
          icon="add"
          label="Nueva Prioridad"
          unelevated
          no-caps
          class="btn-nuevo"
          :class="{ 'full-width': $q.screen.xs }"
          @click="abrirModalCrear"
        />
      </div>
    </div>

    <q-card
      flat
      bordered
      class="modern-card overflow-hidden sla-card-contenedor"
      :class="{ 'sla-card-contenedor--dark': $q.dark.isActive }"
    >
      <div class="toolbar-section q-pa-md">
        <div class="row items-center q-col-gutter-sm">
          <div class="col-12 col-sm-8 col-md-9">
            <q-input
              v-model="busqueda"
              debounce="300"
              dense
              outlined
              clearable
              placeholder="Buscar por prioridad, criterio o ejemplo..."
            >
              <template #prepend><q-icon name="search" class="muted" /></template>
            </q-input>
          </div>
          <div class="col-12 col-sm-4 col-md-3">
            <q-select
              v-model="filtroEstado"
              :options="OPCIONES_FILTRO_ESTADO"
              dense
              outlined
              clearable
              options-dense
              :label="filtroEstado === null ? 'Todos los estados' : 'Estado'"
            />
          </div>
        </div>
      </div>

      <q-table
        flat
        v-model:pagination="paginacion"
        class="modern-table tabla-slas"
        :rows="slas"
        :columns="COLUMNAS_SLAS"
        :rows-per-page-options="OPCIONES_FILAS_POR_PAGINA_SLAS"
        row-key="id"
        :loading="cargando"
        :grid="$q.screen.width < 768"
        hide-pagination
        no-data-label="No hay prioridades registradas"
      >
        <template #item="props">
          <div class="col-12 q-pa-xs">
            <q-card
              flat
              bordered
              class="modern-card sla-mobile-card"
              :class="{ 'sla-fila--inactiva': !props.row.is_activo }"
            >
              <div class="sla-mobile-card__top">
                <div class="row items-center justify-between no-wrap q-gutter-x-sm q-mb-xs">
                  <div class="row items-center q-gutter-xs">
                    <PrioridadBadge :prioridad="props.row.nombre" />
                    <span class="chip" :class="props.row.estado === 'Activo' ? 'ok' : 'bad'">
                      <span class="chip__dot" />
                      {{ props.row.estado }}
                    </span>
                  </div>
                  <div class="row items-center q-gutter-xs no-wrap">
                    <q-btn
                      outline
                      unelevated
                      dense
                      color="secondary"
                      icon="edit"
                      size="sm"
                      aria-label="Configurar prioridad"
                      class="btn-accion-icono"
                      @click="abrirModalEditar(props.row)"
                    >
                      <q-tooltip>Configurar prioridad</q-tooltip>
                    </q-btn>
                    <q-btn
                      outline
                      unelevated
                      dense
                      :color="props.row.estado === 'Activo' ? 'negative' : 'positive'"
                      :icon="props.row.estado === 'Activo' ? 'block' : 'check_circle_outline'"
                      size="sm"
                      :aria-label="
                        props.row.estado === 'Activo' ? 'Desactivar prioridad' : 'Activar prioridad'
                      "
                      class="btn-accion-icono"
                      @click="alternarEstado(props.row)"
                    >
                      <q-tooltip>{{
                        props.row.estado === 'Activo' ? 'Desactivar' : 'Activar'
                      }}</q-tooltip>
                    </q-btn>
                  </div>
                </div>

                <div v-if="props.row.descripcion_criterio" class="criterio-texto text-ink q-mb-sm">
                  {{ props.row.descripcion_criterio }}
                </div>
                <div v-else class="text-caption muted q-mb-sm">Sin descripción registrada</div>

                <div class="sla-mobile-card__metrics">
                  <span class="sla-mobile-metric tabular-nums">
                    <span class="muted">Asignación:</span>
                    <span class="text-weight-bold text-secondary">
                      {{ formatearMinutos(props.row.tiempo_max_asignacion_minutos) }}
                    </span>
                  </span>
                  <span class="chip brand tabular-nums">
                    {{ formatearHoras(props.row.tiempo_meta_resolucion_horas) }}
                  </span>
                  <span class="chip" :class="props.row.activa_suplencia ? 'warn' : 'neutral'">
                    <span class="chip__dot" />
                    {{ props.row.activa_suplencia ? 'Suplencia activa' : 'Normal por área' }}
                  </span>
                </div>
              </div>

              <div v-if="props.row.ejemplos_falla" class="sla-mobile-card__callout">
                <div class="sla-ejemplo-callout" :class="claseCalloutPrioridad(props.row.nombre)">
                  <span class="sla-ejemplo-tag">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="m19 15-6 6-1.42-1.42L15.17 16H4V4h2v10h9.17l-3.59-3.58L13 9l6 6z" />
                    </svg>
                    EJ.:
                  </span>
                  <span class="sla-ejemplo-texto">{{ props.row.ejemplos_falla }}</span>
                </div>
              </div>
            </q-card>
          </div>
        </template>

        <template #body="props">
          <q-tr
            :props="props"
            no-hover
            class="sla-fila-principal"
            :class="{
              'sla-fila-principal--con-ejemplo': Boolean(props.row.ejemplos_falla),
              'sla-fila--inactiva': !props.row.is_activo,
              'sla-fila--hover': filaHoverId === props.row.id,
            }"
            @mouseenter="filaHoverId = props.row.id"
            @mouseleave="filaHoverId = null"
          >
            <q-td key="prioridad" :props="props">
              <PrioridadBadge :prioridad="props.row.nombre" />
            </q-td>

            <q-td key="criterio" :props="props" class="celda-wrap">
              <div v-if="props.row.descripcion_criterio" class="criterio-texto text-ink">
                {{ props.row.descripcion_criterio }}
              </div>
              <div v-else class="text-caption muted">Sin descripción registrada</div>
            </q-td>

            <q-td key="metaAsignacion" :props="props">
              <span class="text-weight-bold text-secondary tabular-nums meta-asignacion-txt">
                {{ formatearMinutos(props.row.tiempo_max_asignacion_minutos) }}
              </span>
            </q-td>

            <q-td key="metaResolucion" :props="props">
              <span class="chip brand tabular-nums texto-ancho-completo">
                {{ formatearHoras(props.row.tiempo_meta_resolucion_horas) }}
              </span>
              <span class="chip brand tabular-nums texto-ancho-compacto">
                {{ props.row.tiempo_meta_resolucion_horas }} h lab.
              </span>
            </q-td>

            <q-td key="suplencia" :props="props">
              <span
                class="chip texto-ancho-completo"
                :class="props.row.activa_suplencia ? 'warn' : 'neutral'"
              >
                <span class="chip__dot" />
                {{
                  props.row.activa_suplencia
                    ? 'Activa al vencer asignación'
                    : 'Asignación normal por área'
                }}
              </span>
              <span
                class="chip texto-ancho-compacto"
                :class="props.row.activa_suplencia ? 'warn' : 'neutral'"
              >
                <span class="chip__dot" />
                {{ props.row.activa_suplencia ? 'Suplencia activa' : 'Normal por área' }}
              </span>
            </q-td>

            <q-td key="estado" :props="props">
              <span class="chip" :class="props.row.estado === 'Activo' ? 'ok' : 'bad'">
                <span class="chip__dot" />
                {{ props.row.estado }}
              </span>
            </q-td>

            <q-td key="acciones" :props="props" class="text-right">
              <div class="row items-center justify-end q-gutter-xs no-wrap">
                <q-btn
                  outline
                  unelevated
                  dense
                  color="secondary"
                  icon="edit"
                  size="sm"
                  aria-label="Configurar prioridad"
                  class="btn-accion-icono"
                  @click="abrirModalEditar(props.row)"
                >
                  <q-tooltip>Configurar prioridad</q-tooltip>
                </q-btn>
                <q-btn
                  outline
                  unelevated
                  dense
                  :color="props.row.estado === 'Activo' ? 'negative' : 'positive'"
                  :icon="props.row.estado === 'Activo' ? 'block' : 'check_circle_outline'"
                  size="sm"
                  :aria-label="
                    props.row.estado === 'Activo' ? 'Desactivar prioridad' : 'Activar prioridad'
                  "
                  class="btn-accion-icono"
                  @click="alternarEstado(props.row)"
                >
                  <q-tooltip>{{
                    props.row.estado === 'Activo' ? 'Desactivar' : 'Activar'
                  }}</q-tooltip>
                </q-btn>
              </div>
            </q-td>
          </q-tr>

          <q-tr
            v-if="props.row.ejemplos_falla"
            :props="props"
            no-hover
            class="sla-fila-ejemplo"
            :class="{
              'sla-fila--inactiva': !props.row.is_activo,
              'sla-fila--hover': filaHoverId === props.row.id,
            }"
            @mouseenter="filaHoverId = props.row.id"
            @mouseleave="filaHoverId = null"
          >
            <q-td colspan="7" class="sla-celda-ejemplo">
              <div class="sla-ejemplo-callout" :class="claseCalloutPrioridad(props.row.nombre)">
                <span class="sla-ejemplo-tag">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="m19 15-6 6-1.42-1.42L15.17 16H4V4h2v10h9.17l-3.59-3.58L13 9l6 6z" />
                  </svg>
                  EJ.:
                </span>
                <span class="sla-ejemplo-texto">{{ props.row.ejemplos_falla }}</span>
              </div>
            </q-td>
          </q-tr>
        </template>
      </q-table>

      <!-- 🛡️ [FASE 3 - UI SLAs] Pie de paginación en 3 zonas consistente con Configuraciones -->
      <div class="tabla-footer-3zonas">
        <div class="footer-zona-izq row items-center q-gutter-x-xs">
          <span class="text-caption muted">Mostrar</span>
          <q-select
            v-model="filasPorPagina"
            :options="OPCIONES_FILAS_POR_PAGINA_SLAS"
            dense
            outlined
            options-dense
            hide-bottom-space
            aria-label="Registros por página"
            class="select-filas-pagina"
          />
          <span class="text-caption muted">por página</span>
        </div>

        <div class="footer-zona-centro">
          <q-pagination
            v-model="paginaActual"
            :max="totalPaginas"
            :max-pages="$q.screen.lt.sm ? 3 : 5"
            direction-links
            active-design="unelevated"
            active-color="primary"
            color="grey-7"
            size="sm"
          />
        </div>

        <div class="footer-zona-der text-caption muted tabular-nums">
          {{ textoMostrando }}
        </div>
      </div>
    </q-card>

    <SlaFormDialog
      v-model:abierto="modalAbierto"
      :guardando="guardando"
      :error="errorFormulario"
      :sla-editar="slaEditando"
      @guardar="guardarSla"
    />
    <ConfirmarAccionDialog
      :abierto="confirmacionAbierta"
      v-bind="confirmacionOpciones"
      @responder="responderConfirmacion"
    />
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import SlaFormDialog from '@/components/admin/SlaFormDialog.vue';
import ConfirmarAccionDialog from '@/components/common/ConfirmarAccionDialog.vue';
import PrioridadBadge from '@/components/common/PrioridadBadge.vue';
import {
  COLUMNAS_SLAS,
  OPCIONES_FILAS_POR_PAGINA_SLAS,
  OPCIONES_FILTRO_ESTADO,
  formatearHoras,
  formatearMinutos,
  useSlasCrud,
} from '@/composables/useSlasCrud';

const $q = useQuasar();
const {
  cargando,
  busqueda,
  filtroEstado,
  paginacion,
  filasPorPagina,
  paginaActual,
  totalPaginas,
  slas,
  textoMostrando,
  modalAbierto,
  guardando,
  errorFormulario,
  slaEditando,
  confirmacionAbierta,
  confirmacionOpciones,
  responderConfirmacion,
  abrirModalCrear,
  abrirModalEditar,
  guardarSla,
  alternarEstado,
} = useSlasCrud();

const filaHoverId = ref<number | null>(null);

function claseCalloutPrioridad(prioridad: string): string {
  const n = (prioridad ?? '').trim().toLowerCase();
  if (n.includes('crít') || n.includes('crit')) return 'sla-ejemplo-callout--critica';
  if (n.includes('alta')) return 'sla-ejemplo-callout--alta';
  if (n.includes('media')) return 'sla-ejemplo-callout--media';
  return 'sla-ejemplo-callout--baja';
}
</script>

<style scoped lang="scss">
.admin-page {
  max-width: 1400px;
  margin: 0 auto;
}
.sla-card-contenedor {
  container-type: inline-size;
  container-name: sla-tabla-contenedor;
}

.toolbar-section {
  border-bottom: 1px solid var(--border-subtle);
}
.btn-nuevo {
  padding: 8px 16px;
}

// 🛡️ [FASE 3 - UI SLAs] Tabla compacta sin scroll horizontal + sub-fila callout de ancho completo
.tabla-slas {
  :deep(.q-table__middle) {
    overflow-x: hidden;
  }

  :deep(table.q-table) {
    table-layout: fixed;
    width: 100%;
  }

  // Encabezados compactos en una sola línea
  :deep(thead tr th) {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.25;
    padding: 8px 12px;
  }

  :deep(tbody td) {
    vertical-align: middle;
    height: auto;
    white-space: normal;
    word-break: break-word;
  }

  // Desactiva el hover individual de Quasar (td:before y tr:hover) para aplicar hover unificado al par (fila + ejemplo)
  :deep(tbody td:before) {
    content: none !important;
    background: transparent !important;
  }

  :deep(tbody tr:hover td) {
    background-color: transparent;
  }

  // Fila principal compacta
  :deep(tbody tr.sla-fila-principal td) {
    padding: 9px 12px;
  }

  // Cuando tiene callout inferior, une visualmente la fila principal con su ejemplo
  :deep(tbody tr.sla-fila-principal--con-ejemplo td) {
    padding: 8px 12px 5px;
    border-bottom: none;
  }

  :deep(tbody tr.sla-fila-ejemplo td.sla-celda-ejemplo) {
    padding: 1px 12px 8px;
  }

  // Hover 100% unificado en el bloque completo (fila principal + sub-fila de ejemplo)
  :deep(tbody tr.sla-fila--hover td) {
    background-color: var(--surface-hover) !important;
  }
}

.sla-fila--inactiva {
  opacity: 0.74;
}

.celda-wrap {
  white-space: normal !important;
  word-break: break-word;
}

.criterio-texto {
  font-size: 0.825rem;
  font-weight: 500;
  line-height: 1.35;
}

.meta-asignacion-txt {
  font-size: 0.81rem;
  white-space: nowrap;
}

.texto-ancho-compacto {
  display: none;
}

// Callout fijo de ancho completo con borde izquierdo y etiqueta EJ.: del color exacto de cada prioridad
.sla-ejemplo-callout {
  --ej-border: var(--brand-ink);
  --ej-ink: var(--brand-ink);

  display: flex;
  align-items: baseline;
  gap: 7px;
  padding: 5.5px 12px;
  border-radius: 6px;
  background: var(--surface-subtle);
  border-left: 3px solid var(--ej-border);
  font-size: 0.76rem;
  line-height: 1.4;

  &--critica {
    --ej-border: #be123c;
    --ej-ink: #9f1239;
  }

  &--alta {
    --ej-border: #ea580c;
    --ej-ink: #c2410c;
  }

  &--media {
    --ej-border: #2563eb;
    --ej-ink: #1d4ed8;
  }

  &--baja {
    --ej-border: #64748b;
    --ej-ink: #475569;
  }
}

.sla-card-contenedor--dark {
  .sla-ejemplo-callout--critica {
    --ej-border: #fb7185;
    --ej-ink: #fda4af;
  }

  .sla-ejemplo-callout--alta {
    --ej-border: #fb923c;
    --ej-ink: #fdba74;
  }

  .sla-ejemplo-callout--media {
    --ej-border: #60a5fa;
    --ej-ink: #93c5fd;
  }

  .sla-ejemplo-callout--baja {
    --ej-border: #94a3b8;
    --ej-ink: #cbd5e1;
  }
}

.sla-ejemplo-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--ej-ink);
  flex-shrink: 0;
}

.sla-ejemplo-texto {
  color: var(--text-muted);
}

// Adaptación para Tablet (768px-1023px) y contenedores de ancho medio
@container sla-tabla-contenedor (max-width: 1020px) {
  .texto-ancho-completo {
    display: none;
  }

  .texto-ancho-compacto {
    display: inline-flex;
  }

  .tabla-slas {
    :deep(thead tr th) {
      padding: 8px 8px;
      font-size: 0.66rem;
    }

    :deep(tbody tr.sla-fila-principal td) {
      padding: 8px 8px;
    }

    :deep(tbody tr.sla-fila-principal--con-ejemplo td) {
      padding: 8px 8px 5px;
    }

    :deep(tbody tr.sla-fila-ejemplo td.sla-celda-ejemplo) {
      padding: 1px 8px 8px;
    }
  }
}

// Tarjetas compactas en Mobile (< 768px)
.sla-mobile-card {
  &__top {
    padding: 10px 12px 9px;
  }

  &__metrics {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  &__callout {
    padding: 0 12px 10px;
  }
}

.sla-mobile-metric {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2.5px 8px;
  border-radius: 6px;
  background: var(--surface-subtle);
  font-size: 0.73rem;
}

.btn-accion-icono {
  width: 30px;
  height: 30px;
  min-width: 30px;
  min-height: 30px;
  padding: 0;
  border-radius: var(--radius-sm);
}

// Pie de tabla de 3 zonas consistente con Configuraciones y Catálogo
.tabla-footer-3zonas {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  border-top: 1px solid var(--border-subtle);
  padding: 12px 16px;
}

.footer-zona-izq {
  justify-self: start;
}

.footer-zona-centro {
  justify-self: center;
}

.footer-zona-der {
  justify-self: end;
}

.select-filas-pagina {
  width: 68px;

  :deep(.q-field__control) {
    min-height: 30px;
    height: 30px;
  }

  :deep(.q-field__native),
  :deep(.q-field__marginal) {
    min-height: 30px;
    height: 30px;
    font-size: 0.78rem;
  }
}

@media (max-width: 639px) {
  .tabla-footer-3zonas {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
  }

  .footer-zona-izq,
  .footer-zona-centro,
  .footer-zona-der {
    justify-self: center;
  }
}
</style>
