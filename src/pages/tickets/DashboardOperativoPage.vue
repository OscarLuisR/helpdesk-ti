<!-- 🛡️ [FASE 3.6 - DASHBOARD OPERATIVO] Relojes reales desde ticket_bitacora, filtros de período, comparativa de pares y UI responsiva -->
<template>
  <q-page class="q-pa-md q-pa-sm-lg dashboard-page">
    <!-- Cabecera de página alineada con Recepción Global y Verificación -->
    <div class="row items-end justify-between q-gutter-y-sm q-mb-lg">
      <div class="col-12 col-lg min-w-0">
        <span class="page-eyebrow">
          <q-icon name="space_dashboard" size="14px" />
          Operación · Monitoreo
        </span>
        <div class="dashboard-title-row">
          <h1 class="page-title">{{ tituloDashboard }}</h1>
          <span
            class="calidad-badge"
            :class="tasaReaperturaPct < metaMaxReaperturaPct ? 'calidad-badge--ok' : 'calidad-badge--bad'"
          >
            {{ textoCalidadBadge }}
          </span>
        </div>
        <p class="page-subtitle">{{ hintRolActual }}</p>
      </div>

      <div class="col-12 col-lg-auto row items-center q-gutter-sm shrink-0">
        <q-btn
          outline
          unelevated
          no-caps
          color="secondary"
          icon="refresh"
          label="Actualizar"
          :class="{ 'col-grow': $q.screen.xs }"
          :loading="cargando"
          @click="recargarDatos"
        />
        <q-btn
          outline
          unelevated
          no-caps
          color="primary"
          icon="inbox"
          :label="etiquetaBotonBandeja"
          :class="{ 'col-grow': $q.screen.xs }"
          :to="destinoBandejaRol"
        />
        <q-btn
          v-if="puedeCrearTicket"
          unelevated
          no-caps
          color="primary"
          icon="add"
          label="Nuevo Ticket"
          :class="{ 'col-grow': $q.screen.xs }"
          to="/tickets/nuevo"
        />
      </div>
    </div>

    <div v-if="errorCarga" class="form-error q-pa-md rounded-borders q-mb-md">
      {{ errorCarga }}
    </div>

    <!-- 🛡️ [FASE 3.6 - DASHBOARD HÍBRIDO A] Selector mensual SQL (1 mes) + 4 tarjetas ejecutivas con íconos -->
    <q-card flat bordered class="modern-card corte-mensual-shell q-mb-md">
      <div class="corte-selector-zone">
        <span class="corte-selector-label">Período del corte</span>
        <SelectorMesCalendario
          :anio-seleccionado="anioSeleccionado"
          :mes-seleccionado="mesSeleccionado"
          :anio-actual-sistema="anioActualSistema"
          :mes-actual-sistema="mesActualSistema"
          :es-mes-actual="esMesActual"
          @seleccionar-mes="seleccionarMesAnio"
          @desplazar-mes="desplazarMes"
          @ir-mes-actual="irAlMesActual"
        />
      </div>

      <div class="corte-divider" aria-hidden="true" />

      <div class="corte-cards-grid">
        <KpiSlaCard
          titulo="Alcance del Corte"
          :valor="`${alcanceCorto} · ${resumenMetricas.total_evaluables}`"
          :subtitulo="`Evaluables · ${rangoMesCorto}`"
          estado="neutral"
          valor-compacto
          :serie="serieVolumenDiaria"
        />

        <KpiSlaCard
          titulo="SLA Asignación"
          :valor="`${resumenMetricas.pct_sla_asignacion}%`"
          :subtitulo="`Prom. ${formatearMinutos(resumenMetricas.promedio_asignacion_minutos)}`"
          pildora="Meta ≥ 90%"
          :estado="estadoSlaAsignacion"
          :serie="serieSlaAsignacion"
        />

        <KpiSlaCard
          titulo="SLA Resolución"
          :valor="`${resumenMetricas.pct_sla_resolucion}%`"
          :subtitulo="subtituloSlaResolucion"
          pildora="Meta ≥ 90%"
          :estado="estadoSlaResolucion"
          :serie="serieSlaResolucion"
        />

        <KpiSlaCard
          titulo="Pausa Promedio"
          :valor="formatearMinutos(resumenMetricas.promedio_pausa_minutos)"
          :subtitulo="`Suplencias: ${resumenMetricas.gobernanza.total_suplencias}`"
          :estado="estadoPausaPromedio"
          :serie="seriePausaDiaria"
          sparkline-tipo="step"
          sparkline-ancho-completo
        />
      </div>
    </q-card>

    <!-- Franja de 8 KPIs con color específico e inconfundible por cada estado -->
    <div class="kpi-strip q-mb-md">
      <div
        v-for="(kpi, idx) in tarjetasKpi"
        :key="kpi.id"
        class="kpi-box"
        :class="[kpi.claseColor, { 'kpi-box--active': kpiSeleccionadoIdx === idx }]"
        @click="alClickKpi(idx, kpi.estadoFiltro)"
      >
        <div class="row items-center justify-between no-wrap">
          <span class="kpi-box__label ellipsis">{{ kpi.titulo }}</span>
          <span class="kpi-box__dot" :style="{ backgroundColor: kpi.color }" />
        </div>
        <div class="row items-baseline justify-between q-mt-xs">
          <span class="kpi-box__val" :style="{ color: kpi.color }">{{ kpi.valor }}</span>
          <span class="kpi-box__pill" :class="kpi.clasePill">{{ kpi.subtitulo }}</span>
        </div>
      </div>
    </div>

    <!-- ====================================================================== -->
    <!-- ROL 1: TÉCNICO (Vista exclusiva de trabajo técnico personal)           -->
    <!-- ====================================================================== -->
    <template v-if="rol === 'TECNICO'">
      <div class="grid-two-cols">
        <!-- Panel Izquierdo: Mis Tickets por Prioridad SLA con colores por estado -->
        <div class="panel-card">
          <div class="panel-card__header row items-center justify-between">
            <span class="panel-card__title">
              MIS TICKETS POR PRIORIDAD SLA (ORDEN SUGERIDO DE ATENCIÓN)
            </span>
            <span class="panel-card__hint">{{ alcanceTexto }}</span>
          </div>

          <div v-if="$q.screen.lt.md" class="q-pa-sm q-gutter-y-sm">
            <div
              v-for="p in filasPrioridadTecnico"
              :key="p.prioridad"
              class="mobile-matriz-card cursor-pointer"
              @click="irABandejaConPrioridadYEstado(p.prioridad)"
            >
              <div class="row items-center justify-between q-mb-xs">
                <PrioridadBadge :prioridad="p.prioridad" />
                <strong class="text-ink tabular-nums">Total: {{ p.total }}</strong>
              </div>
              <div class="row q-gutter-xs text-caption tabular-nums">
                <span
                  class="cell-pill cell-pill--clickable"
                  :class="p.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'"
                  @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Asignado')"
                >Asig: {{ p.asignados }}</span>
                <span
                  class="cell-pill cell-pill--clickable"
                  :class="p.en_progreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'"
                  @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'En Progreso')"
                >Prog: {{ p.en_progreso }}</span>
                <span
                  class="cell-pill cell-pill--clickable"
                  :class="p.en_espera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'"
                  @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'En Espera')"
                >Esp: {{ p.en_espera }}</span>
                <span
                  class="cell-pill cell-pill--clickable"
                  :class="p.por_verificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'"
                  @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Resuelto - Por Verificar')"
                >Verif: {{ p.por_verificar }}</span>
                <span
                  class="cell-pill cell-pill--clickable"
                  :class="p.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'"
                  @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Reabierto')"
                >Reab: {{ p.reabiertos }}</span>
                <span
                  class="cell-pill cell-pill--clickable"
                  :class="p.cerrados > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'"
                  @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Cerrado')"
                >Cerr: {{ p.cerrados }}</span>
              </div>
            </div>
          </div>

          <div v-else class="table-fixed-wrap">
            <table class="matriz-table matriz-table--tecnico">
              <thead>
                <tr>
                  <th style="width: 19%">Prioridad</th>
                  <th style="width: 10%" class="text-center" title="Asignados">Asig.</th>
                  <th style="width: 10%" class="text-center" title="En Progreso">Prog.</th>
                  <th style="width: 10%" class="text-center" title="En Espera">Esp.</th>
                  <th style="width: 10%" class="text-center" title="Por Verificar">Verif.</th>
                  <th style="width: 10%" class="text-center" title="Reabiertos">Reab.</th>
                  <th style="width: 10%" class="text-center" title="Cerrados">Cerr.</th>
                  <th style="width: 11%" class="text-center" title="No Resueltos">No Res.</th>
                  <th style="width: 10%" class="text-center">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="p in filasPrioridadTecnico"
                  :key="p.prioridad"
                  class="matriz-row"
                  @click="irABandejaConPrioridadYEstado(p.prioridad)"
                >
                  <td>
                    <PrioridadBadge :prioridad="p.prioridad" compacto />
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'"
                      :title="`Ver Asignados con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Asignado')"
                    >
                      {{ p.asignados }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.en_progreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'"
                      :title="`Ver En Progreso con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'En Progreso')"
                    >
                      {{ p.en_progreso }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.en_espera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'"
                      :title="`Ver En Espera con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'En Espera')"
                    >
                      {{ p.en_espera }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.por_verificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'"
                      :title="`Ver Por Verificar con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Resuelto - Por Verificar')"
                    >
                      {{ p.por_verificar }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'"
                      :title="`Ver Reabiertos con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Reabierto')"
                    >
                      {{ p.reabiertos }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.cerrados > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'"
                      :title="`Ver Cerrados con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Cerrado')"
                    >
                      {{ p.cerrados }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.no_resueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'"
                      :title="`Ver No Resueltos con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'No Resuelto')"
                    >
                      {{ p.no_resueltos }}
                    </span>
                  </td>
                  <td class="text-center font-bold text-ink tabular-nums">{{ p.total }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Panel Derecho: Mi Próxima Acción Técnica -->
        <div class="panel-card q-pa-md">
          <div class="panel-subhead">
            <span class="section-heading section-heading--teal">
              MI PRÓXIMA ACCIÓN TÉCNICA (COLA ACTIVA)
            </span>
            <span class="count-pill count-pill--teal">
              {{ totalMisTicketsActivos }} en mi bandeja
            </span>
          </div>

          <div v-if="!misTicketsActivosTecnico.length" class="empty-row">
            No tienes tickets pendientes en tu cola activa en este momento.
          </div>

          <div v-else class="action-list">
            <div
              v-for="t in misTicketsActivosTecnico.slice(0, 6)"
              :key="t.id"
              class="action-row"
            >
              <div class="action-row__info">
                <div class="row items-center q-gutter-xs action-row__chips">
                  <strong class="text-ink">{{ t.folio }}</strong>
                  <span class="chip" :class="ESTADO_CLASS[t.estado]">
                    <span class="chip__dot" />
                    {{ t.estado }}
                  </span>
                  <span
                    v-if="!esPrincipalEnTicketTecnico(t)"
                    class="chip info"
                  >
                    Apoyo
                  </span>
                  <PrioridadBadge :prioridad="t.prioridad" compacto />
                </div>
                <div class="action-row__title q-mt-xs ellipsis">
                  {{ t.catalogo_incidencia }}
                </div>
                <div class="action-row__sub ellipsis">
                  {{ t.departamento_solicitante }} · {{ t.solicitante }} (Tel:
                  <strong class="text-ink">{{ t.solicitante_telefono }}</strong>)
                </div>
              </div>
              <button
                type="button"
                class="cta-btn"
                :class="
                  !esPrincipalEnTicketTecnico(t)
                    ? 'cta-btn--teal'
                    : t.estado === 'En Progreso'
                      ? 'cta-btn--green'
                      : t.estado === 'En Espera'
                        ? 'cta-btn--amber'
                        : 'cta-btn--teal'
                "
                @click="abrirDetalleTicket(t)"
              >
                {{
                  !esPrincipalEnTicketTecnico(t)
                    ? 'Ver detalle'
                    : t.estado === 'En Progreso'
                      ? 'Resolver / Pausar'
                      : t.estado === 'En Espera'
                        ? 'Reanudar'
                        : 'Iniciar Atención'
                }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ====================================================================== -->
    <!-- ROL 2: GERENTE DE ÁREA (Sub-Gerencia TI: su equipo y su bandeja)       -->
    <!-- ====================================================================== -->
    <template v-else-if="rol === 'GERENTE_AREA'">
      <div class="view-tabs-bar row items-center justify-between q-mb-md">
        <div class="row items-center q-gutter-x-xs flex-wrap">
          <button
            type="button"
            class="view-tab-btn"
            :class="{ 'view-tab-btn--active': tabGerenteArea === 'equipo' }"
            @click="tabGerenteArea = 'equipo'"
          >
            1. Carga y Estados por Técnico de mi Área
          </button>
          <button
            type="button"
            class="view-tab-btn"
            :class="{ 'view-tab-btn--active': tabGerenteArea === 'pendientes' }"
            @click="tabGerenteArea = 'pendientes'"
          >
            2. Pendientes de Asignar y Pausados en mi Área
          </button>
          <button
            type="button"
            class="view-tab-btn"
            :class="{ 'view-tab-btn--active': tabGerenteArea === 'pares' }"
            @click="tabGerenteArea = 'pares'"
          >
            3. Comparativa entre Pares
          </button>
        </div>
        <span class="role-hint gt-sm">{{ alcanceTexto }}</span>
      </div>

      <!-- Pestaña 1 Gerente de Área: Tabla de técnicos de su sub-gerencia por estado -->
      <div v-if="tabGerenteArea === 'equipo'" class="panel-card">
        <div class="panel-card__header row items-center justify-between q-gutter-xs">
          <span class="panel-card__title">
            DISTRIBUCIÓN DE TICKETS POR TÉCNICO DE MI SUB-GERENCIA
          </span>
          <span class="panel-card__hint">Clic en un técnico o indicador filtra la bandeja de área</span>
        </div>

        <div v-if="$q.screen.lt.md" class="q-pa-sm q-gutter-y-sm">
          <div
            v-for="t in resumenPlantilla"
            :key="t.id"
            class="mobile-matriz-card cursor-pointer"
            @click="irABandejaConTecnicoYEstado(t.id)"
          >
            <div class="row items-start justify-between q-gutter-xs q-mb-xs">
              <div class="font-semibold text-ink">{{ t.nombre_completo }}</div>
              <span
                class="tech-badge shrink-0"
                :class="
                  t.estadoOperativo === 'EN_PROGRESO'
                    ? 'tech-badge--green'
                    : t.estadoOperativo === 'EN_COLA'
                      ? 'tech-badge--amber'
                      : 'tech-badge--blue'
                "
              >
                <span class="chip__dot" />
                {{
                  t.estadoOperativo === 'EN_PROGRESO'
                    ? 'Atendiendo'
                    : t.estadoOperativo === 'EN_COLA'
                      ? 'En cola'
                      : 'Disponible'
                }}
              </span>
            </div>
            <div class="text-caption muted q-mb-xs">
              {{
                t.ticketActual
                  ? `Atendiendo ${t.ticketActual.folio} (${t.ticketActual.departamento_solicitante})`
                  : t.ticketApoyoActual
                    ? `Apoyando en ${t.ticketApoyoActual.folio} (${t.ticketApoyoActual.departamento_solicitante})`
                    : 'Sin ticket En Progreso en este instante'
              }}
            </div>
            <div
              v-if="t.minutosEfectivosTotales > 0 || t.participacionesApoyo > 0"
              class="text-caption muted tabular-nums q-mb-xs"
            >
              H-H: <strong class="text-ink">{{ formatearMinutos(t.minutosEfectivosTotales) }}</strong>
              (Princ: {{ formatearMinutos(t.minutosEfectivosPrincipal) }} · Apoyo:
              {{ formatearMinutos(t.minutosEfectivosApoyo) }})
            </div>
            <div class="row q-gutter-xs text-caption tabular-nums">
              <span
                class="cell-pill cell-pill--clickable"
                :class="t.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'"
                @click.stop="irABandejaConTecnicoYEstado(t.id, 'Asignado')"
              >Asig: {{ t.asignados }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="t.enProgreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'"
                @click.stop="irABandejaConTecnicoYEstado(t.id, 'En Progreso')"
              >Prog: {{ t.enProgreso }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="t.enEspera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'"
                @click.stop="irABandejaConTecnicoYEstado(t.id, 'En Espera')"
              >Esp: {{ t.enEspera }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="t.porVerificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'"
                @click.stop="irABandejaConTecnicoYEstado(t.id, 'Resuelto - Por Verificar')"
              >Verif: {{ t.porVerificar }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="t.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'"
                @click.stop="irABandejaConTecnicoYEstado(t.id, 'Reabierto')"
              >Reab: {{ t.reabiertos }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="t.cerradosSolo > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'"
                @click.stop="irABandejaConTecnicoYEstado(t.id, 'Cerrado')"
              >Cerr: {{ t.cerradosSolo }}</span>
            </div>
          </div>
        </div>

        <div v-else class="table-fixed-wrap">
          <table class="matriz-table">
            <thead>
              <tr>
                <th style="width: 28%">Técnico Especialista</th>
                <th style="width: 9%" class="text-center" title="Asignados">Asig.</th>
                <th style="width: 9%" class="text-center" title="En Progreso">Prog.</th>
                <th style="width: 9%" class="text-center" title="En Espera">Esp.</th>
                <th style="width: 9%" class="text-center" title="Por Verificar">Verif.</th>
                <th style="width: 9%" class="text-center" title="Reabiertos">Reab.</th>
                <th style="width: 9%" class="text-center" title="Cerrados">Cerr.</th>
                <th style="width: 18%" class="text-right">Estado en Vivo</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="t in resumenPlantilla"
                :key="t.id"
                class="matriz-row"
                @click="irABandejaConTecnicoYEstado(t.id)"
              >
                <td class="celda-wrap">
                  <div class="font-semibold text-ink">{{ t.nombre_completo }}</div>
                  <div class="text-caption muted">
                    {{
                      t.ticketActual
                        ? `Atendiendo ${t.ticketActual.folio} (${t.ticketActual.departamento_solicitante})`
                        : t.ticketApoyoActual
                          ? `Apoyando en ${t.ticketApoyoActual.folio} (${t.ticketApoyoActual.departamento_solicitante})`
                          : 'Sin ticket En Progreso en este instante'
                    }}
                  </div>
                  <div
                    v-if="t.minutosEfectivosTotales > 0 || t.participacionesApoyo > 0"
                    class="text-caption muted tabular-nums"
                  >
                    H-H: <strong class="text-ink">{{ formatearMinutos(t.minutosEfectivosTotales) }}</strong>
                    (Princ: {{ formatearMinutos(t.minutosEfectivosPrincipal) }} · Apoyo:
                    {{ formatearMinutos(t.minutosEfectivosApoyo) }})
                  </div>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="t.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'"
                    :title="`Ver Asignados de ${t.nombre_completo}`"
                    @click.stop="irABandejaConTecnicoYEstado(t.id, 'Asignado')"
                  >
                    {{ t.asignados }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="t.enProgreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'"
                    :title="`Ver En Progreso de ${t.nombre_completo}`"
                    @click.stop="irABandejaConTecnicoYEstado(t.id, 'En Progreso')"
                  >
                    {{ t.enProgreso }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="t.enEspera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'"
                    :title="`Ver En Espera de ${t.nombre_completo}`"
                    @click.stop="irABandejaConTecnicoYEstado(t.id, 'En Espera')"
                  >
                    {{ t.enEspera }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="t.porVerificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'"
                    :title="`Ver Por Verificar de ${t.nombre_completo}`"
                    @click.stop="irABandejaConTecnicoYEstado(t.id, 'Resuelto - Por Verificar')"
                  >
                    {{ t.porVerificar }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="t.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'"
                    :title="`Ver Reabiertos de ${t.nombre_completo}`"
                    @click.stop="irABandejaConTecnicoYEstado(t.id, 'Reabierto')"
                  >
                    {{ t.reabiertos }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="t.cerradosSolo > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'"
                    :title="`Ver Cerrados de ${t.nombre_completo}`"
                    @click.stop="irABandejaConTecnicoYEstado(t.id, 'Cerrado')"
                  >
                    {{ t.cerradosSolo }}
                  </span>
                </td>
                <td class="text-right">
                  <span
                    class="tech-badge"
                    :class="
                      t.estadoOperativo === 'EN_PROGRESO'
                        ? 'tech-badge--green'
                        : t.estadoOperativo === 'EN_COLA'
                          ? 'tech-badge--amber'
                          : 'tech-badge--blue'
                    "
                  >
                    <span class="chip__dot" />
                    {{
                      t.estadoOperativo === 'EN_PROGRESO'
                        ? 'Atendiendo ahora'
                        : t.estadoOperativo === 'EN_COLA'
                          ? 'En cola'
                          : 'Disponible'
                    }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pestaña 2 Gerente de Área: Sin asignar + En Espera de su sub-gerencia -->
      <div v-else-if="tabGerenteArea === 'pendientes'" class="grid-two-cols">
        <div class="panel-card q-pa-md">
          <div class="panel-subhead">
            <span class="section-heading section-heading--red">
              PENDIENTES DE ASIGNAR EN MI SUB-GERENCIA
            </span>
            <span class="count-pill count-pill--red">
              {{ totalPorAsignar }} sin técnico
            </span>
          </div>

          <div v-if="!ticketsPorAsignar.length" class="empty-row">
            Todos los tickets de tu sub-gerencia ya tienen técnico asignado.
          </div>

          <div v-else class="action-list">
            <div
              v-for="item in ticketsPorAsignar.slice(0, 6)"
              :key="item.ticket.id"
              class="action-row"
            >
              <div class="action-row__info">
                <div class="action-row__title">
                  <strong>{{ item.ticket.folio }}</strong> ·
                  <span :class="item.vencido ? 'text-red' : 'text-amber'">
                    {{ item.ticket.prioridad }} (Meta {{ item.ticket.tiempo_max_asignacion_minutos }}m
                    · Lleva {{ item.minutosTranscurridos }}m)
                  </span>
                </div>
                <div class="action-row__sub ellipsis">
                  {{ item.ticket.catalogo_incidencia }} · Solicitante:
                  {{ item.ticket.departamento_solicitante }} ({{ item.ticket.solicitante }})
                </div>
              </div>
              <button
                type="button"
                class="cta-btn cta-btn--teal"
                @click="abrirDetalleTicket(item.ticket)"
              >
                Asignar Técnico
              </button>
            </div>
          </div>
        </div>

        <div class="panel-card q-pa-md">
          <div class="row items-center justify-between q-mb-sm no-wrap">
            <span class="section-heading section-heading--amber">
              TICKETS DE MI ÁREA EN PAUSA (EN ESPERA)
            </span>
            <span class="panel-card__hint">{{ totalEnEspera }} pausados</span>
          </div>

          <div v-if="!ticketsEnEspera.length" class="empty-row">
            No hay tickets detenidos en En Espera en tu sub-gerencia.
          </div>

          <div v-else class="q-gutter-y-xs">
            <div
              v-for="t in ticketsEnEspera.slice(0, 6)"
              :key="t.id"
              class="pause-row cursor-pointer"
              @click="abrirDetalleTicket(t)"
            >
              <div class="pause-row__text ellipsis">
                <strong>{{ t.folio }}</strong> · {{ t.catalogo_incidencia }} ({{
                  t.tecnico ?? 'Sin técnico'
                }})
              </div>
              <span class="pause-row__tag">
                {{ textoPausaReal(t) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Pestaña 3 Gerente de Área: Comparativa de Tiempos entre Técnicos Pares -->
      <div v-else class="panel-card">
        <div class="panel-card__header row items-center justify-between q-gutter-xs">
          <span class="panel-card__title">
            COMPARATIVA DE TIEMPO EFECTIVO ENTRE TÉCNICOS PARES (POR SERVICIO)
          </span>
          <span class="panel-card__hint">
            Calculado desde reloj real en progreso · Servicios con ≥ 2 técnicos pares
          </span>
        </div>

        <div v-if="cargandoPares && !comparativaParesGrupos.length" class="text-center q-pa-lg">
          <q-spinner color="primary" size="28px" />
        </div>

        <div v-else-if="!comparativaParesGrupos.length" class="q-pa-md">
          <div class="empty-row">
            Aún no hay servicios atendidos por 2 o más técnicos pares con tiempo efectivo registrado en este período.
          </div>
        </div>

        <div v-else-if="$q.screen.lt.md" class="q-pa-sm pares-mobile-list">
          <div
            v-for="grupo in comparativaParesGrupos"
            :key="grupo.clave"
            class="pares-mobile-card"
          >
            <div class="pares-mobile-card__head">
              <div class="font-semibold text-ink celda-wrap">{{ grupo.catalogo_incidencia }}</div>
              <div class="row items-center justify-between q-mt-xs text-caption muted tabular-nums">
                <span>{{ grupo.totalCasos }} {{ grupo.totalCasos === 1 ? 'caso' : 'casos' }}</span>
                <span>
                  Prom. Área:
                  <strong class="text-teal">{{ formatearMinutos(grupo.promAreaMin) }}</strong>
                </span>
              </div>
            </div>
            <div
              v-for="tec in grupo.tecnicos"
              :key="tec.clave"
              class="pares-mobile-card__row"
            >
              <div class="row items-center justify-between q-gutter-xs no-wrap">
                <div class="min-w-0">
                  <div class="pares-tech-name font-semibold text-ink ellipsis">
                    <span class="pares-dot" :class="`pares-dot--${tec.claseDesvio}`" />
                    <span class="ellipsis">{{ tec.tecnico }}</span>
                  </div>
                  <div class="text-caption muted tabular-nums q-mt-xs">
                    {{ tec.casos }} {{ tec.casos === 1 ? 'caso' : 'casos' }} · Prom.
                    <strong class="text-ink">{{ formatearMinutos(tec.promTecnicoMin) }}</strong>
                  </div>
                </div>
                <span class="chip shrink-0" :class="tec.claseDesvio">{{ tec.etiquetaDesvio }}</span>
              </div>
              <div
                class="pares-bar-track q-mt-sm"
                :title="`Línea vertical = Prom. Área (${formatearMinutos(grupo.promAreaMin)})`"
              >
                <div
                  class="pares-bar-fill"
                  :class="`pares-bar-fill--${tec.claseDesvio}`"
                  :style="{ width: `${tec.pctBarraAncho}%` }"
                />
                <div
                  class="pares-bar-ref"
                  :style="{ left: `${grupo.pctMarcaPromedio}%` }"
                />
              </div>
            </div>
          </div>
        </div>

        <div v-else class="table-fixed-wrap">
          <table class="matriz-table pares-table">
            <thead>
              <tr>
                <th style="width: 40%">Servicio / Técnico Par</th>
                <th style="width: 10%" class="text-center">Casos</th>
                <th style="width: 14%" class="text-center">Prom. Téc.</th>
                <th style="width: 18%">vs. Prom. Área</th>
                <th style="width: 18%" class="text-right">Desvío</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="(grupo, gIdx) in comparativaParesGrupos" :key="grupo.clave">
                <tr
                  class="pares-group-row"
                  :class="{ 'pares-group-row--sep': gIdx > 0 }"
                >
                  <td colspan="5">
                    <div class="pares-group-head">
                      <span class="font-semibold text-ink celda-wrap">
                        {{ grupo.catalogo_incidencia }}
                      </span>
                      <div class="pares-group-meta tabular-nums shrink-0">
                        <span>
                          Total:
                          <strong class="text-ink">{{ grupo.totalCasos }} casos</strong>
                        </span>
                        <span>
                          Prom. Área:
                          <strong class="text-teal">{{ formatearMinutos(grupo.promAreaMin) }}</strong>
                        </span>
                      </div>
                    </div>
                  </td>
                </tr>
                <tr
                  v-for="(tec, tIdx) in grupo.tecnicos"
                  :key="tec.clave"
                  class="pares-tech-row"
                  :class="{
                    'pares-tech-row--last':
                      gIdx === comparativaParesGrupos.length - 1 &&
                      tIdx === grupo.tecnicos.length - 1,
                  }"
                >
                  <td class="pares-tech-cell celda-wrap">
                    <span class="pares-tech-name font-medium text-ink">
                      <span class="pares-dot" :class="`pares-dot--${tec.claseDesvio}`" />
                      <span>{{ tec.tecnico }}</span>
                    </span>
                  </td>
                  <td class="text-center muted tabular-nums">{{ tec.casos }}</td>
                  <td class="text-center font-semibold text-ink tabular-nums">
                    {{ formatearMinutos(tec.promTecnicoMin) }}
                  </td>
                  <td>
                    <div
                      class="pares-bar-track"
                      :title="`Marca vertical = Prom. Área (${formatearMinutos(grupo.promAreaMin)})`"
                    >
                      <div
                        class="pares-bar-fill"
                        :class="`pares-bar-fill--${tec.claseDesvio}`"
                        :style="{ width: `${tec.pctBarraAncho}%` }"
                      />
                      <div
                        class="pares-bar-ref"
                        :style="{ left: `${grupo.pctMarcaPromedio}%` }"
                      />
                    </div>
                  </td>
                  <td class="text-right">
                    <span class="chip tabular-nums" :class="tec.claseDesvio">
                      {{ tec.etiquetaDesvio }}
                    </span>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- ====================================================================== -->
    <!-- ROL 3 y 4: MESA TÉCNICA / ADMIN y DIRECTOR (Vista Global TI)           -->
    <!-- ====================================================================== -->
    <template v-else>
      <div class="view-tabs-bar row items-center justify-between q-mb-md">
        <div class="row items-center q-gutter-x-xs flex-wrap">
          <button
            type="button"
            class="view-tab-btn"
            :class="{ 'view-tab-btn--active': tabActiva === 'matriz' }"
            @click="tabActiva = 'matriz'"
          >
            1. Matriz por Gerencia TI
          </button>
          <button
            v-if="rol !== 'DIRECTOR'"
            type="button"
            class="view-tab-btn"
            :class="{ 'view-tab-btn--active': tabActiva === 'suplencia' }"
            @click="tabActiva = 'suplencia'"
          >
            2. Suplencia SLA y Cierre Tel.
          </button>
          <button
            type="button"
            class="view-tab-btn"
            :class="{ 'view-tab-btn--active': tabActiva === 'plantilla' }"
            @click="tabActiva = 'plantilla'"
          >
            {{ rol === 'DIRECTOR' ? '2. Plantilla Técnica en Vivo' : '3. Plantilla Técnica en Vivo' }}
          </button>
          <button
            type="button"
            class="view-tab-btn"
            :class="{ 'view-tab-btn--active': tabActiva === 'demanda' }"
            @click="tabActiva = 'demanda'"
          >
            {{
              rol === 'DIRECTOR'
                ? '3. Demanda y Pausas (En Espera)'
                : '4. Demanda y Pausas (En Espera)'
            }}
          </button>
          <button
            type="button"
            class="view-tab-btn"
            :class="{ 'view-tab-btn--active': tabActiva === 'pares' }"
            @click="tabActiva = 'pares'"
          >
            {{ rol === 'DIRECTOR' ? '4. Comparativa entre Pares' : '5. Comparativa entre Pares' }}
          </button>
        </div>
        <span class="role-hint gt-sm">{{ alcanceTexto }}</span>
      </div>

      <!-- VISTA 1: Matriz por Gerencia TI con colores específicos por cada estado -->
      <div v-if="tabActiva === 'matriz'" class="panel-card">
        <div class="panel-card__header row items-center justify-between q-gutter-xs">
          <span class="panel-card__title">
            DESGLOSE OPERATIVO POR SUB-GERENCIA DE TECNOLOGÍA
          </span>
          <span class="panel-card__hint">Clic en un área o indicador filtra la bandeja</span>
        </div>

        <div v-if="$q.screen.lt.md" class="q-pa-sm q-gutter-y-sm">
          <div
            v-for="r in filasMatrizGerencias"
            :key="r.id_departamento"
            class="mobile-matriz-card cursor-pointer"
            @click="irABandejaConAreaYEstado(r.id_departamento)"
          >
            <div class="row items-center justify-between q-gutter-xs q-mb-xs">
              <span class="font-semibold text-ink">{{ r.nombre }}</span>
              <span class="font-semibold text-teal tabular-nums">SLA {{ r.sla }}% · Total {{ r.total }}</span>
            </div>
            <div class="row q-gutter-xs text-caption tabular-nums">
              <span
                class="cell-pill cell-pill--clickable"
                :class="r.abiertos > 0 ? 'cell-pill--abierto' : 'cell-pill--zero'"
                @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Abierto')"
              >Abier: {{ r.abiertos }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="r.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'"
                @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Asignado')"
              >Asig: {{ r.asignados }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="r.en_progreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'"
                @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'En Progreso')"
              >Prog: {{ r.en_progreso }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="r.en_espera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'"
                @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'En Espera')"
              >Esp: {{ r.en_espera }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="r.por_verificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'"
                @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Resuelto - Por Verificar')"
              >Verif: {{ r.por_verificar }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="r.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'"
                @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Reabierto')"
              >Reab: {{ r.reabiertos }}</span>
              <span
                class="cell-pill cell-pill--clickable"
                :class="r.cerrados > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'"
                @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Cerrado')"
              >Cerr: {{ r.cerrados }}</span>
            </div>
          </div>
        </div>

        <div v-else class="table-fixed-wrap">
          <table class="matriz-table matriz-table--global">
            <thead>
              <tr>
                <th style="width: 24%">Gerencia / Área TI</th>
                <th style="width: 7%" class="text-center" title="Abiertos">Abier.</th>
                <th style="width: 7%" class="text-center" title="Asignados">Asign.</th>
                <th style="width: 7%" class="text-center" title="En Progreso">Progr.</th>
                <th style="width: 7%" class="text-center" title="En Espera">Espera</th>
                <th style="width: 7%" class="text-center" title="Resuelto - Por Verificar">Verif.</th>
                <th style="width: 7%" class="text-center" title="Reabiertos">Reab.</th>
                <th style="width: 7%" class="text-center" title="Cerrados">Cerr.</th>
                <th style="width: 7%" class="text-center" title="No Resueltos">No Res.</th>
                <th style="width: 6%" class="text-center" title="Cancelados">Canc.</th>
                <th style="width: 6%" class="text-center">Total</th>
                <th style="width: 8%" class="text-right" title="Cumplimiento SLA real desde bitácora">SLA</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="r in filasMatrizGerencias"
                :key="r.id_departamento"
                class="matriz-row"
                @click="irABandejaConAreaYEstado(r.id_departamento)"
              >
                <td class="celda-wrap font-semibold text-ink">{{ r.nombre }}</td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.abiertos > 0 ? 'cell-pill--abierto' : 'cell-pill--zero'"
                    :title="`Ver Abiertos de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Abierto')"
                  >
                    {{ r.abiertos }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'"
                    :title="`Ver Asignados de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Asignado')"
                  >
                    {{ r.asignados }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.en_progreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'"
                    :title="`Ver En Progreso de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'En Progreso')"
                  >
                    {{ r.en_progreso }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.en_espera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'"
                    :title="`Ver En Espera de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'En Espera')"
                  >
                    {{ r.en_espera }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.por_verificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'"
                    :title="`Ver Por Verificar de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Resuelto - Por Verificar')"
                  >
                    {{ r.por_verificar }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'"
                    :title="`Ver Reabiertos de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Reabierto')"
                  >
                    {{ r.reabiertos }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.cerrados > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'"
                    :title="`Ver Cerrados de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Cerrado')"
                  >
                    {{ r.cerrados }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.no_resueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'"
                    :title="`Ver No Resueltos de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'No Resuelto')"
                  >
                    {{ r.no_resueltos }}
                  </span>
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="r.cancelados > 0 ? 'cell-pill--cancelado' : 'cell-pill--zero'"
                    :title="`Ver Cancelados de ${r.nombre}`"
                    @click.stop="irABandejaConAreaYEstado(r.id_departamento, 'Cancelado')"
                  >
                    {{ r.cancelados }}
                  </span>
                </td>
                <td class="text-center font-bold text-ink tabular-nums">{{ r.total }}</td>
                <td class="text-right font-semibold text-teal tabular-nums">{{ r.sla }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- VISTA 2: Suplencia SLA y Cierre Telefónico -->
      <div v-else-if="tabActiva === 'suplencia'" class="grid-two-cols">
        <div class="panel-card q-pa-md">
          <div class="panel-subhead">
            <span class="section-heading section-heading--red">
              SUPLENCIA DE ASIGNACIÓN (SLA VENCIDO)
            </span>
            <span class="count-pill count-pill--red">
              {{ totalPorAsignar }}
              {{
                totalPorAsignar === 1
                  ? 'caso requiere asignar'
                  : 'casos requieren asignar'
              }}
            </span>
          </div>

          <div v-if="!ticketsPorAsignar.length" class="empty-row">
            No hay tickets abiertos pendientes de asignación en este momento.
          </div>

          <div v-else class="action-list">
            <div
              v-for="item in ticketsPorAsignar.slice(0, 6)"
              :key="item.ticket.id"
              class="action-row"
            >
              <div class="action-row__info">
                <div class="action-row__title">
                  <strong>{{ item.ticket.folio }}</strong> ·
                  <span :class="item.vencido ? 'text-red' : 'text-amber'">
                    {{ item.ticket.prioridad }} (Meta
                    {{ item.ticket.tiempo_max_asignacion_minutos }}m · Lleva
                    {{ item.minutosTranscurridos }}m)
                  </span>
                </div>
                <div class="action-row__sub ellipsis">
                  Área: {{ item.ticket.departamento }} · Solicitante:
                  {{ item.ticket.departamento_solicitante }} ({{ item.ticket.solicitante }})
                </div>
              </div>
              <button
                type="button"
                class="cta-btn cta-btn--teal"
                @click="abrirDetalleTicket(item.ticket)"
              >
                Asignar Suplente
              </button>
            </div>
          </div>
        </div>

        <div class="panel-card q-pa-md">
          <div class="panel-subhead">
            <span class="section-heading section-heading--green">
              LISTOS PARA VERIFICACIÓN Y CIERRE TELEFÓNICO
            </span>
            <span class="count-pill count-pill--green">
              {{ totalPorVerificar }} por llamar
            </span>
          </div>

          <div v-if="!ticketsPorVerificar.length" class="empty-row">
            No hay tickets en estado Resuelto - Por Verificar pendientes de llamada.
          </div>

          <div v-else class="action-list">
            <div
              v-for="t in ticketsPorVerificar.slice(0, 6)"
              :key="t.id"
              class="action-row"
            >
              <div class="action-row__info">
                <div class="action-row__title">
                  <strong>{{ t.folio }}</strong> · {{ t.departamento_solicitante }} ({{
                    t.solicitante
                  }})
                </div>
                <div class="action-row__sub ellipsis">
                  Tel: <strong class="text-ink">{{ t.solicitante_telefono }}</strong> · Resuelto
                  por: {{ t.tecnico ?? 'Mesa Técnica' }}
                </div>
              </div>
              <button
                type="button"
                class="cta-btn cta-btn--green"
                @click="abrirDetalleTicket(t)"
              >
                Verificar / Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- VISTA 3: Plantilla Técnica en Vivo -->
      <div v-else-if="tabActiva === 'plantilla'" class="panel-card q-pa-md">
        <div class="row items-center justify-between q-mb-sm q-gutter-y-xs">
          <span class="panel-card__title">
            ESTADO EN TIEMPO REAL DE TÉCNICOS (CONTROL DE JORNADA Y BALANCEO)
          </span>
          <div class="row items-center q-gutter-x-md text-caption">
            <span class="legend-item">
              <span class="legend-dot" style="background: var(--st-progreso)" />
              En Progreso (Activo)
            </span>
            <span class="legend-item">
              <span class="legend-dot" style="background: var(--st-espera)" />
              Solo en Cola
            </span>
            <span class="legend-item">
              <span class="legend-dot" style="background: var(--st-asignado)" />
              Disponible (0 activos)
            </span>
          </div>
        </div>

        <div v-if="!resumenPlantilla.length" class="empty-row">
          No se encontraron técnicos registrados para este alcance.
        </div>

        <div v-else class="q-gutter-y-xs">
          <div
            v-for="t in resumenPlantilla"
            :key="t.id"
            class="tech-row"
          >
            <div class="tech-row__left">
              <div class="tech-row__name">
                <strong>{{ t.nombre_completo }}</strong>
                <span class="muted"> · {{ t.departamento }}</span>
              </div>
              <div
                v-if="t.ticketActual"
                class="tech-row__desc cursor-pointer"
                @click="abrirDetallePorFolio(t.ticketActual.folio)"
              >
                {{ t.ticketActual.folio }} · {{ t.ticketActual.catalogo_incidencia }} —
                {{ t.ticketActual.departamento_solicitante }}
                <span v-if="t.horaInicioTexto"> (desde {{ t.horaInicioTexto }})</span>
              </div>
              <div
                v-else-if="t.ticketApoyoActual"
                class="tech-row__desc cursor-pointer"
                @click="abrirDetallePorFolio(t.ticketApoyoActual.folio)"
              >
                Apoyando en {{ t.ticketApoyoActual.folio }} ·
                {{ t.ticketApoyoActual.catalogo_incidencia }} —
                {{ t.ticketApoyoActual.departamento_solicitante }}
              </div>
              <div v-else class="tech-row__desc">
                {{
                  t.enCola > 0
                    ? `Sin ticket En Progreso (${t.enCola} Asignado/En Espera pendiente de iniciar)`
                    : 'Disponible · 0 tickets activos en este momento (Candidato ideal)'
                }}
              </div>
            </div>

            <div class="tech-row__right">
              <span class="tech-row__stats tabular-nums">
                Cola: <strong>{{ t.enCola }}</strong> · Cerrados:
                <strong>{{ t.cerrados }}</strong>
                <template v-if="t.participacionesApoyo > 0">
                  · Apoyos: <strong>{{ t.participacionesApoyo }}</strong>
                </template>
                <template v-if="t.minutosEfectivosTotales > 0">
                  · H-H: <strong>{{ formatearMinutos(t.minutosEfectivosTotales) }}</strong>
                </template>
                <q-tooltip v-if="t.minutosEfectivosTotales > 0 || t.participacionesApoyo > 0">
                  Horas-hombre período — Principal:
                  {{ formatearMinutos(t.minutosEfectivosPrincipal) }} · Apoyo:
                  {{ formatearMinutos(t.minutosEfectivosApoyo) }}
                </q-tooltip>
              </span>
              <span
                class="tech-badge"
                :class="
                  t.estadoOperativo === 'EN_PROGRESO'
                    ? 'tech-badge--green'
                    : t.estadoOperativo === 'EN_COLA'
                      ? 'tech-badge--amber'
                      : 'tech-badge--blue'
                "
              >
                <span class="chip__dot" />
                {{
                  t.estadoOperativo === 'EN_PROGRESO'
                    ? 'Atendiendo ahora'
                    : t.estadoOperativo === 'EN_COLA'
                      ? 'Sin iniciar atención'
                      : 'Disponible para asignar'
                }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- VISTA 4: Demanda por Departamento Solicitante y Tickets en Pausa -->
      <div v-else-if="tabActiva === 'demanda'" class="grid-two-cols">
        <div class="panel-card q-pa-md">
          <div class="row items-center justify-between q-mb-sm">
            <span class="panel-card__title">TOP DEPARTAMENTOS SOLICITANTES</span>
            <span class="panel-card__hint">% Demanda TI</span>
          </div>

          <div v-if="!rankingDepartamentosSolicitantes.length" class="empty-row">
            Sin datos de demanda por departamento solicitante.
          </div>

          <div v-else class="q-gutter-y-sm">
            <div
              v-for="(dep, idx) in rankingDepartamentosSolicitantes"
              :key="dep.nombre"
              class="demand-item cursor-pointer"
              @click="irABandejaConTexto(dep.nombre)"
            >
              <div class="row items-center justify-between text-caption q-mb-xs">
                <span class="font-semibold text-ink">{{ idx + 1 }}. {{ dep.nombre }}</span>
                <span class="muted">
                  {{ dep.cantidad }} {{ dep.cantidad === 1 ? 'ticket' : 'tickets' }} ({{
                    dep.porcentaje
                  }}%)
                </span>
              </div>
              <div class="demand-bar-track">
                <div
                  class="demand-bar-fill"
                  :style="{
                    width: `${Math.max(4, dep.porcentaje)}%`,
                    backgroundColor: colorBarraDemanda(idx),
                  }"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="panel-card q-pa-md">
          <div class="row items-center justify-between q-mb-sm">
            <span class="section-heading section-heading--amber">
              TICKETS EN PAUSA (RELOJ TÉCNICO DETENIDO)
            </span>
            <span class="panel-card__hint">{{ totalEnEspera }} en espera</span>
          </div>

          <div v-if="!ticketsEnEspera.length" class="empty-row">
            No hay tickets detenidos en estado En Espera.
          </div>

          <div v-else class="q-gutter-y-xs">
            <div
              v-for="t in ticketsEnEspera.slice(0, 6)"
              :key="t.id"
              class="pause-row cursor-pointer"
              @click="abrirDetalleTicket(t)"
            >
              <div class="pause-row__text ellipsis">
                <strong>{{ t.folio }}</strong> · {{ t.catalogo_incidencia }} ({{
                  t.departamento_solicitante
                }})
              </div>
              <span class="pause-row__tag">
                {{ t.departamento }} · {{ textoPausaReal(t) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- VISTA 5: Comparativa de Tiempos entre Técnicos Pares -->
      <div v-else class="panel-card">
        <div class="panel-card__header row items-center justify-between q-gutter-xs">
          <span class="panel-card__title">
            COMPARATIVA DE TIEMPO EFECTIVO ENTRE TÉCNICOS PARES (POR SERVICIO Y ÁREA TI)
          </span>
          <span class="panel-card__hint">
            Calculado desde reloj real en progreso · Servicios con ≥ 2 técnicos pares
          </span>
        </div>

        <div v-if="cargandoPares && !comparativaParesGrupos.length" class="text-center q-pa-lg">
          <q-spinner color="primary" size="28px" />
        </div>

        <div v-else-if="!comparativaParesGrupos.length" class="q-pa-md">
          <div class="empty-row">
            Aún no hay servicios atendidos por 2 o más técnicos pares con tiempo efectivo registrado en este período.
          </div>
        </div>

        <div v-else-if="$q.screen.lt.md" class="q-pa-sm pares-mobile-list">
          <div
            v-for="grupo in comparativaParesGrupos"
            :key="grupo.clave"
            class="pares-mobile-card"
          >
            <div class="pares-mobile-card__head">
              <div class="font-semibold text-ink celda-wrap">{{ grupo.catalogo_incidencia }}</div>
              <div class="row items-center justify-between q-mt-xs text-caption muted tabular-nums">
                <span>
                  {{ grupo.departamento }} · {{ grupo.totalCasos }}
                  {{ grupo.totalCasos === 1 ? 'caso' : 'casos' }}
                </span>
                <span>
                  Prom. Área:
                  <strong class="text-teal">{{ formatearMinutos(grupo.promAreaMin) }}</strong>
                </span>
              </div>
            </div>
            <div
              v-for="tec in grupo.tecnicos"
              :key="tec.clave"
              class="pares-mobile-card__row"
            >
              <div class="row items-center justify-between q-gutter-xs no-wrap">
                <div class="min-w-0">
                  <div class="pares-tech-name font-semibold text-ink ellipsis">
                    <span class="pares-dot" :class="`pares-dot--${tec.claseDesvio}`" />
                    <span class="ellipsis">{{ tec.tecnico }}</span>
                  </div>
                  <div class="text-caption muted tabular-nums q-mt-xs">
                    {{ tec.casos }} {{ tec.casos === 1 ? 'caso' : 'casos' }} · Prom.
                    <strong class="text-ink">{{ formatearMinutos(tec.promTecnicoMin) }}</strong>
                  </div>
                </div>
                <span class="chip shrink-0" :class="tec.claseDesvio">{{ tec.etiquetaDesvio }}</span>
              </div>
              <div
                class="pares-bar-track q-mt-sm"
                :title="`Marca vertical = Prom. Área (${formatearMinutos(grupo.promAreaMin)})`"
              >
                <div
                  class="pares-bar-fill"
                  :class="`pares-bar-fill--${tec.claseDesvio}`"
                  :style="{ width: `${tec.pctBarraAncho}%` }"
                />
                <div
                  class="pares-bar-ref"
                  :style="{ left: `${grupo.pctMarcaPromedio}%` }"
                />
              </div>
            </div>
          </div>
        </div>

        <div v-else class="table-fixed-wrap">
          <table class="matriz-table pares-table">
            <thead>
              <tr>
                <th style="width: 40%">Servicio / Técnico Par</th>
                <th style="width: 10%" class="text-center">Casos</th>
                <th style="width: 14%" class="text-center">Prom. Téc.</th>
                <th style="width: 18%">vs. Prom. Área</th>
                <th style="width: 18%" class="text-right">Desvío</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="(grupo, gIdx) in comparativaParesGrupos" :key="grupo.clave">
                <tr
                  class="pares-group-row"
                  :class="{ 'pares-group-row--sep': gIdx > 0 }"
                >
                  <td colspan="5">
                    <div class="pares-group-head">
                      <div class="pares-group-title min-w-0">
                        <span class="font-semibold text-ink celda-wrap">
                          {{ grupo.catalogo_incidencia }}
                        </span>
                        <span class="pares-area-tag">{{ grupo.departamento }}</span>
                      </div>
                      <div class="pares-group-meta tabular-nums shrink-0">
                        <span>
                          Total:
                          <strong class="text-ink">{{ grupo.totalCasos }} casos</strong>
                        </span>
                        <span>
                          Prom. Área:
                          <strong class="text-teal">{{ formatearMinutos(grupo.promAreaMin) }}</strong>
                        </span>
                      </div>
                    </div>
                  </td>
                </tr>
                <tr
                  v-for="(tec, tIdx) in grupo.tecnicos"
                  :key="tec.clave"
                  class="pares-tech-row"
                  :class="{
                    'pares-tech-row--last':
                      gIdx === comparativaParesGrupos.length - 1 &&
                      tIdx === grupo.tecnicos.length - 1,
                  }"
                >
                  <td class="pares-tech-cell celda-wrap">
                    <span class="pares-tech-name font-medium text-ink">
                      <span class="pares-dot" :class="`pares-dot--${tec.claseDesvio}`" />
                      <span>{{ tec.tecnico }}</span>
                    </span>
                  </td>
                  <td class="text-center muted tabular-nums">{{ tec.casos }}</td>
                  <td class="text-center font-semibold text-ink tabular-nums">
                    {{ formatearMinutos(tec.promTecnicoMin) }}
                  </td>
                  <td>
                    <div
                      class="pares-bar-track"
                      :title="`Marca vertical = Prom. Área (${formatearMinutos(grupo.promAreaMin)})`"
                    >
                      <div
                        class="pares-bar-fill"
                        :class="`pares-bar-fill--${tec.claseDesvio}`"
                        :style="{ width: `${tec.pctBarraAncho}%` }"
                      />
                      <div
                        class="pares-bar-ref"
                        :style="{ left: `${grupo.pctMarcaPromedio}%` }"
                      />
                    </div>
                  </td>
                  <td class="text-right">
                    <span class="chip tabular-nums" :class="tec.claseDesvio">
                      {{ tec.etiquetaDesvio }}
                    </span>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- Modal de detalle para operar tickets directo desde el Dashboard -->
    <TicketDetalleDialog
      v-model="dialogoAbierto"
      :ticket="ticketSeleccionado"
      @actualizado="recargarDatos"
    />
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import KpiSlaCard, {
  evaluarSemaforoPausa,
  evaluarSemaforoSla,
} from '@/components/analytics/KpiSlaCard.vue';
import PrioridadBadge from '@/components/common/PrioridadBadge.vue';
import SelectorMesCalendario from '@/components/common/SelectorMesCalendario.vue';
import TicketDetalleDialog from '@/components/tickets/TicketDetalleDialog.vue';
import {
  ESTADO_CLASS,
  NOMBRES_MESES_CORTOS,
  calcularRangoMesCalendario,
} from '@/composables/useTickets';
import type {
  DashboardComparativaParGrupo,
  DashboardPausaActiva,
  DashboardResumenResponse,
  EstadoTicket,
  MetricasResumenOperativo,
  MetricasTecnicoResumen,
  TecnicoDisponible,
  Ticket,
  TicketResumenTecnico,
} from '@/models/types';
import { useAuthStore } from '@/stores/authStore';
import { useConfiguracionesStore } from '@/stores/useConfiguracionesStore';
import { esDepartamentoTI, useDepartmentsStore } from '@/stores/useDepartmentsStore';
import {
  ESTADOS_ACTIVOS_TECNICO,
  esPeticionCancelada,
  useTicketStore,
} from '@/stores/ticketStore';
import { formatearHora12 } from '@/utils/formatFecha';

const RESUMEN_METRICAS_VACIO: MetricasResumenOperativo = {
  total_tickets: 0,
  total_evaluables: 0,
  total_cancelados: 0,
  total_resueltos_cerrados: 0,
  pct_sla_asignacion: 0,
  pct_sla_resolucion: 0,
  promedio_asignacion_minutos: 0,
  promedio_efectivo_minutos: 0,
  promedio_pausa_minutos: 0,
  pausas_por_motivo: {
    repuesto_compra_minutos: 0,
    proveedor_externo_minutos: 0,
    usuario_no_disponible_minutos: 0,
    esperando_autorizacion_minutos: 0,
  },
  gobernanza: {
    total_suplencias: 0,
    total_reaperturas: 0,
    total_transferencias: 0,
    tasa_reapertura_pct: 0,
    cierres_confirmados: 0,
    cierres_administrativos: 0,
    pct_conformidad_usuario: 0,
  },
  por_departamento: [],
  por_tecnico: [],
  top_catalogo: [],
  serie_diaria: [],
};

const DASHBOARD_RESUMEN_VACIO: DashboardResumenResponse = {
  conteo_estados: {
    total: 0,
    abierto: 0,
    asignado: 0,
    en_progreso: 0,
    en_espera: 0,
    por_verificar: 0,
    reabierto: 0,
    cerrado: 0,
    no_resuelto: 0,
    cancelado: 0,
  },
  matriz_departamentos: [],
  matriz_prioridad: [],
  top_departamentos_solicitantes: [],
  estados_por_tecnico: [],
  pausas_activas: [],
};

interface TecnicoComparativaPar {
  clave: string;
  tecnico: string;
  casos: number;
  promTecnicoMin: number;
  diffPct: number;
  pctBarraAncho: number;
  etiquetaDesvio: string;
  claseDesvio: 'ok' | 'info' | 'warn' | 'bad';
}

interface GrupoComparativaPares {
  clave: string;
  catalogo_incidencia: string;
  departamento: string;
  totalCasos: number;
  promAreaMin: number;
  pctMarcaPromedio: number;
  maxDesvioPct: number;
  tecnicos: TecnicoComparativaPar[];
}

interface TarjetaKpi {
  id: string;
  titulo: string;
  valor: number;
  subtitulo: string;
  color: string;
  claseColor: string;
  clasePill: string;
  estadoFiltro?: EstadoTicket;
}

interface FilaMatrizGerencia {
  id_departamento: number;
  nombre: string;
  abiertos: number;
  asignados: number;
  en_progreso: number;
  en_espera: number;
  por_verificar: number;
  reabiertos: number;
  cerrados: number;
  no_resueltos: number;
  cancelados: number;
  total: number;
  sla: number;
}

interface FilaPrioridadTecnico {
  prioridad: string;
  asignados: number;
  en_progreso: number;
  en_espera: number;
  por_verificar: number;
  reabiertos: number;
  cerrados: number;
  no_resueltos: number;
  total: number;
}

interface ItemPlantillaTecnico {
  id: number;
  nombre_completo: string;
  departamento: string;
  ticketActual: TicketResumenTecnico | null;
  ticketApoyoActual: TicketResumenTecnico | null;
  horaInicioTexto: string | null;
  asignados: number;
  enProgreso: number;
  enEspera: number;
  porVerificar: number;
  reabiertos: number;
  cerradosSolo: number;
  enCola: number;
  activosTotal: number;
  cerrados: number;
  participacionesApoyo: number;
  apoyosActivos: number;
  minutosEfectivosPrincipal: number;
  minutosEfectivosApoyo: number;
  minutosEfectivosTotales: number;
  estadoOperativo: 'EN_PROGRESO' | 'EN_COLA' | 'DISPONIBLE';
}

const BAR_COLORS = ['#065F46', '#0F766E', '#B45309', '#51655C'];
const ORDEN_PRIORIDADES = ['Crítica', 'Alta', 'Media', 'Baja'];

const $q = useQuasar();
const router = useRouter();
const authStore = useAuthStore();
const configuracionesStore = useConfiguracionesStore();
const ticketStore = useTicketStore();
const departmentsStore = useDepartmentsStore();

const tabActiva = ref<'matriz' | 'suplencia' | 'plantilla' | 'demanda' | 'pares'>('matriz');
const tabGerenteArea = ref<'equipo' | 'pendientes' | 'pares'>('equipo');
const kpiSeleccionadoIdx = ref(0);
const ticketSeleccionado = ref<Ticket | null>(null);
const dialogoAbierto = ref(false);

const ahoraSistema = new Date();
const anioActualSistema = ahoraSistema.getFullYear();
const mesActualSistema = ahoraSistema.getMonth();

// 🛡️ [FASE 3.6 - DASHBOARD MENSUAL] Corte mensual obligatorio para evitar descargas históricas sin límite
const anioSeleccionado = ref<number>(anioActualSistema);
const mesSeleccionado = ref<number>(mesActualSistema);

const esMesActual = computed(
  () =>
    anioSeleccionado.value === anioActualSistema &&
    mesSeleccionado.value === mesActualSistema,
);

const rangoMesCorto = computed(() => {
  const ultimoDia = new Date(anioSeleccionado.value, mesSeleccionado.value + 1, 0).getDate();
  const mesCorto = NOMBRES_MESES_CORTOS[mesSeleccionado.value] ?? '';
  return `01–${String(ultimoDia).padStart(2, '0')} ${mesCorto} ${anioSeleccionado.value}`;
});

const cargandoMetricas = ref(false);
const cargandoPares = ref(false);
const errorCargaLocal = ref<string | null>(null);
const resumenMetricas = ref<MetricasResumenOperativo>(RESUMEN_METRICAS_VACIO);
const dashboardResumen = ref<DashboardResumenResponse>(DASHBOARD_RESUMEN_VACIO);
const comparativaParesRaw = ref<DashboardComparativaParGrupo[]>([]);
const periodoParesCargado = ref<string | null>(null);
const tecnicosConCarga = ref<TecnicoDisponible[]>([]);

const listaPorAsignar = ref<Ticket[]>([]);
const totalPorAsignar = ref(0);
const listaPorVerificar = ref<Ticket[]>([]);
const totalPorVerificar = ref(0);
const listaEnEspera = ref<Ticket[]>([]);
const totalEnEspera = ref(0);
const misTicketsActivosTecnico = ref<Ticket[]>([]);
const totalMisTicketsActivos = ref(0);

let abortDashboardController: AbortController | null = null;
let secuenciaDashboard = 0;
let abortParesController: AbortController | null = null;
let secuenciaPares = 0;

const pausaPorTicketId = computed<Map<number, DashboardPausaActiva>>(() => {
  const mapa = new Map<number, DashboardPausaActiva>();
  for (const p of dashboardResumen.value.pausas_activas) {
    mapa.set(Number(p.id_ticket), p);
  }
  return mapa;
});

function seleccionarMesAnio(anio: number, mesIndex: number): void {
  if (
    anio > anioActualSistema ||
    (anio === anioActualSistema && mesIndex > mesActualSistema)
  ) {
    return;
  }
  anioSeleccionado.value = anio;
  mesSeleccionado.value = mesIndex;
  void recargarDatos();
}

function desplazarMes(delta: -1 | 1): void {
  let nuevoMes = mesSeleccionado.value + delta;
  let nuevoAnio = anioSeleccionado.value;

  if (nuevoMes < 0) {
    nuevoMes = 11;
    nuevoAnio -= 1;
  } else if (nuevoMes > 11) {
    nuevoMes = 0;
    nuevoAnio += 1;
  }

  seleccionarMesAnio(nuevoAnio, nuevoMes);
}

function irAlMesActual(): void {
  seleccionarMesAnio(anioActualSistema, mesActualSistema);
}

function formatearMinutos(minutos: number): string {
  const valor = Number(minutos ?? 0);
  if (valor < 60) return `${Math.round(valor)} min`;
  const horas = Math.floor(valor / 60);
  const resto = Math.round(valor % 60);
  return resto > 0 ? `${horas}h ${resto}m` : `${horas}h`;
}

const rol = computed(() => authStore.role);
const cargando = computed(() => cargandoMetricas.value);
const errorCarga = computed(() => errorCargaLocal.value);

const puedeCrearTicket = computed(
  () => rol.value === 'ADMINISTRADOR' || rol.value === 'MESA_TECNICA',
);

const tituloDashboard = computed(() => {
  switch (rol.value) {
    case 'MESA_TECNICA':
      return 'Tablero Operativo — Mesa Técnica';
    case 'DIRECTOR':
      return 'Tablero Ejecutivo 360° — Dirección TI';
    case 'GERENTE_AREA':
      return 'Tablero de Sub-Gerencia TI';
    case 'TECNICO':
      return 'Mi Tablero Técnico Personal';
    default:
      return 'Tablero Principal de Operaciones TI';
  }
});

const alcanceTexto = computed(() => {
  switch (rol.value) {
    case 'MESA_TECNICA':
    case 'ADMINISTRADOR':
    case 'DIRECTOR':
      return 'Alcance: Global TI';
    case 'GERENTE_AREA': {
      const dptoNombre = departmentsStore.departments.find(
        (d) => d.id === authStore.usuario?.id_departamento,
      )?.nombre;
      return `Alcance: ${dptoNombre ?? 'Mi Sub-Gerencia'}`;
    }
    case 'TECNICO':
      return `Alcance: Cola Personal (${authStore.usuario?.nombre ?? 'Técnico'})`;
    default:
      return 'Alcance: Global TI';
  }
});

const alcanceCorto = computed(() => {
  switch (rol.value) {
    case 'MESA_TECNICA':
    case 'ADMINISTRADOR':
    case 'DIRECTOR':
      return 'Global TI';
    case 'GERENTE_AREA': {
      const dptoNombre = departmentsStore.departments.find(
        (d) => d.id === authStore.usuario?.id_departamento,
      )?.nombre;
      return dptoNombre ?? 'Mi Sub-Gerencia';
    }
    case 'TECNICO':
      return authStore.usuario?.nombre ?? 'Cola Personal';
    default:
      return 'Global TI';
  }
});

const rutaBandejaRol = computed(() => {
  switch (rol.value) {
    case 'GERENTE_AREA':
      return '/gerencia/bandeja';
    case 'TECNICO':
      return '/tecnico/mis-tickets';
    default:
      return '/tickets/recepcion';
  }
});

const destinoBandejaRol = computed(() => ({
  path: rutaBandejaRol.value,
  query: esMesActual.value
    ? {}
    : {
        anio: String(anioSeleccionado.value),
        mes: String(mesSeleccionado.value),
      },
}));

const etiquetaBotonBandeja = computed(() => {
  switch (rol.value) {
    case 'GERENTE_AREA':
      return 'Bandeja de Área';
    case 'TECNICO':
      return 'Mi Cola de Trabajo';
    default:
      return 'Recepción Global';
  }
});

const hintRolActual = computed(() => {
  switch (rol.value) {
    case 'MESA_TECNICA':
    case 'ADMINISTRADOR':
      return 'Punto Único (SPOC): recepción, suplencia SLA y cierre telefónico';
    case 'DIRECTOR':
      return 'Visión 360° de todas las Sub-Gerencias TI, SLAs y demanda corporativa';
    case 'GERENTE_AREA':
      return 'Sub-Gerencia TI: balanceo de técnicos especialistas y control de pausas de tu área';
    case 'TECNICO':
      return 'Mi Cola Personal: atención por orden de prioridad SLA y registro del 100% de tu jornada';
    default:
      return 'Seguimiento de solicitudes';
  }
});

function esPrincipalEnTicketTecnico(ticket: Ticket): boolean {
  const idSesion = Number(authStore.usuario?.id ?? 0);
  return Number(ticket.id_tecnico) === idSesion;
}

const minutosApoyoTecnicoSesion = computed<number>(() => {
  const idSesion = Number(authStore.usuario?.id ?? 0);
  const item = resumenMetricas.value.por_tecnico.find((p) => Number(p.id_tecnico) === idSesion);
  return Number(item?.minutos_efectivos_apoyo ?? 0);
});

const subtituloSlaResolucion = computed(() => {
  const base = `Prom. efectivo: ${formatearMinutos(resumenMetricas.value.promedio_efectivo_minutos)}`;
  if (rol.value === 'TECNICO' && minutosApoyoTecnicoSesion.value > 0) {
    return `${base} · Apoyo: ${formatearMinutos(minutosApoyoTecnicoSesion.value)}`;
  }
  return base;
});

const estadoSlaAsignacion = computed(() =>
  evaluarSemaforoSla(
    resumenMetricas.value.pct_sla_asignacion,
    resumenMetricas.value.total_evaluables,
  ),
);

const estadoSlaResolucion = computed(() =>
  evaluarSemaforoSla(
    resumenMetricas.value.pct_sla_resolucion,
    resumenMetricas.value.total_evaluables,
  ),
);

const estadoPausaPromedio = computed(() =>
  evaluarSemaforoPausa(
    resumenMetricas.value.promedio_pausa_minutos,
    resumenMetricas.value.promedio_efectivo_minutos,
    resumenMetricas.value.total_evaluables,
  ),
);

const serieDiaria = computed(() => resumenMetricas.value.serie_diaria ?? []);
const serieVolumenDiaria = computed(() => serieDiaria.value.map((d) => d.evaluables));
const serieSlaAsignacion = computed(() => serieDiaria.value.map((d) => d.pct_sla_asignacion));
const serieSlaResolucion = computed(() => serieDiaria.value.map((d) => d.pct_sla_resolucion));
const seriePausaDiaria = computed(() => serieDiaria.value.map((d) => d.promedio_pausa_minutos));

const conteoEstados = computed(() => dashboardResumen.value.conteo_estados);

const tasaReaperturaPct = computed<number>(() => {
  if (resumenMetricas.value.total_evaluables > 0) {
    return resumenMetricas.value.gobernanza.tasa_reapertura_pct;
  }
  const c = conteoEstados.value;
  const evaluables = c.por_verificar + c.cerrado + c.reabierto;
  if (evaluables === 0) return 0;
  return (c.reabierto / evaluables) * 100;
});

const metaMaxReaperturaPct = computed(() => configuracionesStore.metaMaxReaperturaPct);

const textoCalidadBadge = computed(() => {
  const pct = tasaReaperturaPct.value.toFixed(1);
  const meta = metaMaxReaperturaPct.value;
  if (rol.value === 'TECNICO') {
    return `Mi Calidad: ${conteoEstados.value.reabierto} reaperturas (${pct}%)`;
  }
  if (rol.value === 'GERENTE_AREA') {
    return `Reaperturas Área: ${pct}% (Meta < ${meta}%)`;
  }
  return `Reaperturas Global: ${pct}% (Meta < ${meta}%)`;
});

const tarjetasKpi = computed<TarjetaKpi[]>(() => {
  const c = conteoEstados.value;
  return [
    {
      id: 'total',
      titulo:
        rol.value === 'GERENTE_AREA'
          ? 'Total Área'
          : rol.value === 'TECNICO'
            ? 'Mi Total'
            : 'Generados',
      valor: c.total,
      subtitulo: 'Todos',
      color: 'var(--st-total)',
      claseColor: 'kpi-box--total',
      clasePill: 'cell-pill--total',
    },
    {
      id: 'abiertos',
      titulo: 'Abiertos',
      valor: c.abierto,
      subtitulo: 'Sin asignar',
      color: 'var(--st-abierto)',
      claseColor: 'kpi-box--abierto',
      clasePill: 'cell-pill--abierto',
      estadoFiltro: 'Abierto',
    },
    {
      id: 'asignados',
      titulo: 'Asignados',
      valor: c.asignado,
      subtitulo: 'En cola téc.',
      color: 'var(--st-asignado)',
      claseColor: 'kpi-box--asignado',
      clasePill: 'cell-pill--asignado',
      estadoFiltro: 'Asignado',
    },
    {
      id: 'progreso',
      titulo: 'En Progreso',
      valor: c.en_progreso,
      subtitulo: 'Atendiendo',
      color: 'var(--st-progreso)',
      claseColor: 'kpi-box--progreso',
      clasePill: 'cell-pill--progreso',
      estadoFiltro: 'En Progreso',
    },
    {
      id: 'espera',
      titulo: 'En Espera',
      valor: c.en_espera,
      subtitulo: 'Pausados',
      color: 'var(--st-espera)',
      claseColor: 'kpi-box--espera',
      clasePill: 'cell-pill--espera',
      estadoFiltro: 'En Espera',
    },
    {
      id: 'verificar',
      titulo: 'Por Verificar',
      valor: c.por_verificar,
      subtitulo: 'Validar cierre',
      color: 'var(--st-verificar)',
      claseColor: 'kpi-box--verificar',
      clasePill: 'cell-pill--verificar',
      estadoFiltro: 'Resuelto - Por Verificar',
    },
    {
      id: 'reabiertos',
      titulo: 'Reabiertos',
      valor: c.reabierto,
      subtitulo: 'Reincidencia',
      color: 'var(--st-reabierto)',
      claseColor: 'kpi-box--reabierto',
      clasePill: 'cell-pill--reabierto',
      estadoFiltro: 'Reabierto',
    },
    {
      id: 'cerrados',
      titulo: 'Cerrados',
      valor: c.cerrado,
      subtitulo: 'Resueltos',
      color: 'var(--st-cerrado)',
      claseColor: 'kpi-box--cerrado',
      clasePill: 'cell-pill--cerrado',
      estadoFiltro: 'Cerrado',
    },
    {
      id: 'no-resueltos',
      titulo: 'No Resueltos',
      valor: c.no_resuelto,
      subtitulo: 'Sin solución',
      color: 'var(--st-no-resuelto)',
      claseColor: 'kpi-box--no-resuelto',
      clasePill: 'cell-pill--no-resuelto',
      estadoFiltro: 'No Resuelto',
    },
    {
      id: 'cancelados',
      titulo: 'Cancelados',
      valor: c.cancelado,
      subtitulo: 'Error / Dup.',
      color: 'var(--st-cancelado)',
      claseColor: 'kpi-box--cancelado',
      clasePill: 'cell-pill--cancelado',
      estadoFiltro: 'Cancelado',
    },
  ];
});

const filasMatrizGerencias = computed<FilaMatrizGerencia[]>(() => {
  const mapa = new Map<number, Omit<FilaMatrizGerencia, 'sla'>>();

  for (const d of departmentsStore.departments) {
    if (!d.is_activo || !esDepartamentoTI(d)) continue;
    mapa.set(d.id, {
      id_departamento: d.id,
      nombre: d.nombre,
      abiertos: 0,
      asignados: 0,
      en_progreso: 0,
      en_espera: 0,
      por_verificar: 0,
      reabiertos: 0,
      cerrados: 0,
      no_resueltos: 0,
      cancelados: 0,
      total: 0,
    });
  }

  for (const row of dashboardResumen.value.matriz_departamentos) {
    mapa.set(Number(row.id_departamento), {
      id_departamento: Number(row.id_departamento),
      nombre: row.nombre,
      abiertos: Number(row.abiertos ?? 0),
      asignados: Number(row.asignados ?? 0),
      en_progreso: Number(row.en_progreso ?? 0),
      en_espera: Number(row.en_espera ?? 0),
      por_verificar: Number(row.por_verificar ?? 0),
      reabiertos: Number(row.reabiertos ?? 0),
      cerrados: Number(row.cerrados ?? 0),
      no_resueltos: Number(row.no_resueltos ?? 0),
      cancelados: Number(row.cancelados ?? 0),
      total: Number(row.total ?? 0),
    });
  }

  const slaRealPorDepto = new Map<number, number>();
  for (const depMet of resumenMetricas.value.por_departamento) {
    slaRealPorDepto.set(Number(depMet.id_departamento), Number(depMet.pct_sla_resolucion ?? 0));
  }

  return Array.from(mapa.values())
    .map((f) => ({
      ...f,
      sla: slaRealPorDepto.get(f.id_departamento) ?? 100,
    }))
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
});

const filasPrioridadTecnico = computed<FilaPrioridadTecnico[]>(() => {
  const mapa = new Map<string, FilaPrioridadTecnico>();
  for (const nombrePrio of ORDEN_PRIORIDADES) {
    mapa.set(nombrePrio, {
      prioridad: nombrePrio,
      asignados: 0,
      en_progreso: 0,
      en_espera: 0,
      por_verificar: 0,
      reabiertos: 0,
      cerrados: 0,
      no_resueltos: 0,
      total: 0,
    });
  }

  for (const row of dashboardResumen.value.matriz_prioridad) {
    const clave =
      ORDEN_PRIORIDADES.find((p) => p.toLowerCase() === row.prioridad.trim().toLowerCase()) ??
      row.prioridad;
    mapa.set(clave, {
      prioridad: clave,
      asignados: Number(row.asignados ?? 0),
      en_progreso: Number(row.en_progreso ?? 0),
      en_espera: Number(row.en_espera ?? 0),
      por_verificar: Number(row.por_verificar ?? 0),
      reabiertos: Number(row.reabiertos ?? 0),
      cerrados: Number(row.cerrados ?? 0),
      no_resueltos: Number(row.no_resueltos ?? 0),
      total: Number(row.total ?? 0),
    });
  }

  return Array.from(mapa.values());
});

function pesoPrioridad(prioridad: string): number {
  const p = prioridad.trim().toLowerCase();
  if (p.includes('crít') || p.includes('crit')) return 4;
  if (p.includes('alta')) return 3;
  if (p.includes('media')) return 2;
  if (p.includes('baja')) return 1;
  return 0;
}

const ORDEN_ESTADO_PLANTILLA: Record<ItemPlantillaTecnico['estadoOperativo'], number> = {
  EN_PROGRESO: 0,
  EN_COLA: 1,
  DISPONIBLE: 2,
};

const ticketsPorAsignar = computed(() => {
  const ahora = Date.now();
  return listaPorAsignar.value
    .map((ticket) => {
      const minutosTranscurridos = Math.max(
        0,
        Math.round((ahora - new Date(ticket.fecha_creacion).getTime()) / 60000),
      );
      const vencido = minutosTranscurridos > (ticket.tiempo_max_asignacion_minutos || 60);
      return { ticket, minutosTranscurridos, vencido };
    })
    .sort(
      (a, b) =>
        Number(b.vencido) - Number(a.vencido) ||
        pesoPrioridad(b.ticket.prioridad) - pesoPrioridad(a.ticket.prioridad) ||
        b.minutosTranscurridos - a.minutosTranscurridos,
    );
});

const ticketsPorVerificar = computed(() =>
  [...listaPorVerificar.value].sort((a, b) => {
    const ta = new Date(a.fecha_resolucion ?? a.fecha_creacion).getTime();
    const tb = new Date(b.fecha_resolucion ?? b.fecha_creacion).getTime();
    return ta - tb;
  }),
);

const ticketsEnEspera = computed(() => listaEnEspera.value);

const resumenPlantilla = computed<ItemPlantillaTecnico[]>(() => {
  const mapaTecnicos = new Map<
    number,
    {
      id: number;
      nombre_completo: string;
      departamento: string;
      carga?: TecnicoDisponible['carga_activa'];
    }
  >();

  for (const tec of tecnicosConCarga.value) {
    mapaTecnicos.set(Number(tec.id), {
      id: Number(tec.id),
      nombre_completo: tec.nombre_completo,
      departamento: tec.departamento,
      carga: tec.carga_activa,
    });
  }

  const mapaPeriodoPorTecnico = new Map(
    dashboardResumen.value.estados_por_tecnico.map((et) => [Number(et.id_tecnico), et]),
  );

  for (const et of dashboardResumen.value.estados_por_tecnico) {
    const idTec = Number(et.id_tecnico);
    if (!mapaTecnicos.has(idTec)) {
      mapaTecnicos.set(idTec, {
        id: idTec,
        nombre_completo: et.nombre_completo,
        departamento: et.departamento,
      });
    }
  }

  const mapaMetricasPorTecnico = new Map<number, MetricasTecnicoResumen>(
    resumenMetricas.value.por_tecnico.map((m) => [Number(m.id_tecnico), m]),
  );

  return Array.from(mapaTecnicos.values())
    .map((tec) => {
      const periodo = mapaPeriodoPorTecnico.get(tec.id);
      const carga = tec.carga;

      const ticketActual = carga?.ticket_actual ?? null;
      const ticketApoyoActual = carga?.ticket_apoyo_actual ?? null;
      const horaInicioTexto = ticketActual?.fecha_inicio_atencion
        ? formatearHora12(ticketActual.fecha_inicio_atencion)
        : null;

      const asignados = Number(periodo?.asignados ?? carga?.asignados ?? 0);
      const enProgreso = Number(periodo?.en_progreso ?? carga?.en_progreso ?? 0);
      const enEspera = Number(periodo?.en_espera ?? carga?.en_espera ?? 0);
      const porVerificar = Number(periodo?.por_verificar ?? 0);
      const reabiertos = Number(periodo?.reabiertos ?? carga?.reabiertos ?? 0);
      const cerradosSolo = Number(periodo?.cerrados ?? 0);

      const activosVivo =
        carga !== undefined
          ? Number(carga.asignados) +
            Number(carga.en_progreso) +
            Number(carga.en_espera) +
            Number(carga.reabiertos)
          : asignados + enProgreso + enEspera + reabiertos;
      const enCola =
        carga !== undefined
          ? Number(carga.asignados) + Number(carga.en_espera) + Number(carga.reabiertos)
          : asignados + enEspera + reabiertos;
      const cerrados = porVerificar + cerradosSolo;

      const metricasTec = mapaMetricasPorTecnico.get(tec.id);
      const apoyosActivos = Math.max(
        Number(carga?.apoyos_activos ?? 0),
        Number(metricasTec?.apoyos_activos ?? 0),
      );
      const participacionesApoyo = Math.max(
        apoyosActivos,
        Number(metricasTec?.participaciones_apoyo ?? 0),
      );
      const minutosEfectivosPrincipal = Number(metricasTec?.minutos_efectivos_principal ?? 0);
      const minutosEfectivosApoyo = Number(metricasTec?.minutos_efectivos_apoyo ?? 0);
      const minutosEfectivosTotales = Number(
        metricasTec?.minutos_efectivos_totales ??
          minutosEfectivosPrincipal + minutosEfectivosApoyo,
      );

      const estadoOperativo: ItemPlantillaTecnico['estadoOperativo'] =
        ticketActual || ticketApoyoActual?.estado === 'En Progreso'
          ? 'EN_PROGRESO'
          : activosVivo > 0 || apoyosActivos > 0
            ? 'EN_COLA'
            : 'DISPONIBLE';

      return {
        id: tec.id,
        nombre_completo: tec.nombre_completo,
        departamento: tec.departamento,
        ticketActual,
        ticketApoyoActual,
        horaInicioTexto,
        asignados,
        enProgreso,
        enEspera,
        porVerificar,
        reabiertos,
        cerradosSolo,
        enCola,
        activosTotal: activosVivo,
        cerrados,
        participacionesApoyo,
        apoyosActivos,
        minutosEfectivosPrincipal,
        minutosEfectivosApoyo,
        minutosEfectivosTotales,
        estadoOperativo,
      };
    })
    .sort(
      (a, b) =>
        ORDEN_ESTADO_PLANTILLA[a.estadoOperativo] - ORDEN_ESTADO_PLANTILLA[b.estadoOperativo] ||
        b.activosTotal + b.apoyosActivos - (a.activosTotal + a.apoyosActivos) ||
        a.nombre_completo.localeCompare(b.nombre_completo, 'es'),
    );
});

const rankingDepartamentosSolicitantes = computed(
  () => dashboardResumen.value.top_departamentos_solicitantes,
);

// 🛡️ [C2 - ESCALABILIDAD] Comparativa entre pares pre-agregada en PostgreSQL (sin descargar tickets[] completos)
const comparativaParesGrupos = computed<GrupoComparativaPares[]>(() => {
  const resultado: GrupoComparativaPares[] = [];

  for (const grupo of comparativaParesRaw.value) {
    if (grupo.tecnicos.length < 2) continue;

    const totalCasos = grupo.tecnicos.reduce((acc, t) => acc + Number(t.casos ?? 0), 0);
    const sumaArea = grupo.tecnicos.reduce(
      (acc, t) => acc + Number(t.suma_efectivo_minutos ?? 0),
      0,
    );
    if (totalCasos === 0) continue;

    const promAreaMin = Math.round(sumaArea / totalCasos);
    const claveGrupo = `${grupo.id_departamento}__${grupo.id_catalogo}`;

    const tecnicosRaw = grupo.tecnicos.map((it) => {
      const promTecnicoMin = Math.round(Number(it.promedio_efectivo_minutos ?? 0));
      const diffPct =
        promAreaMin > 0 ? Math.round(((promTecnicoMin - promAreaMin) / promAreaMin) * 100) : 0;

      let claseDesvio: TecnicoComparativaPar['claseDesvio'] = 'info';
      let etiquetaDesvio = 'En rango';
      if (diffPct <= -15) {
        claseDesvio = 'ok';
        etiquetaDesvio = `${diffPct}% más ágil`;
      } else if (diffPct >= 35) {
        claseDesvio = 'bad';
        etiquetaDesvio = `+${diffPct}% sobre prom.`;
      } else if (diffPct >= 15) {
        claseDesvio = 'warn';
        etiquetaDesvio = `+${diffPct}% sobre prom.`;
      }

      return {
        clave: `${claveGrupo}__${it.id_tecnico}`,
        tecnico: it.tecnico,
        casos: Number(it.casos ?? 0),
        promTecnicoMin,
        diffPct,
        etiquetaDesvio,
        claseDesvio,
      };
    });

    const maxMinGrupo = Math.max(...tecnicosRaw.map((t) => t.promTecnicoMin), promAreaMin, 1);

    const tecnicos: TecnicoComparativaPar[] = tecnicosRaw
      .map((t) => ({
        ...t,
        pctBarraAncho: Math.max(8, Math.round((t.promTecnicoMin / maxMinGrupo) * 100)),
      }))
      .sort(
        (a, b) =>
          b.diffPct - a.diffPct ||
          b.promTecnicoMin - a.promTecnicoMin ||
          b.casos - a.casos ||
          a.tecnico.localeCompare(b.tecnico, 'es'),
      );

    const maxDesvioPct = Math.max(...tecnicos.map((t) => t.diffPct));
    const pctMarcaPromedio = Math.max(4, Math.min(96, Math.round((promAreaMin / maxMinGrupo) * 100)));

    resultado.push({
      clave: claveGrupo,
      catalogo_incidencia: grupo.catalogo_incidencia,
      departamento: grupo.departamento,
      totalCasos,
      promAreaMin,
      pctMarcaPromedio,
      maxDesvioPct,
      tecnicos,
    });
  }

  return resultado.sort(
    (a, b) =>
      b.maxDesvioPct - a.maxDesvioPct ||
      b.totalCasos - a.totalCasos ||
      a.departamento.localeCompare(b.departamento, 'es') ||
      a.catalogo_incidencia.localeCompare(b.catalogo_incidencia, 'es'),
  );
});

function colorBarraDemanda(idx: number): string {
  return BAR_COLORS[idx % BAR_COLORS.length] ?? '#0f766e';
}

function textoPausaReal(ticket: Ticket): string {
  const pausa = pausaPorTicketId.value.get(Number(ticket.id));
  if (pausa) {
    const mins = Number(pausa.tiempo_pausa_minutos ?? 0);
    const motivo = pausa.ultimo_motivo_pausa ? `${pausa.ultimo_motivo_pausa} · ` : '';
    if (mins > 0) {
      return `${motivo}${formatearMinutos(mins)}`;
    }
    if (pausa.fecha_inicio_pausa_actual) {
      const diffMin = Math.max(
        1,
        Math.round((Date.now() - new Date(pausa.fecha_inicio_pausa_actual).getTime()) / 60000),
      );
      return `${motivo}${formatearMinutos(diffMin)}`;
    }
  }
  const horas = Math.max(
    1,
    Math.round((Date.now() - new Date(ticket.fecha_creacion).getTime()) / 3600000),
  );
  return horas < 24 ? `${horas}h` : `${Math.round(horas / 24)}d`;
}

function alClickKpi(idx: number, estado?: EstadoTicket): void {
  kpiSeleccionadoIdx.value = idx;
  irABandejaConEstado(estado);
}

function abrirDetalleTicket(ticket: Ticket): void {
  ticketSeleccionado.value = ticket;
  dialogoAbierto.value = true;
}

async function abrirDetallePorFolio(folio: string): Promise<void> {
  const ticket = await ticketStore.buscarTicketPorFolio(folio);
  if (ticket) {
    abrirDetalleTicket(ticket);
  }
}

function queryMesSeleccionado(): Record<string, string> {
  if (esMesActual.value) return {};
  return {
    anio: String(anioSeleccionado.value),
    mes: String(mesSeleccionado.value),
  };
}

function irABandejaConEstado(estado?: EstadoTicket): void {
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      ...queryMesSeleccionado(),
      ...(estado ? { estado } : {}),
    },
  });
}

function irABandejaConAreaYEstado(idDepartamento: number, estado?: EstadoTicket): void {
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      ...queryMesSeleccionado(),
      departamento: String(idDepartamento),
      ...(estado ? { estado } : {}),
    },
  });
}

function irABandejaConTecnicoYEstado(idTecnico: number, estado?: EstadoTicket): void {
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      ...queryMesSeleccionado(),
      tecnico: String(idTecnico),
      ...(estado ? { estado } : {}),
    },
  });
}

function irABandejaConPrioridadYEstado(prioridad: string, estado?: EstadoTicket): void {
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      ...queryMesSeleccionado(),
      prioridad,
      ...(estado ? { estado } : {}),
    },
  });
}

function irABandejaConTexto(texto: string, estado?: EstadoTicket): void {
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      ...queryMesSeleccionado(),
      busqueda: texto,
      ...(estado ? { estado } : {}),
    },
  });
}

function clavePeriodoActual(): string {
  return `${rol.value ?? ''}_${anioSeleccionado.value}_${mesSeleccionado.value}`;
}

function estaEnPestanaPares(): boolean {
  if (rol.value === 'TECNICO') return false;
  if (rol.value === 'GERENTE_AREA') return tabGerenteArea.value === 'pares';
  return tabActiva.value === 'pares';
}

async function cargarComparativaParesSiAplica(forzar = false): Promise<void> {
  if (!authStore.isAuthenticated || !estaEnPestanaPares()) return;
  const clave = clavePeriodoActual();
  if (!forzar && periodoParesCargado.value === clave) return;

  if (abortParesController) {
    abortParesController.abort();
  }
  const controller = new AbortController();
  abortParesController = controller;
  const seq = ++secuenciaPares;

  cargandoPares.value = true;
  try {
    const rango = calcularRangoMesCalendario(anioSeleccionado.value, mesSeleccionado.value);
    const resp = await ticketStore.cargarDashboardResumen(
      {
        fecha_desde: rango.desde,
        fecha_hasta: rango.hasta,
        incluir_pares: true,
      },
      controller.signal,
    );
    if (seq !== secuenciaPares) return;
    comparativaParesRaw.value = resp.comparativa_pares ?? [];
    periodoParesCargado.value = clave;
  } catch (err: unknown) {
    if (esPeticionCancelada(err) || seq !== secuenciaPares) return;
    comparativaParesRaw.value = [];
  } finally {
    if (seq === secuenciaPares) {
      cargandoPares.value = false;
      if (abortParesController === controller) {
        abortParesController = null;
      }
    }
  }
}

async function recargarDatos(): Promise<void> {
  if (!authStore.isAuthenticated) return;

  if (abortDashboardController) {
    abortDashboardController.abort();
  }
  const controller = new AbortController();
  abortDashboardController = controller;
  const seq = ++secuenciaDashboard;

  cargandoMetricas.value = true;
  errorCargaLocal.value = null;

  const rango = calcularRangoMesCalendario(anioSeleccionado.value, mesSeleccionado.value);
  const queryFechas = {
    fecha_desde: rango.desde,
    fecha_hasta: rango.hasta,
  };
  const incluirParesAhora = estaEnPestanaPares();
  const clavePeriodo = clavePeriodoActual();

  // 🛡️ [C2 - ESCALABILIDAD] Cero descargas sin paginar:
  // - /tickets/metricas sin detalle (< 20 KB)
  // - /tickets/dashboard-resumen agregado (~5 KB; +pares ~12 KB bajo demanda)
  // - /tickets/tecnicos?incluir_carga=true (~3-8 KB)
  // - Top 6 accionables vía GET /tickets paginado (limit=6, ~8 KB c/u)
  const tareas: Promise<unknown>[] = [
    configuracionesStore.cargarOperativas(),
    departmentsStore.cargarDepartamentos().catch(() => undefined),
    ticketStore
      .cargarMetricas(queryFechas, controller.signal)
      .then((resp) => {
        if (seq !== secuenciaDashboard) return;
        resumenMetricas.value = resp.resumen;
      })
      .catch((err: unknown) => {
        if (esPeticionCancelada(err) || seq !== secuenciaDashboard) return;
        resumenMetricas.value = RESUMEN_METRICAS_VACIO;
      }),
    ticketStore
      .cargarDashboardResumen(
        { ...queryFechas, ...(incluirParesAhora ? { incluir_pares: true } : {}) },
        controller.signal,
      )
      .then((resp) => {
        if (seq !== secuenciaDashboard) return;
        dashboardResumen.value = resp;
        if (incluirParesAhora) {
          comparativaParesRaw.value = resp.comparativa_pares ?? [];
          periodoParesCargado.value = clavePeriodo;
        } else {
          comparativaParesRaw.value = [];
          periodoParesCargado.value = null;
        }
      })
      .catch((err: unknown) => {
        if (esPeticionCancelada(err) || seq !== secuenciaDashboard) return;
        errorCargaLocal.value =
          err instanceof Error ? err.message : 'No fue posible cargar el tablero operativo.';
        dashboardResumen.value = DASHBOARD_RESUMEN_VACIO;
      }),
  ];

  if (rol.value === 'TECNICO') {
    tareas.push(
      ticketStore
        .consultarTicketsPaginados(
          {
            ...queryFechas,
            estados: [...ESTADOS_ACTIVOS_TECNICO],
            page: 1,
            limit: 6,
          },
          controller.signal,
        )
        .then((resp) => {
          if (seq !== secuenciaDashboard) return;
          misTicketsActivosTecnico.value = resp.data;
          totalMisTicketsActivos.value = resp.pagination.total;
        })
        .catch(() => undefined),
    );
  } else {
    if (rol.value && ['ADMINISTRADOR', 'MESA_TECNICA', 'DIRECTOR', 'GERENTE_AREA'].includes(rol.value)) {
      tareas.push(
        ticketStore
          .cargarTecnicosConCarga(undefined, controller.signal)
          .then((lista) => {
            if (seq !== secuenciaDashboard) return;
            tecnicosConCarga.value = lista;
          })
          .catch(() => undefined),
      );
    }

    if (rol.value !== 'DIRECTOR') {
      tareas.push(
        ticketStore
          .consultarTicketsPaginados(
            { ...queryFechas, estado: 'Abierto', page: 1, limit: 6 },
            controller.signal,
          )
          .then((resp) => {
            if (seq !== secuenciaDashboard) return;
            listaPorAsignar.value = resp.data;
            totalPorAsignar.value = resp.pagination.total;
          })
          .catch(() => undefined),
      );
    }

    if (rol.value !== 'DIRECTOR' && rol.value !== 'GERENTE_AREA') {
      tareas.push(
        ticketStore
          .consultarTicketsPaginados(
            { ...queryFechas, estado: 'Resuelto - Por Verificar', page: 1, limit: 6 },
            controller.signal,
          )
          .then((resp) => {
            if (seq !== secuenciaDashboard) return;
            listaPorVerificar.value = resp.data;
            totalPorVerificar.value = resp.pagination.total;
          })
          .catch(() => undefined),
      );
    }

    tareas.push(
      ticketStore
        .consultarTicketsPaginados(
          { ...queryFechas, estado: 'En Espera', page: 1, limit: 6 },
          controller.signal,
        )
        .then((resp) => {
          if (seq !== secuenciaDashboard) return;
          listaEnEspera.value = resp.data;
          totalEnEspera.value = resp.pagination.total;
        })
        .catch(() => undefined),
    );
  }

  try {
    await Promise.all(tareas);
  } finally {
    if (seq === secuenciaDashboard) {
      cargandoMetricas.value = false;
      if (abortDashboardController === controller) {
        abortDashboardController = null;
      }
    }
  }
}

watch([tabActiva, tabGerenteArea], () => {
  if (estaEnPestanaPares()) {
    void cargarComparativaParesSiAplica();
  }
});

watch(
  () => authStore.role,
  (nuevoRol) => {
    if (!authStore.isAuthenticated) return;
    kpiSeleccionadoIdx.value = 0;
    if (nuevoRol === 'DIRECTOR' && tabActiva.value === 'suplencia') {
      tabActiva.value = 'matriz';
    }
    void recargarDatos();
  },
);

onMounted(() => {
  void recargarDatos();
});

onBeforeUnmount(() => {
  if (abortDashboardController) {
    abortDashboardController.abort();
    abortDashboardController = null;
  }
  if (abortParesController) {
    abortParesController.abort();
    abortParesController = null;
  }
});
</script>

<style scoped lang="scss">
.dashboard-page {
  max-width: 1400px;
  margin: 0 auto;
}

.dashboard-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.min-w-0 {
  min-width: 0;
}

// 🛡️ [FASE 3.6 - DASHBOARD HÍBRIDO A] Tarjeta única: Selector mensual + 4 tarjetas KPI con semáforo y sparklines SVG
.corte-mensual-shell {
  padding: 12px 14px;
  display: flex;
  align-items: stretch;
  gap: 14px;
  flex-wrap: wrap;
}

.corte-selector-zone {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  flex-shrink: 0;
}

.corte-selector-label {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.corte-divider {
  width: 1px;
  align-self: stretch;
  background: var(--border-subtle);
}

.corte-cards-grid {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(215px, 1fr));
  gap: 10px;
}

@media (min-width: 1440px) {
  .corte-cards-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 1439px) {
  .corte-divider {
    display: none;
  }

  .corte-cards-grid {
    grid-template-columns: repeat(2, minmax(215px, 1fr));
    width: 100%;
    flex-basis: 100%;
  }
}

@media (max-width: 959px) {
  .corte-cards-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 599px) {
  .corte-cards-grid {
    grid-template-columns: 1fr;
  }
}

.calidad-badge {
  display: inline-flex;
  align-items: center;
  font-size: 0.74rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;

  &--ok {
    background: var(--success-soft);
    color: var(--st-verificar);
  }

  &--bad {
    background: var(--danger-soft);
    color: var(--st-abierto);
  }
}

.role-hint {
  font-size: 0.78rem;
  color: var(--text-muted);
}

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;

  @media (min-width: 640px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (min-width: 1120px) {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}

.kpi-box {
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 12px 13px;
  box-shadow: none;
  cursor: pointer;
  transition:
    border-color var(--transition-ui),
    background-color var(--transition-ui);

  &:hover {
    border-color: var(--border-strong);
  }

  &--active {
    border-color: var(--brand-ink);
    background: var(--surface-subtle);
  }

  &__label {
    font-size: 0.73rem;
    font-weight: 600;
    color: var(--text-muted);
  }

  &__dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    flex-shrink: 0;
  }

  &__val {
    font-size: 1.32rem;
    font-weight: 700;
    letter-spacing: -0.025em;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  &__pill {
    font-size: 0.67rem;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 999px;
    white-space: nowrap;
  }
}

.view-tabs-bar {
  border-bottom: 1px solid var(--border-subtle);
}

.view-tab-btn {
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 9px 14px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition:
    color var(--transition-ui),
    border-color var(--transition-ui);

  &:hover {
    color: var(--text-primary);
  }

  &--active {
    color: var(--brand-ink);
    border-bottom-color: var(--brand-ink);
  }
}

@media (max-width: 639px) {
  .view-tabs-bar {
    overflow-x: auto;
    overflow-y: hidden;
    flex-wrap: nowrap;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    > div {
      flex-wrap: nowrap;
      flex-shrink: 0;
    }
  }

  .view-tab-btn {
    white-space: nowrap;
    flex-shrink: 0;
  }
}

.panel-card {
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  box-shadow: none;
  overflow: hidden;

  &__header {
    padding: 13px 16px;
    border-bottom: 1px solid var(--border-subtle);
  }

  &__title {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  &__hint {
    font-size: 0.75rem;
    color: var(--text-muted);
  }
}

.table-fixed-wrap {
  overflow-x: hidden;
}

.matriz-table {
  table-layout: fixed;
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
  text-align: left;

  thead tr {
    border-bottom: 1px solid var(--border-subtle);
    background: var(--surface-subtle);
    color: var(--text-muted);
  }

  th {
    padding: 10px 5px;
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  th:first-child,
  td:first-child {
    padding-left: 12px;
  }

  th:last-child,
  td:last-child {
    padding-right: 12px;
  }

  td {
    padding: 10px 5px;
    vertical-align: middle;
  }
}

.celda-wrap {
  white-space: normal;
  word-break: break-word;
  line-height: 1.35;
}

.shrink-0 {
  flex-shrink: 0;
}

.mobile-matriz-card {
  background: var(--surface-bg);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
}

// 🛡️ [UI COMPARATIVA PARES] Tabla agrupada por Servicio con mini-barra de referencia (100% variables de app.scss)
.pares-table {
  th:first-child,
  td:first-child {
    padding-left: 16px;
  }

  th:last-child,
  td:last-child {
    padding-right: 16px;
  }
}

.pares-group-row {
  td {
    background: var(--surface-subtle);
    padding: 9px 16px;
    border-bottom: 1px solid var(--border-subtle);
  }

  &--sep td {
    border-top: 1px solid var(--border-strong);
  }
}

.pares-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 14px;
}

.pares-group-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.pares-area-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  color: var(--text-muted);
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}

.pares-group-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.pares-tech-row {
  border-bottom: 1px solid var(--border-subtle);
  transition: background-color var(--transition-ui);

  &:hover {
    background: var(--surface-hover);
  }

  &--last {
    border-bottom: none;
  }
}

.pares-tech-cell {
  padding-left: 28px !important;
}

.pares-tech-name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
}

.pares-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;

  &--ok {
    background: var(--success);
  }

  &--warn {
    background: var(--warning);
  }

  &--bad {
    background: var(--danger);
  }

  &--info {
    background: var(--info);
  }
}

.pares-bar-track {
  position: relative;
  height: 6px;
  width: 100%;
  border-radius: 999px;
  background: var(--surface-subtle);
}

.pares-bar-fill {
  height: 100%;
  border-radius: 999px;
  opacity: 0.88;

  &--ok {
    background: var(--success);
  }

  &--warn {
    background: var(--warning);
  }

  &--bad {
    background: var(--danger);
  }

  &--info {
    background: var(--info);
  }
}

.pares-bar-ref {
  position: absolute;
  top: -3px;
  bottom: -3px;
  width: 2px;
  border-radius: 2px;
  background: var(--text-muted);
}

.pares-mobile-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pares-mobile-card {
  background: var(--surface-bg);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  overflow: hidden;

  &__head {
    padding: 10px 12px;
    background: var(--surface-subtle);
    border-bottom: 1px solid var(--border-subtle);
  }

  &__row {
    padding: 10px 12px;
    border-bottom: 1px solid var(--border-subtle);

    &:last-child {
      border-bottom: none;
    }
  }
}

.matriz-row {
  border-bottom: 1px solid var(--border-subtle);
  cursor: pointer;
  transition: background-color var(--transition-ui);

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: var(--surface-hover);
  }
}

.cell-pill {
  display: inline-block;
  min-width: 24px;
  padding: 2px 8px;
  border-radius: 6px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;

  &--total {
    background: var(--surface-subtle);
    color: var(--st-total);
  }

  &--abierto {
    background: var(--danger-soft);
    color: var(--st-abierto);
  }

  &--asignado {
    background: rgba(3, 105, 161, 0.12);
    color: var(--st-asignado);
  }

  &--progreso {
    background: var(--brand-primary-soft);
    color: var(--st-progreso);
  }

  &--espera {
    background: var(--warning-soft);
    color: var(--st-espera);
  }

  &--verificar {
    background: var(--success-soft);
    color: var(--st-verificar);
  }

  &--reabierto {
    background: rgba(109, 40, 217, 0.12);
    color: var(--st-reabierto);
  }

  &--cerrado {
    background: var(--surface-subtle);
    color: var(--st-cerrado);
  }

  &--no-resuelto {
    background: rgba(194, 65, 12, 0.12);
    color: var(--st-no-resuelto);
  }

  &--cancelado {
    background: rgba(100, 116, 139, 0.13);
    color: var(--st-cancelado);
  }

  &--zero {
    color: var(--text-muted);
    font-weight: 500;
  }

  &--clickable {
    cursor: pointer;
    transition:
      transform var(--transition-ui),
      filter var(--transition-ui);

    &:hover {
      filter: brightness(1.08);
      transform: translateY(-1px);
    }
  }
}

.grid-two-cols {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;

  @media (min-width: 768px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.panel-subhead {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-bottom: 12px;
}

.action-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.section-heading {
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  &--red {
    color: var(--st-abierto);
  }

  &--green {
    color: var(--st-verificar);
  }

  &--amber {
    color: var(--st-espera);
  }

  &--teal {
    color: var(--st-progreso);
  }
}

.count-pill {
  font-size: 0.74rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  flex-shrink: 0;

  &--red {
    background: var(--danger-soft);
    color: var(--st-abierto);
  }

  &--green {
    background: var(--success-soft);
    color: var(--st-verificar);
  }

  &--teal {
    background: var(--brand-primary-soft);
    color: var(--st-progreso);
  }
}

.action-row {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--surface-bg);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  &__info {
    flex: 1 1 160px;
    min-width: 0;
  }

  &__chips {
    flex-wrap: wrap;
  }

  &__title {
    font-size: 0.82rem;
    color: var(--text-primary);
  }

  &__sub {
    font-size: 0.76rem;
    color: var(--text-muted);
    margin-top: 2px;
  }
}

.cta-btn {
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 0.76rem;
  font-weight: 600;
  color: #ffffff;
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity var(--transition-ui);

  &:hover {
    opacity: 0.9;
  }

  &--teal {
    background: var(--brand-primary);
    border-color: var(--brand-primary-border);
    color: var(--brand-on-primary);
  }

  &--green {
    background: var(--positive, #15803D);
  }

  &--amber {
    background: #B45309;
  }
}

.tech-row {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--surface-bg);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;

  &__left {
    min-width: 0;
    flex: 1;
  }

  &__name {
    font-size: 0.84rem;
    color: var(--text-primary);
  }

  &__desc {
    font-size: 0.76rem;
    color: var(--text-muted);
    margin-top: 2px;
  }

  &__right {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    flex-shrink: 0;
    max-width: 100%;
  }

  &__stats {
    font-size: 0.76rem;
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }
}

.tech-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.74rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  white-space: nowrap;

  &--green {
    background: var(--brand-primary-soft);
    color: var(--st-progreso);
  }

  &--amber {
    background: var(--warning-soft);
    color: var(--st-espera);
  }

  &--blue {
    background: rgba(3, 105, 161, 0.12);
    color: var(--st-asignado);
  }
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-muted);
}

.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
}

.demand-bar-track {
  width: 100%;
  height: 7px;
  border-radius: 999px;
  background: var(--surface-subtle);
  overflow: hidden;
}

.demand-bar-fill {
  height: 100%;
  border-radius: 999px;
}

.pause-row {
  padding: 9px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--surface-bg);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.78rem;

  &__text {
    color: var(--text-primary);
    flex: 1;
    min-width: 0;
  }

  &__tag {
    color: var(--st-espera);
    font-weight: 600;
    flex-shrink: 0;
    max-width: 100%;
  }
}

@media (max-width: 900px) {
  .pause-row {
    flex-wrap: wrap;
    align-items: flex-start;
    row-gap: 4px;

    &__text {
      flex: 1 1 100%;
    }

    &__tag {
      flex-shrink: 1;
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }
}

@media (max-width: 599px) {
  .action-row {
    flex-direction: column;
    align-items: stretch;

    &__info {
      flex: 0 1 auto;
      width: 100%;
    }
  }

  .cta-btn {
    width: 100%;
    text-align: center;
  }
}

.empty-row {
  padding: 18px;
  border-radius: 8px;
  border: 1px dashed var(--border-subtle);
  background: var(--surface-bg);
  text-align: center;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.text-teal {
  color: var(--brand-ink);
}
.text-red {
  color: var(--st-abierto);
  font-weight: 600;
}
.text-amber {
  color: var(--st-espera);
  font-weight: 600;
}
.font-semibold {
  font-weight: 600;
}
.font-medium {
  font-weight: 500;
}
.font-bold {
  font-weight: 700;
}
.tabular-nums {
  font-variant-numeric: tabular-nums;
}
</style>
