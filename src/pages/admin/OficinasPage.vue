<template>
  <q-page class="q-pa-md q-pa-sm-lg oficina-page">
    <!-- Encabezado de página -->
    <div class="row items-end justify-between q-gutter-y-sm q-mb-lg">
      <div class="col-12 col-sm-auto">
        <span class="page-eyebrow">
          <q-icon name="local_post_office" size="14px" />
          Administración · Estructura
        </span>
        <h1 class="page-title">Oficinas Postales</h1>
        <p class="page-subtitle">
          Catálogo institucional de sedes, centros postales y oficinas postales telegráficas.
        </p>
      </div>

      <div class="col-12 col-sm-auto row items-center q-gutter-sm">
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="add"
          label="Nueva Oficina"
          class="btn-nuevo"
          :class="{ 'full-width': $q.screen.xs }"
          @click="abrirModalCrear"
        />
      </div>
    </div>

    <!-- Contenedor principal de filtros y tabla -->
    <q-card flat bordered class="modern-card tabla-wrapper">
      <div class="toolbar-section q-pa-md">
        <div class="row items-center q-col-gutter-sm">
          <div class="col-12 col-sm-8 col-md-9">
            <q-input
              v-model="busqueda"
              debounce="250"
              dense
              outlined
              clearable
              placeholder="Buscar por código o nombre de oficina..."
            >
              <template #prepend>
                <q-icon name="search" size="18px" class="filter-icon" />
              </template>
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
        :rows="oficinasFiltradas"
        :columns="COLUMNAS_OFICINAS"
        :rows-per-page-options="OPCIONES_FILAS_POR_PAGINA_OFICINAS"
        row-key="id"
        :loading="cargando"
        :grid="$q.screen.lt.md"
        hide-pagination
        no-data-label="No se encontraron oficinas postales con los filtros seleccionados"
        class="modern-table tabla-oficinas"
      >
        <!-- Vista móvil en tarjetas Bento -->
        <template #item="props">
          <div class="col-12 col-sm-6 q-pa-xs">
            <q-card flat bordered class="modern-card q-pa-md full-height column justify-between">
              <div>
                <div class="row items-center justify-between no-wrap q-gutter-x-sm q-mb-sm">
                  <span class="chip brand chip-codigo tabular-nums">{{ props.row.codigo }}</span>
                  <span
                    class="soft-badge shrink-0"
                    :class="props.row.estado === 'Activo' ? 'soft-badge--ok' : 'soft-badge--bad'"
                  >
                    <span class="soft-badge__dot" />
                    {{ props.row.estado }}
                  </span>
                </div>

                <div class="row items-center q-gutter-xs q-mb-sm">
                  <span class="oficina-name">{{ props.row.nombre }}</span>
                  <span v-if="esOficinaPrincipal(props.row)" class="soft-badge soft-badge--primary">
                    Sede Principal
                  </span>
                </div>
              </div>

              <div class="row items-center justify-end q-pt-sm mobile-card-divider">
                <div class="row items-center q-gutter-xs no-wrap">
                  <q-btn
                    outline
                    unelevated
                    dense
                    color="secondary"
                    icon="edit"
                    size="sm"
                    aria-label="Editar oficina postal"
                    class="btn-accion-icono"
                    @click="abrirModalEditar(props.row)"
                  >
                    <q-tooltip>Editar oficina</q-tooltip>
                  </q-btn>
                  <q-btn
                    v-if="!esOficinaPrincipal(props.row)"
                    outline
                    unelevated
                    dense
                    :color="props.row.estado === 'Activo' ? 'negative' : 'positive'"
                    :icon="props.row.estado === 'Activo' ? 'block' : 'check_circle_outline'"
                    size="sm"
                    :aria-label="
                      props.row.estado === 'Activo' ? 'Desactivar oficina postal' : 'Activar oficina postal'
                    "
                    class="btn-accion-icono"
                    @click="alternarEstado(props.row)"
                  >
                    <q-tooltip>{{ props.row.estado === 'Activo' ? 'Desactivar' : 'Activar' }}</q-tooltip>
                  </q-btn>
                </div>
              </div>
            </q-card>
          </div>
        </template>

        <template #body-cell-codigo="props">
          <q-td :props="props">
            <span class="chip brand chip-codigo tabular-nums">
              {{ props.row.codigo }}
            </span>
          </q-td>
        </template>

        <template #body-cell-nombre="props">
          <q-td :props="props" class="celda-wrap">
            <div class="row items-center q-gutter-xs">
              <span class="oficina-name">{{ props.row.nombre }}</span>
              <span v-if="esOficinaPrincipal(props.row)" class="soft-badge soft-badge--primary">
                Sede Principal
              </span>
            </div>
          </q-td>
        </template>

        <template #body-cell-estado="props">
          <q-td :props="props">
            <span
              class="soft-badge"
              :class="props.row.estado === 'Activo' ? 'soft-badge--ok' : 'soft-badge--bad'"
            >
              <span class="soft-badge__dot" />
              {{ props.row.estado }}
            </span>
          </q-td>
        </template>

        <template #body-cell-acciones="props">
          <q-td :props="props" class="text-right">
            <div class="row items-center justify-end no-wrap q-gutter-xs">
              <q-btn
                outline
                unelevated
                dense
                color="secondary"
                icon="edit"
                size="sm"
                class="btn-accion-icono"
                aria-label="Editar oficina postal"
                @click="abrirModalEditar(props.row)"
              >
                <q-tooltip>Editar oficina</q-tooltip>
              </q-btn>
              <q-btn
                v-if="!esOficinaPrincipal(props.row)"
                outline
                unelevated
                dense
                :color="props.row.estado === 'Activo' ? 'negative' : 'positive'"
                :icon="props.row.estado === 'Activo' ? 'block' : 'check_circle_outline'"
                size="sm"
                class="btn-accion-icono"
                :aria-label="
                  props.row.estado === 'Activo' ? 'Desactivar oficina postal' : 'Activar oficina postal'
                "
                @click="alternarEstado(props.row)"
              >
                <q-tooltip>{{ props.row.estado === 'Activo' ? 'Desactivar' : 'Activar' }}</q-tooltip>
              </q-btn>
            </div>
          </q-td>
        </template>
      </q-table>

      <!-- Pie de paginación en 3 zonas consistente con Departamentos -->
      <div class="tabla-footer-3zonas">
        <div class="footer-zona-izq row items-center q-gutter-x-xs">
          <span class="text-caption muted">Mostrar</span>
          <q-select
            v-model="filasPorPagina"
            :options="OPCIONES_FILAS_POR_PAGINA_OFICINAS"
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

    <OficinaFormDialog
      v-model:abierto="modalAbierto"
      :guardando="guardando"
      :error="errorFormulario"
      :oficina-editar="oficinaEditando"
      :codigo-oficina-principal="codigoOficinaPrincipal"
      @guardar="guardarOficina"
    />
    <ConfirmarAccionDialog
      :abierto="confirmacionAbierta"
      v-bind="confirmacionOpciones"
      @responder="responderConfirmacion"
    />
  </q-page>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import OficinaFormDialog from '@/components/admin/OficinaFormDialog.vue';
import ConfirmarAccionDialog from '@/components/common/ConfirmarAccionDialog.vue';
import {
  COLUMNAS_OFICINAS,
  OPCIONES_FILAS_POR_PAGINA_OFICINAS,
  OPCIONES_FILTRO_ESTADO,
  useOficinasView,
} from '@/composables/useOficinasView';

const $q = useQuasar();

const {
  cargando,
  codigoOficinaPrincipal,
  esOficinaPrincipal,
  busqueda,
  filtroEstado,
  paginacion,
  filasPorPagina,
  paginaActual,
  totalPaginas,
  oficinasFiltradas,
  textoMostrando,
  modalAbierto,
  guardando,
  errorFormulario,
  oficinaEditando,
  confirmacionAbierta,
  confirmacionOpciones,
  responderConfirmacion,
  abrirModalCrear,
  abrirModalEditar,
  guardarOficina,
  alternarEstado,
} = useOficinasView();
</script>

<style scoped lang="scss">
.oficina-page {
  max-width: 1400px;
  margin: 0 auto;
}

.btn-nuevo {
  padding: 8px 16px;
}

.chip-codigo {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  max-width: 100%;
  white-space: nowrap;
}

.tabla-wrapper {
  overflow: hidden;
}

.toolbar-section {
  border-bottom: 1px solid var(--border-subtle);
}

.filter-icon {
  color: var(--text-muted);
}

.oficina-name {
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.35;
}

.mobile-card-divider {
  border-top: 1px solid var(--border-subtle);
}

.tabla-oficinas {
  :deep(.q-table__middle) {
    overflow-x: hidden;
  }

  :deep(table.q-table) {
    table-layout: fixed;
    width: 100%;
  }

  :deep(thead tr th) {
    white-space: normal;
    line-height: 1.25;
    padding: 11px 12px;
  }

  :deep(tbody td) {
    height: auto;
    white-space: normal;
    word-break: break-word;
    padding: 12px;
  }
}

.celda-wrap {
  white-space: normal !important;
  word-break: break-word;
}

.shrink-0 {
  flex-shrink: 0;
}

.btn-accion-icono {
  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
  padding: 0;
  border-radius: var(--radius-sm);
}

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
