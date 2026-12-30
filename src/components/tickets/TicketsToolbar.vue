<template>
  <!-- 🛡️ [FASE 3 - UI BANDEJA] Barra de filtros fluida (grilla Quasar): Fecha → Buscar → Sub-Gerencia → Prioridades → Técnicos → Filtrar -->
  <q-card-section class="q-pa-md toolbar">
    <div class="row items-center q-col-gutter-sm">
      <!-- 1. Control Mensual reutilizable -->
      <div class="col-12 col-sm-6 col-md-auto">
        <SelectorMesCalendario
          :anio-seleccionado="anioSeleccionado"
          :mes-seleccionado="mesSeleccionado"
          :anio-actual-sistema="anioActualSistema"
          :mes-actual-sistema="mesActualSistema"
          :es-mes-actual="esMesActual"
          @seleccionar-mes="(anio, mes) => emit('seleccionarMes', anio, mes)"
          @desplazar-mes="(delta) => emit('desplazarMes', delta)"
          @ir-mes-actual="emit('irMesActual')"
        />
      </div>

      <!-- 2. Buscar tickets -->
      <div class="col-12 col-sm-6 col-md busqueda-col">
        <q-input
          :model-value="busqueda"
          outlined
          dense
          clearable
          hide-bottom-space
          placeholder="Buscar ticket..."
          class="busqueda-input"
          @update:model-value="(val) => emit('update:busqueda', String(val ?? ''))"
        >
          <template #prepend>
            <q-icon name="search" size="18px" color="grey-6" />
          </template>
        </q-input>
      </div>

      <!-- 3. Sub-Gerencia TI (Director / Mesa Técnica / Admin) -->
      <div v-if="mostrarFiltroDepartamento" class="col-12 col-sm-6 col-md-2">
        <q-select
          :model-value="idDepartamentoFiltro"
          :options="opcionesDepartamentosTi"
          option-value="valor"
          option-label="etiqueta"
          emit-value
          map-options
          outlined
          dense
          clearable
          options-dense
          hide-bottom-space
          :label="idDepartamentoFiltro === null ? 'Todas las Sub-Gerencias TI' : 'Sub-Gerencia TI'"
          aria-label="Filtrar por Sub-Gerencia TI"
          class="select-toolbar"
          @update:model-value="
            (val) => emit('update:idDepartamentoFiltro', (val ?? null) as ValorFiltroDepartamento | null)
          "
        />
      </div>

      <!-- 4. Prioridades (todos los roles) -->
      <div v-if="mostrarFiltroPrioridad" class="col-12 col-sm-6 col-md-2">
        <q-select
          :model-value="prioridadFiltro"
          :options="opcionesPrioridadesFiltro"
          option-value="valor"
          option-label="etiqueta"
          emit-value
          map-options
          outlined
          dense
          clearable
          options-dense
          hide-bottom-space
          :label="prioridadFiltro === null ? 'Todas las prioridades' : 'Prioridad'"
          aria-label="Filtrar por prioridad SLA"
          class="select-toolbar"
          @update:model-value="
            (val) => emit('update:prioridadFiltro', (val as ValorFiltroPrioridad | null) ?? null)
          "
        />
      </div>

      <!-- 5. Técnicos (Gerente de Área / Director / Mesa Técnica / Admin) -->
      <div v-if="mostrarFiltroTecnico" class="col-12 col-sm-6 col-md-2">
        <q-select
          :model-value="idTecnicoFiltro"
          :options="opcionesTecnicosFiltro"
          option-value="valor"
          option-label="etiqueta"
          emit-value
          map-options
          outlined
          dense
          clearable
          options-dense
          hide-bottom-space
          :label="idTecnicoFiltro === null ? 'Todos los técnicos' : 'Técnico'"
          aria-label="Filtrar por técnico"
          class="select-toolbar"
          @update:model-value="
            (val) =>
              emit(
                'update:idTecnicoFiltro',
                (val as ValorFiltroTecnico | null) ?? null,
              )
          "
        />
      </div>

      <!-- 5b. Participación (solo rol TECNICO en Mi Cola de Trabajo) -->
      <div v-if="mostrarFiltroParticipacion" class="col-12 col-sm-6 col-md-2">
        <q-select
          :model-value="participacionFiltro"
          :options="opcionesParticipacionFiltro"
          option-value="valor"
          option-label="etiqueta"
          emit-value
          map-options
          outlined
          dense
          clearable
          options-dense
          hide-bottom-space
          :label="participacionFiltro === null ? 'Participación: Todos' : 'Participación'"
          aria-label="Filtrar por participación"
          class="select-toolbar"
          @update:model-value="
            (val) =>
              emit(
                'update:participacionFiltro',
                (val as ValorFiltroParticipacion | null) ?? null,
              )
          "
        />
      </div>

      <!-- 6. Botón Filtrar por Estado -->
      <div class="col-12 col-sm-6 col-md-auto row items-center no-wrap q-gutter-x-sm">
        <q-btn
          outline
          unelevated
          no-caps
          dense
          color="secondary"
          icon="filter_list"
          label="Filtrar"
          class="btn-filtrar q-px-md"
          :ripple="false"
        >
          <q-badge
            v-if="estadosFiltro.length > 0"
            floating
            rounded
            color="primary"
            text-color="white"
          >
            {{ estadosFiltro.length }}
          </q-badge>
          <q-menu anchor="bottom right" self="top right">
            <q-list dense style="min-width: 220px" class="q-py-xs">
              <q-item-label header class="text-uppercase text-caption q-pb-xs">
                Estado
              </q-item-label>
              <q-item v-for="estado in estadosDisponibles" :key="estado" tag="label" dense>
                <q-item-section avatar>
                  <q-checkbox
                    :model-value="estadosFiltro"
                    :val="estado"
                    dense
                    color="primary"
                    @update:model-value="(val) => emit('update:estadosFiltro', val)"
                  />
                </q-item-section>
                <q-item-section>{{ estado }}</q-item-section>
              </q-item>
              <q-separator class="q-my-xs" />
              <q-item
                clickable
                dense
                :disable="cantidadFiltrosActivos === 0"
                @click="emit('limpiar')"
              >
                <q-item-section class="text-caption text-primary">
                  Limpiar filtros
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>
    </div>
  </q-card-section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import SelectorMesCalendario from '@/components/common/SelectorMesCalendario.vue';
import {
  type OpcionFiltroSelect,
  type ValorFiltroDepartamento,
  type ValorFiltroParticipacion,
  type ValorFiltroPrioridad,
  type ValorFiltroTecnico,
} from '@/composables/useTickets';
import type { EstadoTicket } from '@/models/types';

const props = defineProps<{
  busqueda: string;
  estadosFiltro: EstadoTicket[];
  idDepartamentoFiltro: ValorFiltroDepartamento | null;
  idTecnicoFiltro: ValorFiltroTecnico | null;
  prioridadFiltro: ValorFiltroPrioridad | null;
  participacionFiltro?: ValorFiltroParticipacion | null;
  anioSeleccionado: number;
  mesSeleccionado: number;
  anioActualSistema: number;
  mesActualSistema: number;
  esMesActual: boolean;
  mostrarFiltroDepartamento: boolean;
  mostrarFiltroTecnico: boolean;
  mostrarFiltroPrioridad: boolean;
  mostrarFiltroParticipacion?: boolean;
  opcionesDepartamentosTi: readonly OpcionFiltroSelect<ValorFiltroDepartamento>[];
  opcionesTecnicosFiltro: readonly OpcionFiltroSelect<ValorFiltroTecnico>[];
  opcionesPrioridadesFiltro: readonly OpcionFiltroSelect<ValorFiltroPrioridad>[];
  opcionesParticipacionFiltro?: readonly OpcionFiltroSelect<ValorFiltroParticipacion | null>[];
  estadosDisponibles: readonly EstadoTicket[];
  totalResultados: number;
}>();

const emit = defineEmits<{
  'update:busqueda': [valor: string];
  'update:estadosFiltro': [valor: EstadoTicket[]];
  'update:idDepartamentoFiltro': [valor: ValorFiltroDepartamento | null];
  'update:idTecnicoFiltro': [valor: ValorFiltroTecnico | null];
  'update:prioridadFiltro': [valor: ValorFiltroPrioridad | null];
  'update:participacionFiltro': [valor: ValorFiltroParticipacion | null];
  seleccionarMes: [anio: number, mesIndex: number];
  desplazarMes: [delta: -1 | 1];
  irMesActual: [];
  limpiar: [];
}>();

const cantidadFiltrosActivos = computed(
  () =>
    props.estadosFiltro.length +
    (props.idDepartamentoFiltro !== null ? 1 : 0) +
    (props.idTecnicoFiltro !== null ? 1 : 0) +
    (props.prioridadFiltro !== null ? 1 : 0) +
    ((props.participacionFiltro ?? null) !== null ? 1 : 0),
);
</script>


<style scoped lang="scss">
.toolbar {
  border-bottom: 1px solid var(--border);
}

.busqueda-col {
  min-width: 200px;
}

.busqueda-input {
  width: 100%;

  :deep(.q-field__control) {
    height: 40px;
  }
}

.select-toolbar {
  width: 100%;

  :deep(.q-field__control),
  :deep(.q-field__marginal) {
    min-height: 40px;
    height: 40px;
  }

  :deep(.q-field__native) {
    font-size: 0.82rem;
    font-weight: 500;

    > span {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.btn-filtrar {
  border-color: var(--border);
  height: 40px;
}

@media (max-width: 599px) {
  .busqueda-col {
    min-width: 0;
    width: 100%;
  }
}
</style>
