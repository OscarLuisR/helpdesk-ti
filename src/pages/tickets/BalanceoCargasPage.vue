<!-- 🛡️ [FASE 3.5 / UI - VISTAS] Balanceo de Cargas en vivo para Gerente de Área (/gerencia/asignacion) -->
<template>
  <q-page class="q-pa-md q-pa-sm-lg balanceo-page">
    <div class="row items-end justify-between q-gutter-y-sm q-mb-lg">
      <div class="col-12 col-sm-auto">
        <span class="page-eyebrow">
          <q-icon name="balance" size="14px" />
          Gerencia de Área · Asignación
        </span>
        <h1 class="page-title">Balanceo de Cargas</h1>
        <p class="page-subtitle">
          Selecciona un ticket pendiente o reasignable a la izquierda y asígnalo en un clic al
          técnico con mejor disponibilidad a la derecha.
        </p>
      </div>
      <div class="col-12 col-sm-auto row items-center q-gutter-sm">
        <q-btn
          outline
          unelevated
          no-caps
          color="secondary"
          icon="refresh"
          label="Actualizar"
          :class="{ 'col-grow': $q.screen.xs }"
          :loading="cargando"
          @click="cargarDatos"
        />
        <q-btn
          outline
          unelevated
          no-caps
          color="primary"
          icon="folder_open"
          label="Ir a Bandeja"
          :class="{ 'col-grow': $q.screen.xs }"
          to="/gerencia/bandeja"
        />
      </div>
    </div>

    <div v-if="errorCarga" class="form-error q-pa-md rounded-borders q-mb-md">
      {{ errorCarga }}
    </div>

    <div class="row q-col-gutter-lg items-start">
      <!-- Columna izquierda: Cola de tickets por asignar / reasignar -->
      <div class="col-12 col-md-5">
        <q-card flat bordered class="modern-card overflow-hidden">
          <div class="q-pa-md cola-header">
            <div class="row items-center justify-between q-gutter-xs q-mb-sm">
              <span class="text-subtitle2 text-weight-bold text-ink">
                Tickets de tu Sub-Gerencia
              </span>
              <div class="modo-toggle-group">
                <button
                  type="button"
                  class="modo-toggle-btn"
                  :class="{ 'modo-toggle-btn--active': modoCola === 'pendientes' }"
                  @click="cambiarModoCola('pendientes')"
                >
                  Sin asignar ({{ totalSinAsignar }})
                </button>
                <button
                  type="button"
                  class="modo-toggle-btn"
                  :class="{ 'modo-toggle-btn--active': modoCola === 'reasignables' }"
                  @click="cambiarModoCola('reasignables')"
                >
                  Reasignables ({{ totalReasignables }})
                </button>
              </div>
            </div>

            <q-input
              v-model="busquedaTicket"
              outlined
              dense
              clearable
              placeholder="Filtrar por folio, solicitante o incidencia..."
            >
              <template #prepend>
                <q-icon name="search" size="18px" class="muted" />
              </template>
            </q-input>
          </div>

          <div class="q-pa-md">
            <div v-if="cargandoCola && !ticketsColaPaginados.length" class="text-center q-pa-lg">
              <q-spinner color="primary" size="28px" />
            </div>

            <div v-else-if="!ticketsColaPaginados.length" class="empty-box q-pa-lg text-center muted">
              {{
                modoCola === 'pendientes'
                  ? 'No hay tickets Abiertos o Reabiertos pendientes de asignar en tu área.'
                  : 'No hay tickets Asignados o En Espera disponibles para reasignar.'
              }}
            </div>

            <div v-else class="q-gutter-y-sm">
              <div
                v-for="item in ticketsColaPaginados"
                :key="item.ticket.id"
                class="ticket-item q-pa-sm cursor-pointer"
                :class="{ 'ticket-item--selected': ticketSeleccionadoId === item.ticket.id }"
                @click="seleccionarTicket(item.ticket)"
              >
                <div class="row items-start justify-between no-wrap q-gutter-x-sm q-mb-xs">
                  <div class="row items-center q-gutter-xs min-w-0 col">
                    <strong class="text-primary tabular-nums">{{ item.ticket.folio }}</strong>
                    <PrioridadBadge :prioridad="item.ticket.prioridad" compacto />
                    <span class="chip" :class="ESTADO_CLASS[item.ticket.estado]">
                      <span class="chip__dot" />
                      {{ item.ticket.estado }}
                    </span>
                  </div>
                  <q-btn
                    outline
                    unelevated
                    dense
                    size="sm"
                    color="secondary"
                    icon="visibility"
                    class="btn-accion-icono shrink-0"
                    :aria-label="`Ver detalle de ${item.ticket.folio}`"
                    @click.stop="abrirDetalle(item.ticket)"
                  >
                    <q-tooltip>Ver detalle</q-tooltip>
                  </q-btn>
                </div>

                <div class="text-body2 text-weight-medium text-ink texto-wrap">
                  {{ item.ticket.catalogo_incidencia }}
                </div>
                <div class="text-caption muted texto-wrap q-mt-xs">
                  {{ item.ticket.solicitante }} · {{ item.ticket.departamento_solicitante }}
                </div>

                <div
                  class="row items-center justify-between q-gutter-x-sm q-mt-sm q-pt-xs ticket-meta-footer text-caption tabular-nums"
                >
                  <span :class="item.vencido ? 'text-negative text-weight-bold' : 'muted'">
                    Meta asig.: {{ item.ticket.tiempo_max_asignacion_minutos }}m · Lleva
                    {{ item.minutosTranscurridos }}m
                  </span>
                  <span v-if="item.ticket.tecnico" class="muted row items-center q-gutter-x-xs">
                    <span>
                      Actual: <strong class="text-ink">{{ item.ticket.tecnico }}</strong>
                    </span>
                    <span
                      v-if="(item.ticket.cantidad_apoyos_activos ?? 0) > 0"
                      class="chip estado-asignado chip-apoyo-mini tabular-nums"
                    >
                      +{{ item.ticket.cantidad_apoyos_activos }}
                      <q-tooltip>
                        Apoyo:
                        {{
                          (item.ticket.apoyos_activos ?? []).map((a) => a.tecnico).join(', ')
                        }}
                      </q-tooltip>
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- 🛡️ [FASE 3 - UI BALANCEO] Pie de paginación organizado en la cola -->
          <div class="cola-footer">
            <div class="row items-center q-gutter-x-xs">
              <span class="text-caption muted">Mostrar</span>
              <q-select
                v-model="filasPorPagina"
                :options="OPCIONES_FILAS_COLA"
                dense
                outlined
                options-dense
                hide-bottom-space
                aria-label="Tickets por página"
                class="select-filas-pagina"
              />
            </div>

            <q-pagination
              v-model="paginaActual"
              :max="totalPaginas"
              :max-pages="$q.screen.lt.sm ? 3 : 4"
              direction-links
              active-design="unelevated"
              active-color="primary"
              color="grey-7"
              size="sm"
            />

            <span class="text-caption muted tabular-nums">{{ textoMostrandoCola }}</span>
          </div>
        </q-card>
      </div>

      <!-- Columna derecha: Tarjetas de técnicos con carga en vivo -->
      <div class="col-12 col-md-7">
        <q-card flat bordered class="modern-card q-pa-md">
          <div class="q-mb-sm">
            <div class="text-subtitle2 text-weight-bold text-ink">
              Plantilla Técnica Disponible ({{ tarjetasTecnicos.length }})
            </div>
            <div class="text-caption muted texto-wrap q-mt-xs">
              <template v-if="ticketSeleccionado">
                Ticket seleccionado:
                <strong class="text-primary">{{ ticketSeleccionado.folio }}</strong> —
                {{ ticketSeleccionado.catalogo_incidencia }}
              </template>
              <template v-else>
                Selecciona un ticket a la izquierda para habilitar la asignación en un clic.
              </template>
            </div>
          </div>

          <q-input
            v-if="ticketSeleccionado"
            v-model="notaAsignacion"
            outlined
            dense
            maxlength="300"
            placeholder="Observación opcional para bitácora al asignar..."
            class="q-mb-md"
          />

          <div v-if="cargando && !tarjetasTecnicos.length" class="text-center q-pa-lg">
            <q-spinner color="primary" size="28px" />
          </div>

          <div v-else-if="!tarjetasTecnicos.length" class="empty-box q-pa-lg text-center muted">
            No se encontraron técnicos activos registrados en tu sub-gerencia.
          </div>

          <div v-else class="row q-col-gutter-md">
            <div v-for="tec in tarjetasTecnicos" :key="tec.id" class="col-12 col-sm-6">
              <div
                class="tech-card q-pa-md full-height column justify-between"
                :class="{
                  'tech-card--ideal': tec.cargaActiva === 0,
                  'tech-card--actual': ticketSeleccionado?.id_tecnico === tec.id,
                  'tech-card--apoyo': esApoyoEnTicketSeleccionado(tec.id),
                }"
              >
                <div>
                  <div class="row items-start justify-between no-wrap q-gutter-x-sm q-mb-xs">
                    <div class="text-weight-bold text-ink texto-wrap min-w-0 col">
                      {{ tec.nombre_completo }}
                    </div>
                    <span
                      class="chip shrink-0"
                      :class="
                        tec.enProgreso > 0
                          ? 'estado-progreso'
                          : tec.cargaActiva > 0
                            ? 'estado-espera'
                            : 'estado-asignado'
                      "
                    >
                      <span class="chip__dot" />
                      {{
                        tec.enProgreso > 0
                          ? 'Atendiendo'
                          : tec.cargaActiva > 0
                            ? 'En cola'
                            : 'Disponible'
                      }}
                    </span>
                  </div>

                  <div class="text-caption muted q-mb-sm tabular-nums">
                    @{{ tec.nick }} · Carga activa:
                    <strong class="text-ink">{{ tec.cargaActiva }}</strong>
                  </div>

                  <div class="row q-gutter-xs q-mb-sm">
                    <span class="chip estado-asignado tabular-nums"
                      >Asign: {{ tec.asignados }}</span
                    >
                    <span class="chip estado-progreso tabular-nums"
                      >Progr: {{ tec.enProgreso }}</span
                    >
                    <span class="chip estado-espera tabular-nums">Espera: {{ tec.enEspera }}</span>
                    <span v-if="tec.reabiertos > 0" class="chip estado-reabierto tabular-nums">
                      Reab: {{ tec.reabiertos }}
                    </span>
                    <span v-if="tec.apoyosActivos > 0" class="chip estado-asignado tabular-nums">
                      Apoyo: {{ tec.apoyosActivos }}
                    </span>
                  </div>

                  <div v-if="tec.ticketActual" class="text-caption muted texto-wrap">
                    En progreso: <strong class="text-ink">{{ tec.ticketActual.folio }}</strong> ·
                    {{ tec.ticketActual.catalogo_incidencia }}
                  </div>
                </div>

                <div class="q-mt-md">
                  <div
                    v-if="
                      ticketSeleccionado?.id_tecnico &&
                      Number(ticketSeleccionado.id_tecnico) !== Number(tec.id)
                    "
                    class="tech-card__actions"
                  >
                    <q-btn
                      unelevated
                      no-caps
                      class="tech-card__btn-primary"
                      :color="tec.cargaActiva === 0 ? 'positive' : 'primary'"
                      icon="person_add"
                      :label="etiquetaBotonTecnico(tec.id)"
                      :disable="
                        asignandoTecnicoId !== null || agregandoApoyoTecnicoId !== null
                      "
                      :loading="asignandoTecnicoId === tec.id"
                      @click="asignarATecnico(tec.id, tec.nombre_completo)"
                    />
                    <q-btn
                      outline
                      unelevated
                      no-caps
                      color="secondary"
                      class="tech-card__btn-support"
                      :icon="esApoyoEnTicketSeleccionado(tec.id) ? 'check' : 'group_add'"
                      :label="esApoyoEnTicketSeleccionado(tec.id) ? 'Apoyo actual' : 'Apoyo'"
                      :disable="
                        esApoyoEnTicketSeleccionado(tec.id) ||
                        asignandoTecnicoId !== null ||
                        agregandoApoyoTecnicoId !== null
                      "
                      :loading="agregandoApoyoTecnicoId === tec.id"
                      @click="agregarApoyoATecnico(tec.id, tec.nombre_completo)"
                    >
                      <q-tooltip>
                        {{
                          esApoyoEnTicketSeleccionado(tec.id)
                            ? 'Ya participa como apoyo activo en este ticket'
                            : 'Incorporar como Técnico de Apoyo en este ticket'
                        }}
                      </q-tooltip>
                    </q-btn>
                  </div>

                  <q-btn
                    v-else
                    unelevated
                    no-caps
                    class="full-width"
                    :color="tec.cargaActiva === 0 ? 'positive' : 'primary'"
                    icon="person_add"
                    :label="etiquetaBotonTecnico(tec.id)"
                    :disable="
                      !ticketSeleccionado ||
                      asignandoTecnicoId !== null ||
                      agregandoApoyoTecnicoId !== null ||
                      (ticketSeleccionado.estado === 'Asignado' &&
                        ticketSeleccionado.id_tecnico === tec.id)
                    "
                    :loading="asignandoTecnicoId === tec.id"
                    @click="asignarATecnico(tec.id, tec.nombre_completo)"
                  />
                </div>
              </div>
            </div>
          </div>
        </q-card>
      </div>
    </div>

    <TicketDetalleDialog
      v-model="dialogoAbierto"
      :ticket="ticketDetalle"
      @actualizado="cargarDatos"
    />
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import PrioridadBadge from '@/components/common/PrioridadBadge.vue';
import TicketDetalleDialog from '@/components/tickets/TicketDetalleDialog.vue';
import { ESTADO_CLASS } from '@/composables/useTickets';
import type { EstadoTicket, TecnicoDisponible, Ticket } from '@/models/types';
import { esPeticionCancelada, useTicketStore } from '@/stores/ticketStore';

const OPCIONES_FILAS_COLA: number[] = [3, 5, 10, 15, 25];
const ESTADOS_PENDIENTES: EstadoTicket[] = ['Abierto', 'Reabierto'];
const ESTADOS_REASIGNABLES: EstadoTicket[] = ['Asignado', 'En Espera'];

const ORDEN_PRIORIDAD: Record<string, number> = {
  crítica: 1,
  critica: 1,
  alta: 2,
  media: 3,
  baja: 4,
};

const $q = useQuasar();
const ticketStore = useTicketStore();

const cargando = ref(false);
const cargandoCola = ref(false);
const errorCarga = ref<string | null>(null);
const tecnicos = ref<TecnicoDisponible[]>([]);
const ticketsColaActual = ref<Ticket[]>([]);
const totalColaActual = ref(0);
const totalPaginas = ref(1);
const totalSinAsignar = ref(0);
const totalReasignables = ref(0);

const modoCola = ref<'pendientes' | 'reasignables'>('pendientes');
const busquedaTicket = ref('');
const ticketSeleccionadoId = ref<number | null>(null);
const ticketSeleccionado = ref<Ticket | null>(null);
const notaAsignacion = ref('');
const asignandoTecnicoId = ref<number | null>(null);
const agregandoApoyoTecnicoId = ref<number | null>(null);
const paginaActual = ref(1);
const filasPorPagina = ref(5);

const dialogoAbierto = ref(false);
const ticketDetalle = ref<Ticket | null>(null);

let montado = false;
let timerBusqueda: ReturnType<typeof setTimeout> | null = null;
let abortColaController: AbortController | null = null;
let secuenciaCola = 0;
let abortGlobalController: AbortController | null = null;
let secuenciaGlobal = 0;

function ordenarTicketsPorUrgencia(lista: Ticket[]) {
  const ahora = Date.now();
  return lista
    .map((ticket) => {
      const creacionMs = new Date(ticket.fecha_creacion).getTime();
      const minutosTranscurridos = Number.isFinite(creacionMs)
        ? Math.max(0, Math.floor((ahora - creacionMs) / 60000))
        : 0;
      const vencido = minutosTranscurridos > ticket.tiempo_max_asignacion_minutos;
      const pesoPrio = ORDEN_PRIORIDAD[ticket.prioridad.trim().toLowerCase()] ?? 5;
      return { ticket, minutosTranscurridos, vencido, pesoPrio };
    })
    .sort((a, b) => a.pesoPrio - b.pesoPrio || b.minutosTranscurridos - a.minutosTranscurridos);
}

const ticketsColaPaginados = computed(() => ordenarTicketsPorUrgencia(ticketsColaActual.value));

const textoMostrandoCola = computed(() => {
  const total = totalColaActual.value;
  if (total === 0) return '0 de 0';
  const inicio = (paginaActual.value - 1) * filasPorPagina.value + 1;
  const fin = Math.min(paginaActual.value * filasPorPagina.value, total);
  return `${inicio}–${fin} de ${total}`;
});

function estadosParaModo(modo: 'pendientes' | 'reasignables'): EstadoTicket[] {
  return modo === 'pendientes' ? ESTADOS_PENDIENTES : ESTADOS_REASIGNABLES;
}

function seleccionarTicket(ticket: Ticket | null): void {
  ticketSeleccionado.value = ticket;
  ticketSeleccionadoId.value = ticket?.id ?? null;
}

function sincronizarSeleccionConPagina(forzarPrimero = false): void {
  const listaOrdenada = ticketsColaPaginados.value;
  if (!forzarPrimero && ticketSeleccionadoId.value !== null) {
    const actualizado = listaOrdenada.find((it) => it.ticket.id === ticketSeleccionadoId.value);
    if (actualizado) {
      seleccionarTicket(actualizado.ticket);
      return;
    }
  }
  seleccionarTicket(listaOrdenada[0]?.ticket ?? null);
}

async function cargarColaPaginada(opciones: { forzarPrimero?: boolean } = {}): Promise<void> {
  if (abortColaController) {
    abortColaController.abort();
  }
  const controller = new AbortController();
  abortColaController = controller;
  const seq = ++secuenciaCola;

  cargandoCola.value = true;
  errorCarga.value = null;

  try {
    const q = (busquedaTicket.value ?? '').trim();
    const resp = await ticketStore.consultarTicketsPaginados(
      {
        solo_activos: true,
        estados: estadosParaModo(modoCola.value),
        page: paginaActual.value,
        limit: filasPorPagina.value,
        ...(q ? { q } : {}),
      },
      controller.signal,
    );

    if (seq !== secuenciaCola) return;

    ticketsColaActual.value = resp.data;
    totalColaActual.value = resp.pagination.total;
    totalPaginas.value = Math.max(1, resp.pagination.total_pages);

    if (!q) {
      if (modoCola.value === 'pendientes') {
        totalSinAsignar.value = resp.pagination.total;
      } else {
        totalReasignables.value = resp.pagination.total;
      }
    }

    if (resp.data.length === 0 && paginaActual.value > 1 && paginaActual.value > totalPaginas.value) {
      paginaActual.value = totalPaginas.value;
      return;
    }

    sincronizarSeleccionConPagina(opciones.forzarPrimero);
  } catch (err: unknown) {
    if (esPeticionCancelada(err) || seq !== secuenciaCola) return;
    errorCarga.value =
      err instanceof Error ? err.message : 'No fue posible cargar la cola de tickets.';
  } finally {
    if (seq === secuenciaCola) {
      cargandoCola.value = false;
      if (abortColaController === controller) {
        abortColaController = null;
      }
    }
  }
}

function cambiarModoCola(nuevoModo: 'pendientes' | 'reasignables'): void {
  if (modoCola.value === nuevoModo) return;
  modoCola.value = nuevoModo;
  seleccionarTicket(null);
  if (paginaActual.value !== 1) {
    paginaActual.value = 1;
  } else {
    void cargarColaPaginada({ forzarPrimero: true });
  }
}

watch(filasPorPagina, () => {
  if (!montado) return;
  if (paginaActual.value !== 1) {
    paginaActual.value = 1;
  } else {
    void cargarColaPaginada();
  }
});

watch(paginaActual, () => {
  if (!montado) return;
  void cargarColaPaginada();
});

watch(busquedaTicket, () => {
  if (!montado) return;
  if (timerBusqueda) clearTimeout(timerBusqueda);
  timerBusqueda = setTimeout(() => {
    timerBusqueda = null;
    if (paginaActual.value !== 1) {
      paginaActual.value = 1;
    } else {
      void cargarColaPaginada({ forzarPrimero: true });
    }
  }, 300);
});

const tarjetasTecnicos = computed(() =>
  tecnicos.value
    .map((tec) => {
      const carga = tec.carga_activa;
      const asignados = Number(carga?.asignados ?? 0);
      const enProgreso = Number(carga?.en_progreso ?? 0);
      const enEspera = Number(carga?.en_espera ?? 0);
      const reabiertos = Number(carga?.reabiertos ?? 0);
      const apoyosActivos = Number(carga?.apoyos_activos ?? 0);
      const cargaActiva =
        carga?.total !== undefined
          ? Number(carga.total)
          : asignados + enProgreso + enEspera + reabiertos + apoyosActivos;
      const ticketActual = carga?.ticket_actual ?? null;

      return {
        ...tec,
        asignados,
        enProgreso,
        enEspera,
        reabiertos,
        apoyosActivos,
        cargaActiva,
        ticketActual,
      };
    })
    .sort(
      (a, b) => a.cargaActiva - b.cargaActiva || a.nombre_completo.localeCompare(b.nombre_completo),
    ),
);

function esApoyoEnTicketSeleccionado(idTec: number): boolean {
  if (!ticketSeleccionado.value) return false;
  return (ticketSeleccionado.value.apoyos_activos ?? []).some(
    (a) => Number(a.id_tecnico) === Number(idTec),
  );
}

function etiquetaBotonTecnico(idTec: number): string {
  if (!ticketSeleccionado.value) return 'Selecciona un ticket';
  if (
    ticketSeleccionado.value.estado === 'Asignado' &&
    ticketSeleccionado.value.id_tecnico === idTec
  ) {
    return 'Asignado actualmente';
  }
  return ticketSeleccionado.value.id_tecnico ? 'Reasignar aquí' : 'Asignar aquí';
}

async function cargarDatos(): Promise<void> {
  if (abortGlobalController) {
    abortGlobalController.abort();
  }
  const controller = new AbortController();
  abortGlobalController = controller;
  const seq = ++secuenciaGlobal;

  cargando.value = true;
  errorCarga.value = null;

  try {
    const q = (busquedaTicket.value ?? '').trim();
    const necesitaConteoPendientes = Boolean(q) || modoCola.value !== 'pendientes';
    const necesitaConteoReasignables = Boolean(q) || modoCola.value !== 'reasignables';

    // 🛡️ [C2 - ESCALABILIDAD] Carga paginada server-side (< 35 KB), conteos exactos vía `pagination.total`
    // y carga activa real de técnicos desde GET /api/tickets/tecnicos?incluir_carga=true (~3 KB).
    const [, listaTecnicos, conteoPendientes, conteoReasignables] = await Promise.all([
      cargarColaPaginada(),
      ticketStore.cargarTecnicosConCarga(undefined, controller.signal),
      necesitaConteoPendientes
        ? ticketStore.consultarTicketsPaginados(
            { solo_activos: true, estados: ESTADOS_PENDIENTES, page: 1, limit: 1 },
            controller.signal,
          )
        : Promise.resolve(null),
      necesitaConteoReasignables
        ? ticketStore.consultarTicketsPaginados(
            { solo_activos: true, estados: ESTADOS_REASIGNABLES, page: 1, limit: 1 },
            controller.signal,
          )
        : Promise.resolve(null),
    ]);

    if (seq !== secuenciaGlobal) return;

    tecnicos.value = listaTecnicos;
    if (conteoPendientes) {
      totalSinAsignar.value = conteoPendientes.pagination.total;
    }
    if (conteoReasignables) {
      totalReasignables.value = conteoReasignables.pagination.total;
    }
  } catch (err: unknown) {
    if (esPeticionCancelada(err) || seq !== secuenciaGlobal) return;
    errorCarga.value =
      err instanceof Error ? err.message : 'No fue posible cargar la información de balanceo.';
  } finally {
    if (seq === secuenciaGlobal) {
      cargando.value = false;
      if (abortGlobalController === controller) {
        abortGlobalController = null;
      }
    }
  }
}

async function asignarATecnico(idTecnico: number, nombreTecnico: string): Promise<void> {
  if (!ticketSeleccionado.value) return;
  asignandoTecnicoId.value = idTecnico;
  errorCarga.value = null;

  try {
    const res = await ticketStore.cambiarEstadoTicket(
      ticketSeleccionado.value.id,
      {
        estado_nuevo: 'Asignado',
        id_tecnico: idTecnico,
        ...(notaAsignacion.value.trim() ? { comentario: notaAsignacion.value.trim() } : {}),
      },
      { omitirRecarga: true },
    );
    notaAsignacion.value = '';
    $q.notify({
      type: 'positive',
      message: `Ticket ${res.folio} asignado a ${nombreTecnico}.`,
      position: 'top-right',
    });
    if (modoCola.value === 'pendientes') {
      seleccionarTicket(null);
    }
    await cargarDatos();
  } catch (err: unknown) {
    errorCarga.value =
      err instanceof Error ? err.message : 'No fue posible completar la asignación.';
  } finally {
    asignandoTecnicoId.value = null;
  }
}

async function agregarApoyoATecnico(idTecnico: number, nombreTecnico: string): Promise<void> {
  if (!ticketSeleccionado.value) return;
  agregandoApoyoTecnicoId.value = idTecnico;
  errorCarga.value = null;

  try {
    const res = await ticketStore.agregarApoyoTicket(
      ticketSeleccionado.value.id,
      {
        id_tecnico: idTecnico,
        ...(notaAsignacion.value.trim() ? { nota: notaAsignacion.value.trim() } : {}),
      },
      { omitirRecarga: true },
    );
    notaAsignacion.value = '';
    $q.notify({
      type: 'positive',
      message: `${nombreTecnico} incorporado como Apoyo en ${res.folio}.`,
      position: 'top-right',
    });
    await cargarDatos();
  } catch (err: unknown) {
    errorCarga.value =
      err instanceof Error ? err.message : 'No fue posible incorporar el técnico de apoyo.';
  } finally {
    agregandoApoyoTecnicoId.value = null;
  }
}

function abrirDetalle(ticket: Ticket): void {
  ticketDetalle.value = ticket;
  dialogoAbierto.value = true;
}

onMounted(() => {
  montado = true;
  void cargarDatos();
});

onBeforeUnmount(() => {
  if (timerBusqueda) {
    clearTimeout(timerBusqueda);
    timerBusqueda = null;
  }
  if (abortColaController) {
    abortColaController.abort();
    abortColaController = null;
  }
  if (abortGlobalController) {
    abortGlobalController.abort();
    abortGlobalController = null;
  }
});
</script>

<style scoped lang="scss">
.balanceo-page {
  max-width: 1400px;
  margin: 0 auto;
}

.cola-header {
  border-bottom: 1px solid var(--border-subtle);
}

.modo-toggle-group {
  display: inline-flex;
  background: var(--surface-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 2px;
  gap: 2px;
}

.modo-toggle-btn {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--text-muted);
  background: transparent;
  border: none;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color var(--transition-ui),
    color var(--transition-ui);

  &--active {
    background: var(--brand-primary);
    color: var(--brand-on-primary);
  }
}

@media (max-width: 599px) {
  .modo-toggle-group {
    width: 100%;
    flex: 1 1 100%;
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .modo-toggle-btn {
    min-width: 0;
    text-align: center;
    padding: 5px 6px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.ticket-item {
  background: var(--surface-bg);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  transition:
    border-color var(--transition-ui),
    background-color var(--transition-ui);

  &:hover {
    border-color: var(--border-strong);
  }

  &--selected {
    background: var(--brand-primary-soft);
    border-color: var(--brand-ink);
  }
}

.ticket-meta-footer {
  border-top: 1px solid var(--border-subtle);
}

.tech-card {
  background: var(--surface-bg);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);

  &--ideal {
    border-color: var(--brand-primary-border);
  }

  &--actual {
    border-style: dashed;
    opacity: 0.88;
  }

  &--apoyo {
    border-color: var(--info);
    background: var(--info-soft);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: stretch;
    gap: 6px;
  }

  &__btn-primary {
    flex: 1 1 130px;
    min-width: 0;
  }

  &__btn-support {
    flex: 0 1 auto;
  }
}

@media (max-width: 599px) {
  .tech-card__btn-primary,
  .tech-card__btn-support {
    flex: 1 1 100%;
    width: 100%;
  }
}

.chip-apoyo-mini {
  padding: 1px 6px;
  font-size: 0.68rem;
}

.empty-box {
  background: var(--surface-bg);
  border: 1px dashed var(--border-subtle);
  border-radius: var(--radius-sm);
}

.min-w-0 {
  min-width: 0;
}

.shrink-0 {
  flex-shrink: 0;
}

.texto-wrap {
  white-space: normal;
  word-break: break-word;
  line-height: 1.4;
}

.btn-accion-icono {
  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
  padding: 0;
  border-radius: var(--radius-sm);
}

.cola-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-top: 1px solid var(--border-subtle);
  padding: 10px 14px;
}

.select-filas-pagina {
  width: 64px;

  :deep(.q-field__control) {
    min-height: 28px;
    height: 28px;
  }

  :deep(.q-field__native),
  :deep(.q-field__marginal) {
    min-height: 28px;
    height: 28px;
    font-size: 0.76rem;
  }
}

@media (max-width: 639px) {
  .cola-footer {
    justify-content: center;
  }
}
</style>
