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
            :class="tasaReaperturaPct < metaEfectivaReaperturaPct ? 'calidad-badge--ok' : 'calidad-badge--bad'"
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

    <!-- 🛡️ [FASE 3.6 - DASHBOARD HÍBRIDO A] Selector mensual SQL (1 mes) + tarjetas ejecutivas con sparklines -->
    <q-card
      flat
      bordered
      class="modern-card corte-mensual-shell q-mb-md"
      :class="{
        'corte-mensual-shell--tecnico': rol === 'TECNICO' || rol === 'GERENTE_AREA',
      }"
    >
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

      <div v-if="rol !== 'TECNICO' && rol !== 'GERENTE_AREA'" class="corte-divider" aria-hidden="true" />

      <div v-if="rol === 'TECNICO'" class="corte-cards-grid corte-cards-grid--tecnico">
        <KpiSlaCard
          titulo="Alcance del Corte"
          :valor="String(totalPropiosEvaluablesTecnico)"
          :subtitulo="`Propios evaluables · ${rangoMesCorto}`"
          estado="neutral"
          sparkline-ancho-completo
          :serie="serieVolumenOperativoDiaria"
        />

        <KpiSlaCard
          titulo="Tiempo de Toma"
          :valor="valorTiempoTomaTecnico"
          :subtitulo="subtituloTiempoTomaTecnico"
          :pildora="`Meta ≤ ${tiempoTomaTecnico.meta_minutos} min`"
          :estado="estadoTiempoTomaTecnico"
          :serie="serieTiempoTomaDiaria"
        />

        <KpiSlaCard
          titulo="SLA Resolución"
          :valor="valorSlaResolucionTecnico"
          :subtitulo="subtituloSlaResolucionTecnico"
          pildora="Meta ≥ 90%"
          :estado="estadoSlaResolucionTecnico"
          :serie="serieSlaResolucionTecnico"
        />

        <KpiSlaCard
          titulo="Pausa Justificada"
          :valor="formatearDuracionLegible(pausaJustificadaTecnico.promedio_minutos)"
          :subtitulo="`Desc.: ${formatearDuracionLegible(pausaJustificadaTecnico.total_minutos_descontados)} · ${pausaJustificadaTecnico.tickets_con_pausa} casos · ${pausaJustificadaTecnico.en_espera} en espera`"
          :estado="estadoPausaJustificadaTecnico"
          :serie="seriePausaTecnicoDiaria"
          sparkline-tipo="step"
          sparkline-ancho-completo
        />

        <KpiSlaCard
          titulo="Resueltos y Apoyo"
          :valor="`${resueltosPropiosTecnico}/${totalPropiosEvaluablesTecnico}`"
          valor-sufijo="resueltos"
          :subtitulo="`Apoyos: ${apoyosTecnico.total} (${formatearMinutos(apoyosTecnico.minutos_totales)})`"
          estado="neutral"
          sparkline-ancho-completo
          :serie="serieResueltosOperativosDiaria"
        >
          <q-tooltip :delay="250" anchor="top middle" self="bottom middle" :offset="[0, 6]">
            Cerrados + Por Verificar sobre tickets propios
          </q-tooltip>
        </KpiSlaCard>
      </div>

      <div v-else-if="rol === 'GERENTE_AREA'" class="corte-cards-grid corte-cards-grid--tecnico">
        <KpiSlaCard
          titulo="Alcance del Corte"
          :valor="String(conteoEstados.total)"
          :subtitulo="`${evaluablesArea} evaluables · ${conteoEstados.cancelado} cancelados · ${rangoMesCorto}`"
          estado="neutral"
          sparkline-ancho-completo
          :serie="serieVolumenAreaDiaria"
        />

        <KpiSlaCard
          titulo="SLA Asignación"
          :valor="`${slaAsignacionArea.porcentaje}%`"
          :subtitulo="`Prom. ${formatearMinutos(slaAsignacionArea.promedio_minutos)} · Base: ${slaAsignacionArea.evaluables} evaluables`"
          pildora="Meta ≥ 90%"
          :estado="estadoSlaAsignacionArea"
          :serie="serieSlaAsignacionArea"
        />

        <KpiSlaCard
          titulo="SLA Resolución"
          :valor="`${slaResolucionArea.porcentaje}%`"
          :subtitulo="`Prom. efectivo: ${formatearMinutos(slaResolucionArea.promedio_minutos)} · Base: ${slaResolucionArea.evaluables} evaluables`"
          pildora="Meta ≥ 90%"
          :estado="estadoSlaResolucionArea"
          :serie="serieSlaResolucionArea"
        />

        <KpiSlaCard
          titulo="Pausa Justificada"
          :valor="formatearMinutos(pausaJustificadaArea.promedio_minutos)"
          :subtitulo="`Desc.: ${formatearMinutos(pausaJustificadaArea.total_minutos_descontados)} · ${pausaJustificadaArea.tickets_con_pausa} casos · ${pausaJustificadaArea.en_espera} en espera`"
          :estado="estadoPausaJustificadaArea"
          :serie="seriePausaAreaDiaria"
          sparkline-tipo="step"
          sparkline-ancho-completo
        />

        <KpiSlaCard
          titulo="Resueltos y Cobertura"
          :valor="`${resueltosCoberturaArea.resueltos}/${resueltosCoberturaArea.evaluables}`"
          valor-sufijo="resueltos"
          :subtitulo="`Suplencias N1: ${resueltosCoberturaArea.suplencias_n1} · Apoyos: ${resueltosCoberturaArea.apoyos_total}`"
          estado="neutral"
          sparkline-ancho-completo
          :serie="serieResueltosCoberturaArea"
        >
          <q-tooltip :delay="250" anchor="top middle" self="bottom middle" :offset="[0, 6]">
            Equivale a Cerrados + Por Verificar sobre evaluables del área · Horas de apoyo del equipo:
            {{ formatearMinutos(resueltosCoberturaArea.apoyos_minutos_totales) }}
          </q-tooltip>
        </KpiSlaCard>
      </div>

      <div v-else class="corte-cards-grid">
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

    <!-- Cintillo discreto de participación total del corte (perfil TECNICO) / volumen bruto (GERENTE_AREA) -->
    <div v-if="rol === 'TECNICO'" class="tecnico-participacion-banner q-mb-sm">
      <q-icon name="groups" size="15px" class="tecnico-participacion-banner__icon" />
      <span class="tabular-nums">
        Resumen del corte:
        <strong class="text-ink">{{ totalPropiosEvaluablesTecnico }}</strong>
        {{ totalPropiosEvaluablesTecnico === 1 ? 'propio evaluable' : 'propios evaluables' }} ·
        <strong class="text-ink">{{ apoyosTecnico.total }}</strong>
        {{ apoyosTecnico.total === 1 ? 'apoyo registrado' : 'apoyos registrados' }}
        (Participación total en cola:
        <strong class="text-ink"
          >{{ participacionTotalTecnico }}
          {{ participacionTotalTecnico === 1 ? 'ticket' : 'tickets' }}</strong
        >)
      </span>
    </div>
    <div v-else-if="rol === 'GERENTE_AREA'" class="tecnico-participacion-banner q-mb-sm">
      <q-icon name="domain" size="15px" class="tecnico-participacion-banner__icon" />
      <span class="tabular-nums">
        Volumen bruto del área:
        <strong class="text-ink">{{ conteoEstados.total }} tickets</strong>
        ({{ evaluablesArea }} evaluables + {{ conteoEstados.cancelado }} cancelados)
      </span>
    </div>

    <!-- Franja de KPIs con color específico e inconfundible por cada estado -->
    <div class="kpi-strip q-mb-md" :class="{ 'kpi-strip--tecnico': rol === 'TECNICO' }">
      <div
        v-for="(kpi, idx) in tarjetasKpi"
        :key="kpi.id"
        class="kpi-box"
        :class="[kpi.claseColor, kpi.claseSpan, { 'kpi-box--active': kpiSeleccionadoIdx === idx }]"
        @click="alClickKpi(idx, kpi.estadoFiltro, kpi.participacionFiltro)"
      >
        <div class="row items-center justify-between no-wrap">
          <span class="kpi-box__label ellipsis">{{ kpi.titulo }}</span>
          <span class="kpi-box__dot" :style="{ backgroundColor: kpi.color }" />
        </div>
        <div class="row items-baseline justify-between q-mt-xs">
          <span class="kpi-box__val" :style="{ color: kpi.color }">{{ kpi.valor }}</span>
          <span class="kpi-box__pill" :class="kpi.clasePill">{{ kpi.subtitulo }}</span>
        </div>
        <div v-if="kpi.microSubtitulo" class="kpi-box__micro tabular-nums">
          {{ kpi.microSubtitulo }}
        </div>
      </div>
    </div>

    <!-- ====================================================================== -->
    <!-- ROL 1: TÉCNICO (Vista exclusiva de trabajo técnico personal)           -->
    <!-- ====================================================================== -->
    <template v-if="rol === 'TECNICO'">
      <div class="grid-two-cols grid-two-cols--area">
        <!-- Panel Izquierdo: Mis Tickets por Prioridad SLA con colores por estado -->
        <div class="panel-card">
          <div class="panel-card__header row items-center justify-between q-gutter-xs">
            <span class="panel-card__title">
              MIS TICKETS POR PRIORIDAD SLA (ORDEN SUGERIDO DE ATENCIÓN)
            </span>
            <span class="panel-card__hint">Titular por estado · Apoyos en columna aparte</span>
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
                <div class="row items-center q-gutter-xs tabular-nums">
                  <strong class="text-ink">Total: {{ p.total }}</strong>
                  <span
                    class="cell-pill"
                    :class="p.apoyos > 0 ? 'cell-pill--apoyo cell-pill--clickable' : 'cell-pill--zero'"
                    :title="
                      p.apoyos > 0
                        ? `Ver apoyos con prioridad ${p.prioridad}`
                        : `Sin apoyos con prioridad ${p.prioridad}`
                    "
                    @click.stop="p.apoyos > 0 && irABandejaConApoyosYPrioridad(p.prioridad)"
                  >
                    Apoyos: {{ p.apoyos > 0 ? `+${p.apoyos}` : '0' }}
                  </span>
                </div>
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
                <span
                  class="cell-pill cell-pill--clickable"
                  :class="p.no_resueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'"
                  @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'No Resuelto')"
                >No Res: {{ p.no_resueltos }}</span>
              </div>
            </div>

            <div class="mobile-matriz-card mobile-matriz-card--total">
              <div class="row items-center justify-between q-mb-xs">
                <strong class="text-ink text-uppercase" style="font-size: 0.72rem; letter-spacing: 0.04em">
                  TOTAL GENERAL
                </strong>
                <div class="row items-center q-gutter-xs tabular-nums">
                  <strong class="text-ink">Total: {{ totalesPrioridadTecnico.total }}</strong>
                  <span
                    class="cell-pill"
                    :class="
                      totalesPrioridadTecnico.apoyos > 0
                        ? 'cell-pill--apoyo cell-pill--clickable'
                        : 'cell-pill--zero'
                    "
                    @click.stop="
                      totalesPrioridadTecnico.apoyos > 0 && irABandejaConApoyosYPrioridad()
                    "
                  >
                    Apoyos:
                    {{
                      totalesPrioridadTecnico.apoyos > 0
                        ? `+${totalesPrioridadTecnico.apoyos}`
                        : '0'
                    }}
                  </span>
                </div>
              </div>
              <div class="row q-gutter-xs text-caption tabular-nums">
                <span class="cell-pill" :class="totalesPrioridadTecnico.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'">
                  Asig: {{ totalesPrioridadTecnico.asignados }}
                </span>
                <span class="cell-pill" :class="totalesPrioridadTecnico.en_progreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'">
                  Prog: {{ totalesPrioridadTecnico.en_progreso }}
                </span>
                <span class="cell-pill" :class="totalesPrioridadTecnico.en_espera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'">
                  Esp: {{ totalesPrioridadTecnico.en_espera }}
                </span>
                <span class="cell-pill" :class="totalesPrioridadTecnico.por_verificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'">
                  Verif: {{ totalesPrioridadTecnico.por_verificar }}
                </span>
                <span class="cell-pill" :class="totalesPrioridadTecnico.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'">
                  Reab: {{ totalesPrioridadTecnico.reabiertos }}
                </span>
                <span class="cell-pill" :class="totalesPrioridadTecnico.cerrados > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'">
                  Cerr: {{ totalesPrioridadTecnico.cerrados }}
                </span>
                <span class="cell-pill" :class="totalesPrioridadTecnico.no_resueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'">
                  No Res: {{ totalesPrioridadTecnico.no_resueltos }}
                </span>
              </div>
            </div>
          </div>

          <div v-else class="table-fixed-wrap">
            <table class="matriz-table matriz-table--tecnico">
              <thead>
                <tr>
                  <th style="width: 22%">Prioridad</th>
                  <th style="width: 8%" class="text-center" title="Asignados">Asig.</th>
                  <th style="width: 8%" class="text-center" title="En Progreso">Prog.</th>
                  <th style="width: 8%" class="text-center" title="En Espera">Esp.</th>
                  <th style="width: 8%" class="text-center" title="Por Verificar">Verif.</th>
                  <th style="width: 8%" class="text-center" title="Reabiertos">Reab.</th>
                  <th style="width: 8.5%" class="text-center" title="Cerrados">Cerr.</th>
                  <th style="width: 9.5%" class="text-center" title="No Resueltos">No Res.</th>
                  <th style="width: 9.5%" class="text-center" title="Tickets propios (titular)">Total</th>
                  <th style="width: 10.5%" class="text-center" title="Participaciones como apoyo">Apoyos</th>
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
                      :title="`Ver Asignados propios con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Asignado')"
                    >
                      {{ p.asignados }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.en_progreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'"
                      :title="`Ver En Progreso propios con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'En Progreso')"
                    >
                      {{ p.en_progreso }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.en_espera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'"
                      :title="`Ver En Espera propios con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'En Espera')"
                    >
                      {{ p.en_espera }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.por_verificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'"
                      :title="`Ver Por Verificar propios con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Resuelto - Por Verificar')"
                    >
                      {{ p.por_verificar }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'"
                      :title="`Ver Reabiertos propios con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Reabierto')"
                    >
                      {{ p.reabiertos }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.cerrados > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'"
                      :title="`Ver Cerrados propios con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'Cerrado')"
                    >
                      {{ p.cerrados }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span
                      class="cell-pill cell-pill--clickable"
                      :class="p.no_resueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'"
                      :title="`Ver No Resueltos propios con prioridad ${p.prioridad}`"
                      @click.stop="irABandejaConPrioridadYEstado(p.prioridad, 'No Resuelto')"
                    >
                      {{ p.no_resueltos }}
                    </span>
                  </td>
                  <td class="text-center font-bold text-ink tabular-nums">{{ p.total }}</td>
                  <td class="text-center">
                    <span
                      class="cell-pill tabular-nums"
                      :class="
                        p.apoyos > 0 ? 'cell-pill--apoyo cell-pill--clickable' : 'cell-pill--zero'
                      "
                      :title="
                        p.apoyos > 0
                          ? `Ver ${p.apoyos} ${p.apoyos === 1 ? 'apoyo' : 'apoyos'} con prioridad ${p.prioridad}`
                          : `Sin apoyos con prioridad ${p.prioridad}`
                      "
                      @click.stop="p.apoyos > 0 && irABandejaConApoyosYPrioridad(p.prioridad)"
                    >
                      {{ p.apoyos > 0 ? `+${p.apoyos}` : '0' }}
                    </span>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="matriz-tfoot-row">
                  <td class="font-bold text-ink matriz-total-label">TOTAL GENERAL</td>
                  <td class="text-center font-bold tabular-nums">
                    <span class="cell-pill" :class="totalesPrioridadTecnico.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'">
                      {{ totalesPrioridadTecnico.asignados }}
                    </span>
                  </td>
                  <td class="text-center font-bold tabular-nums">
                    <span class="cell-pill" :class="totalesPrioridadTecnico.en_progreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'">
                      {{ totalesPrioridadTecnico.en_progreso }}
                    </span>
                  </td>
                  <td class="text-center font-bold tabular-nums">
                    <span class="cell-pill" :class="totalesPrioridadTecnico.en_espera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'">
                      {{ totalesPrioridadTecnico.en_espera }}
                    </span>
                  </td>
                  <td class="text-center font-bold tabular-nums">
                    <span class="cell-pill" :class="totalesPrioridadTecnico.por_verificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'">
                      {{ totalesPrioridadTecnico.por_verificar }}
                    </span>
                  </td>
                  <td class="text-center font-bold tabular-nums">
                    <span class="cell-pill" :class="totalesPrioridadTecnico.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'">
                      {{ totalesPrioridadTecnico.reabiertos }}
                    </span>
                  </td>
                  <td class="text-center font-bold tabular-nums">
                    <span class="cell-pill" :class="totalesPrioridadTecnico.cerrados > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'">
                      {{ totalesPrioridadTecnico.cerrados }}
                    </span>
                  </td>
                  <td class="text-center font-bold tabular-nums">
                    <span class="cell-pill" :class="totalesPrioridadTecnico.no_resueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'">
                      {{ totalesPrioridadTecnico.no_resueltos }}
                    </span>
                  </td>
                  <td class="text-center font-bold text-ink tabular-nums">
                    {{ totalesPrioridadTecnico.total }}
                  </td>
                  <td class="text-center font-bold tabular-nums">
                    <span
                      class="cell-pill tabular-nums"
                      :class="
                        totalesPrioridadTecnico.apoyos > 0
                          ? 'cell-pill--apoyo cell-pill--clickable'
                          : 'cell-pill--zero'
                      "
                      :title="
                        totalesPrioridadTecnico.apoyos > 0
                          ? 'Ver todos los tickets en apoyo del corte'
                          : 'Sin apoyos en el corte'
                      "
                      @click="
                        totalesPrioridadTecnico.apoyos > 0 && irABandejaConApoyosYPrioridad()
                      "
                    >
                      {{
                        totalesPrioridadTecnico.apoyos > 0
                          ? `+${totalesPrioridadTecnico.apoyos}`
                          : '0'
                      }}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div class="area-cuadre-footer tabular-nums">
            <q-icon name="info" size="14px" class="area-cuadre-footer__icon" />
            <span>
              <strong class="text-ink">{{ totalesPrioridadTecnico.total }}</strong>
              {{ totalesPrioridadTecnico.total === 1 ? 'propio (titular)' : 'propios (titular)' }} +
              <strong class="text-ink">{{ totalesPrioridadTecnico.apoyos }}</strong>
              {{ totalesPrioridadTecnico.apoyos === 1 ? 'apoyo' : 'apoyos' }} =
              <strong class="text-ink">{{ participacionTotalTecnico }}</strong> participación total en el corte
            </span>
          </div>
        </div>

        <!-- Panel Derecho: Mi Próxima Acción Técnica -->
        <div class="panel-card q-pa-md">
          <div class="panel-subhead panel-subhead--cola-tecnico">
            <span
              class="section-heading section-heading--teal cola-tecnico-title"
              title="MI PRÓXIMA ACCIÓN TÉCNICA (COLA ACTIVA)"
            >
              MI PRÓXIMA ACCIÓN TÉCNICA (COLA ACTIVA)
            </span>
            <div class="cola-tecnico-controls">
              <q-select
                :model-value="filtroEstadoColaTecnico"
                :options="OPCIONES_ESTADO_COLA_TECNICO"
                emit-value
                map-options
                outlined
                dense
                clearable
                options-dense
                hide-bottom-space
                :label="filtroEstadoColaTecnico === null ? 'Todos activos' : 'Estado'"
                aria-label="Filtrar cola activa por estado"
                class="select-toolbar select-estado-cola"
                @update:model-value="
                  (val) => {
                    filtroEstadoColaTecnico = (val as FiltroEstadoColaTecnico | null) ?? null;
                  }
                "
              />
              <span class="count-pill count-pill--teal tabular-nums">
                {{ totalMisTicketsActivos }} en mi bandeja
                <q-tooltip :delay="180">
                  Cola activa del corte: {{ colaActivaPropiosTecnico }}
                  {{ colaActivaPropiosTecnico === 1 ? 'propio' : 'propios' }} ·
                  {{ colaActivaApoyosTecnico }}
                  {{ colaActivaApoyosTecnico === 1 ? 'apoyo' : 'apoyos' }}
                </q-tooltip>
              </span>
            </div>
          </div>

          <div v-if="cargandoColaTecnico && !misTicketsActivosTecnico.length" class="text-center q-pa-lg">
            <q-spinner color="primary" size="24px" />
          </div>

          <div v-else-if="!misTicketsActivosTecnico.length" class="empty-row">
            {{
              filtroEstadoColaTecnico === null
                ? 'No tienes tickets pendientes en tu cola activa en este momento.'
                : `No tienes tickets activos en estado "${filtroEstadoColaTecnico}" en este corte.`
            }}
          </div>

          <div v-else class="action-list" :class="{ 'action-list--loading': cargandoColaTecnico }">
            <div
              v-for="t in misTicketsActivosTecnico"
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

          <!-- Paginación server-side consistente con BaseSolucionesPage / BandejaTicketsPage -->
          <div class="cola-tecnico-footer">
            <div class="row items-center q-gutter-x-xs no-wrap">
              <span class="text-caption muted">Mostrar</span>
              <q-select
                v-model="filasPorPaginaColaTecnico"
                :options="OPCIONES_FILAS_COLA_TECNICO"
                dense
                outlined
                options-dense
                hide-bottom-space
                aria-label="Tickets por página"
                class="select-filas-pagina"
              />
              <span class="text-caption muted">por página</span>
            </div>

            <q-pagination
              v-model="paginaColaTecnico"
              :max="totalPaginasColaTecnico"
              :max-pages="$q.screen.lt.sm ? 3 : 5"
              direction-links
              active-design="unelevated"
              active-color="primary"
              color="grey-7"
              size="sm"
            />

            <span class="text-caption muted tabular-nums">
              {{ textoMostrandoColaTecnico }}
            </span>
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
          <div class="row items-center q-gutter-x-sm q-gutter-y-xs">
            <span class="panel-card__title">
              DISTRIBUCIÓN DE TICKETS POR TÉCNICO DE MI SUB-GERENCIA
            </span>
            <span class="panel-card__hint">
              Conteo por estado sobre tickets titulares; apoyos se acreditan en la columna Apoyos · Clic filtra la bandeja de área
            </span>
          </div>
          <button
            v-if="mostrarToggleSinMovimientoArea"
            type="button"
            class="toggle-sin-movimiento-btn shrink-0"
            @click="mostrarTecnicosSinMovimiento = !mostrarTecnicosSinMovimiento"
          >
            <q-icon
              :name="mostrarTecnicosSinMovimiento ? 'visibility_off' : 'visibility'"
              size="14px"
            />
            <span>
              {{
                mostrarTecnicosSinMovimiento
                  ? `Ocultar sin movimiento (${cantidadSinMovimientoArea})`
                  : `Mostrar sin movimiento (${cantidadSinMovimientoArea})`
              }}
            </span>
          </button>
        </div>

        <div v-if="$q.screen.lt.md" class="q-pa-sm q-gutter-y-sm">
          <div
            v-for="t in plantillaVisibleArea"
            :key="t.id"
            class="mobile-matriz-card cursor-pointer"
            @click="irABandejaConTecnicoYEstado(t.id)"
          >
            <div class="row items-start justify-between q-gutter-xs q-mb-xs">
              <div class="font-semibold text-ink">{{ t.nombre_completo }}</div>
              <span
                class="tech-badge shrink-0"
                :class="claseBadgeEstadoCorte(t.estadoVivoCorte)"
              >
                <span
                  v-if="t.estadoVivoCorte === 'atendiendo' || t.estadoVivoCorte === 'apoyando'"
                  class="chip__dot"
                />
                {{ etiquetaBadgeEstadoCorte(t.estadoVivoCorte) }}
              </span>
            </div>
            <div
              v-if="subtituloEstadoCorte(t)"
              class="text-caption muted q-mb-xs"
            >
              {{ subtituloEstadoCorte(t) }}
            </div>
            <div
              v-if="
                t.estadoVivoCorte !== 'sin_movimiento' &&
                (t.minutosEfectivosTotales > 0 || t.participacionesApoyo > 0)
              "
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
              <span
                class="cell-pill cell-pill--clickable"
                :class="t.noResueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'"
                @click.stop="irABandejaConTecnicoYEstado(t.id, 'No Resuelto')"
              >No Res: {{ t.noResueltos }}</span>
              <span class="cell-pill cell-pill--total">Total: {{ t.totalTitular }}</span>
              <span
                class="cell-pill"
                :class="t.participacionesApoyo > 0 ? 'cell-pill--apoyo' : 'cell-pill--zero'"
              >
                Apoyos: {{ t.participacionesApoyo > 0 ? `+${t.participacionesApoyo}` : '0' }}
                <q-tooltip :delay="180" max-width="340px">
                  {{ tooltipApoyosTecnico(t) }}
                </q-tooltip>
              </span>
            </div>
          </div>

          <div class="mobile-matriz-card mobile-matriz-card--total">
            <div class="row items-center justify-between q-mb-xs">
              <strong class="text-ink text-uppercase" style="font-size: 0.72rem; letter-spacing: 0.04em">
                TOTAL EQUIPO
              </strong>
              <strong class="text-ink tabular-nums">
                Total: {{ totalesEquipoArea.totalTitular }} · {{ textoConteoTecnicosArea }}
              </strong>
            </div>
            <div class="row q-gutter-xs text-caption tabular-nums">
              <span class="cell-pill" :class="totalesEquipoArea.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'">
                Asig: {{ totalesEquipoArea.asignados }}
              </span>
              <span class="cell-pill" :class="totalesEquipoArea.enProgreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'">
                Prog: {{ totalesEquipoArea.enProgreso }}
              </span>
              <span class="cell-pill" :class="totalesEquipoArea.enEspera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'">
                Esp: {{ totalesEquipoArea.enEspera }}
              </span>
              <span class="cell-pill" :class="totalesEquipoArea.porVerificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'">
                Verif: {{ totalesEquipoArea.porVerificar }}
              </span>
              <span class="cell-pill" :class="totalesEquipoArea.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'">
                Reab: {{ totalesEquipoArea.reabiertos }}
              </span>
              <span class="cell-pill" :class="totalesEquipoArea.cerradosSolo > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'">
                Cerr: {{ totalesEquipoArea.cerradosSolo }}
              </span>
              <span class="cell-pill" :class="totalesEquipoArea.noResueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'">
                No Res: {{ totalesEquipoArea.noResueltos }}
              </span>
              <span class="cell-pill" :class="totalesEquipoArea.apoyos > 0 ? 'cell-pill--apoyo' : 'cell-pill--zero'">
                Apoyos: {{ totalesEquipoArea.apoyos > 0 ? `+${totalesEquipoArea.apoyos}` : '0' }}
              </span>
            </div>
          </div>
        </div>

        <div v-else class="table-fixed-wrap">
          <table class="matriz-table matriz-table--area">
            <thead>
              <tr>
                <th style="width: 24%">Técnico Especialista</th>
                <th style="width: 6%" class="text-center" title="Asignados">Asig.</th>
                <th style="width: 6%" class="text-center" title="En Progreso">Prog.</th>
                <th style="width: 6%" class="text-center" title="En Espera">Esp.</th>
                <th style="width: 6%" class="text-center" title="Por Verificar">Verif.</th>
                <th style="width: 6%" class="text-center" title="Reabiertos">Reab.</th>
                <th style="width: 7%" class="text-center" title="Cerrados">Cerr.</th>
                <th style="width: 7%" class="text-center" title="No Resueltos">No Res.</th>
                <th
                  style="width: 7%"
                  class="text-center"
                  title="Conteo por estado sobre tickets titulares; apoyos se acreditan en la columna Apoyos"
                >
                  Total
                  <q-tooltip :delay="180" max-width="300px">
                    Conteo por estado sobre tickets titulares; apoyos se acreditan en la columna Apoyos
                  </q-tooltip>
                </th>
                <th style="width: 8%" class="text-center" title="Participaciones como técnico de apoyo">Apoyos</th>
                <th style="width: 17%" class="text-right">Estado en Vivo</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="t in plantillaVisibleArea"
                :key="t.id"
                class="matriz-row"
                @click="irABandejaConTecnicoYEstado(t.id)"
              >
                <td class="celda-wrap">
                  <div class="font-semibold text-ink">{{ t.nombre_completo }}</div>
                  <div v-if="subtituloEstadoCorte(t)" class="text-caption muted">
                    {{ subtituloEstadoCorte(t) }}
                  </div>
                  <div
                    v-if="
                      t.estadoVivoCorte !== 'sin_movimiento' &&
                      (t.minutosEfectivosTotales > 0 || t.participacionesApoyo > 0)
                    "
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
                <td class="text-center">
                  <span
                    class="cell-pill cell-pill--clickable"
                    :class="t.noResueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'"
                    :title="`Ver No Resueltos de ${t.nombre_completo}`"
                    @click.stop="irABandejaConTecnicoYEstado(t.id, 'No Resuelto')"
                  >
                    {{ t.noResueltos }}
                  </span>
                </td>
                <td class="text-center font-bold text-ink tabular-nums">
                  {{ t.totalTitular }}
                </td>
                <td class="text-center">
                  <span
                    class="cell-pill tabular-nums"
                    :class="t.participacionesApoyo > 0 ? 'cell-pill--apoyo' : 'cell-pill--zero'"
                  >
                    {{ t.participacionesApoyo > 0 ? `+${t.participacionesApoyo}` : '0' }}
                    <q-tooltip :delay="180" max-width="360px">
                      {{ tooltipApoyosTecnico(t) }}
                    </q-tooltip>
                  </span>
                </td>
                <td class="text-right">
                  <span
                    class="tech-badge"
                    :class="claseBadgeEstadoCorte(t.estadoVivoCorte)"
                  >
                    <span
                      v-if="t.estadoVivoCorte === 'atendiendo' || t.estadoVivoCorte === 'apoyando'"
                      class="chip__dot"
                    />
                    {{ etiquetaBadgeEstadoCorte(t.estadoVivoCorte) }}
                  </span>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="matriz-tfoot-row">
                <td class="font-bold text-ink">TOTAL EQUIPO</td>
                <td class="text-center font-bold tabular-nums">
                  <span class="cell-pill" :class="totalesEquipoArea.asignados > 0 ? 'cell-pill--asignado' : 'cell-pill--zero'">
                    {{ totalesEquipoArea.asignados }}
                  </span>
                </td>
                <td class="text-center font-bold tabular-nums">
                  <span class="cell-pill" :class="totalesEquipoArea.enProgreso > 0 ? 'cell-pill--progreso' : 'cell-pill--zero'">
                    {{ totalesEquipoArea.enProgreso }}
                  </span>
                </td>
                <td class="text-center font-bold tabular-nums">
                  <span class="cell-pill" :class="totalesEquipoArea.enEspera > 0 ? 'cell-pill--espera' : 'cell-pill--zero'">
                    {{ totalesEquipoArea.enEspera }}
                  </span>
                </td>
                <td class="text-center font-bold tabular-nums">
                  <span class="cell-pill" :class="totalesEquipoArea.porVerificar > 0 ? 'cell-pill--verificar' : 'cell-pill--zero'">
                    {{ totalesEquipoArea.porVerificar }}
                  </span>
                </td>
                <td class="text-center font-bold tabular-nums">
                  <span class="cell-pill" :class="totalesEquipoArea.reabiertos > 0 ? 'cell-pill--reabierto' : 'cell-pill--zero'">
                    {{ totalesEquipoArea.reabiertos }}
                  </span>
                </td>
                <td class="text-center font-bold tabular-nums">
                  <span class="cell-pill" :class="totalesEquipoArea.cerradosSolo > 0 ? 'cell-pill--cerrado' : 'cell-pill--zero'">
                    {{ totalesEquipoArea.cerradosSolo }}
                  </span>
                </td>
                <td class="text-center font-bold tabular-nums">
                  <span class="cell-pill" :class="totalesEquipoArea.noResueltos > 0 ? 'cell-pill--no-resuelto' : 'cell-pill--zero'">
                    {{ totalesEquipoArea.noResueltos }}
                  </span>
                </td>
                <td class="text-center font-bold text-ink tabular-nums">
                  {{ totalesEquipoArea.totalTitular }}
                </td>
                <td class="text-center font-bold tabular-nums">
                  <span class="cell-pill" :class="totalesEquipoArea.apoyos > 0 ? 'cell-pill--apoyo' : 'cell-pill--zero'">
                    {{ totalesEquipoArea.apoyos > 0 ? `+${totalesEquipoArea.apoyos}` : '0' }}
                    <q-tooltip :delay="200">
                      Total horas de apoyo del equipo: {{ formatearMinutos(resueltosCoberturaArea.apoyos_minutos_totales) }}
                    </q-tooltip>
                  </span>
                </td>
                <td class="text-right text-caption muted tabular-nums">
                  {{ textoConteoTecnicosArea }}
                  <q-tooltip v-if="cantidadSinMovimientoArea > 0" :delay="180">
                    {{ tecnicosConMovimientoArea.length }} con actividad de {{ resumenPlantilla.length }} en plantilla
                  </q-tooltip>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div class="area-cuadre-footer tabular-nums">
          <q-icon name="info" size="14px" class="area-cuadre-footer__icon" />
          <span>
            <strong class="text-ink">{{ totalesEquipoArea.totalTitular }}</strong> asignados a titulares +
            <strong class="text-ink">{{ conteoEstados.abierto }}</strong> sin asignar =
            <strong class="text-ink">{{ evaluablesArea }}</strong> evaluables
            (+ {{ conteoEstados.cancelado }} cancelados = {{ conteoEstados.total }} total área)
          </span>
        </div>
      </div>

      <!-- Pestaña 2 Gerente de Área: Sin asignar + En Espera de su sub-gerencia (paginación server-side) -->
      <div v-else-if="tabGerenteArea === 'pendientes'" class="grid-two-cols grid-two-cols--area">
        <!-- Panel Izquierdo: Pendientes de Asignar -->
        <div class="panel-card q-pa-md">
          <div class="panel-subhead">
            <span class="section-heading section-heading--red">
              PENDIENTES DE ASIGNAR EN MI SUB-GERENCIA
            </span>
            <span class="count-pill count-pill--red tabular-nums">
              {{ totalPendientesArea }} sin técnico
            </span>
          </div>

          <div class="area-tab2-filtros q-mb-sm">
            <q-select
              :model-value="filtroPrioridadPendientesArea"
              :options="OPCIONES_PRIORIDAD_AREA"
              emit-value
              map-options
              outlined
              dense
              clearable
              options-dense
              hide-bottom-space
              :label="filtroPrioridadPendientesArea === null ? 'Todas las prioridades' : 'Prioridad'"
              aria-label="Filtrar pendientes por prioridad"
              class="select-toolbar select-filtro-area"
              @update:model-value="
                (val) => {
                  filtroPrioridadPendientesArea = (val as FiltroPrioridadArea | null) ?? null;
                }
              "
            />
            <q-select
              :model-value="filtroSlaPendientesArea"
              :options="OPCIONES_SLA_PENDIENTES_AREA"
              emit-value
              map-options
              outlined
              dense
              clearable
              options-dense
              hide-bottom-space
              :label="filtroSlaPendientesArea === null ? 'Todos los estados SLA' : 'Estado SLA'"
              aria-label="Filtrar pendientes por estado SLA"
              class="select-toolbar select-filtro-area"
              @update:model-value="
                (val) => {
                  filtroSlaPendientesArea = (val as FiltroSlaPendientesArea | null) ?? null;
                }
              "
            />
          </div>

          <div v-if="cargandoPendientesArea && !pendientesAreaLista.length" class="text-center q-pa-lg">
            <q-spinner color="primary" size="24px" />
          </div>

          <div v-else-if="!pendientesAreaLista.length" class="empty-row">
            {{
              filtroPrioridadPendientesArea === null && filtroSlaPendientesArea === null
                ? 'Todos los tickets de tu sub-gerencia ya tienen técnico asignado.'
                : 'No hay tickets sin asignar que coincidan con los filtros seleccionados.'
            }}
          </div>

          <div v-else class="action-list" :class="{ 'action-list--loading': cargandoPendientesArea }">
            <div
              v-for="item in pendientesAreaLista"
              :key="item.id"
              class="action-row"
            >
              <div class="action-row__info">
                <div class="action-row__title">
                  <strong class="tabular-nums">{{ item.folio }}</strong> ·
                  <span
                    class="tabular-nums"
                    :class="esSlaAsignacionVencidoTicket(item) ? 'text-red' : 'text-amber'"
                  >
                    {{ item.prioridad }} (Meta {{ formatearMetaMinutos(item.tiempo_max_asignacion_minutos) }}
                    · Lleva {{ formatearDuracionLegible(minutosEsperaTicket(item)) }})
                  </span>
                </div>
                <div class="action-row__sub ellipsis">
                  {{ item.catalogo_incidencia }} · Solicitante:
                  {{ item.departamento_solicitante }} ({{ item.solicitante }})
                </div>
              </div>
              <button
                type="button"
                class="cta-btn cta-btn--teal"
                @click="abrirDetalleTicket(item)"
              >
                Asignar Técnico
              </button>
            </div>
          </div>

          <div class="cola-tecnico-footer">
            <div class="row items-center q-gutter-x-xs no-wrap">
              <span class="text-caption muted">Mostrar</span>
              <q-select
                v-model="filasPorPaginaPendientesArea"
                :options="OPCIONES_FILAS_COLA_TECNICO"
                dense
                outlined
                options-dense
                hide-bottom-space
                aria-label="Pendientes por página"
                class="select-filas-pagina"
              />
              <span class="text-caption muted">por página</span>
            </div>

            <q-pagination
              v-model="paginaPendientesArea"
              :max="totalPaginasPendientesArea"
              :max-pages="$q.screen.lt.sm ? 3 : 5"
              direction-links
              active-design="unelevated"
              active-color="primary"
              color="grey-7"
              size="sm"
            />

            <span class="text-caption muted tabular-nums">
              {{ textoMostrandoPendientesArea }}
            </span>
          </div>
        </div>

        <!-- Panel Derecho: Tickets en Pausa (En Espera) -->
        <div class="panel-card q-pa-md">
          <div class="panel-subhead">
            <span class="section-heading section-heading--amber">
              TICKETS DE MI ÁREA EN PAUSA (EN ESPERA)
            </span>
            <span class="count-pill count-pill--amber tabular-nums">
              {{ totalPausadosArea }} pausados
            </span>
          </div>

          <div class="area-tab2-filtros q-mb-sm">
            <q-select
              :model-value="filtroMotivoPausaArea"
              :options="opcionesMotivoPausaArea"
              emit-value
              map-options
              outlined
              dense
              clearable
              options-dense
              hide-bottom-space
              :label="filtroMotivoPausaArea === null ? 'Todos los motivos' : 'Motivo de pausa'"
              aria-label="Filtrar pausados por motivo de pausa"
              class="select-toolbar select-filtro-area select-filtro-area--wide"
              @update:model-value="
                (val) => {
                  filtroMotivoPausaArea = (val as string | null) ?? null;
                }
              "
            />
            <q-select
              :model-value="filtroTecnicoPausaArea"
              :options="opcionesTecnicoAreaFiltro"
              emit-value
              map-options
              outlined
              dense
              clearable
              options-dense
              hide-bottom-space
              :label="filtroTecnicoPausaArea === null ? 'Todos los técnicos' : 'Técnico'"
              aria-label="Filtrar pausados por técnico"
              class="select-toolbar select-filtro-area select-filtro-area--wide"
              @update:model-value="
                (val) => {
                  filtroTecnicoPausaArea = (val as number | null) ?? null;
                }
              "
            />
          </div>

          <div v-if="cargandoPausadosArea && !pausadosAreaLista.length" class="text-center q-pa-lg">
            <q-spinner color="primary" size="24px" />
          </div>

          <div v-else-if="!pausadosAreaLista.length" class="empty-row">
            {{
              filtroMotivoPausaArea === null && filtroTecnicoPausaArea === null
                ? 'No hay tickets detenidos en En Espera en tu sub-gerencia.'
                : 'No hay tickets en pausa que coincidan con los filtros seleccionados.'
            }}
          </div>

          <div v-else class="action-list" :class="{ 'action-list--loading': cargandoPausadosArea }">
            <div
              v-for="t in pausadosAreaLista"
              :key="t.id"
              class="action-row action-row--pausa"
            >
              <div class="action-row__info">
                <div class="action-row__title ellipsis">
                  <strong class="tabular-nums">{{ t.folio }}</strong> · {{ t.catalogo_incidencia }}
                </div>
                <div class="action-row__sub ellipsis">
                  Técnico: <strong class="text-ink">{{ t.tecnico ?? 'Sin técnico' }}</strong> ·
                  {{ t.departamento_solicitante }}
                </div>
                <div class="pause-meta-line tabular-nums q-mt-xs">
                  <span class="pause-row__tag">
                    {{ t.motivo_pausa_actual ?? 'En pausa' }} ·
                    {{ formatearDuracionLegible(minutosPausaTicket(t)) }}
                  </span>
                </div>
              </div>
              <q-btn
                outline
                unelevated
                dense
                color="secondary"
                icon="visibility"
                size="sm"
                class="btn-accion-icono shrink-0"
                :aria-label="`Ver detalle de ${t.folio}`"
                @click="abrirDetalleTicket(t)"
              >
                <q-tooltip>Ver detalle del ticket</q-tooltip>
              </q-btn>
            </div>
          </div>

          <div class="cola-tecnico-footer">
            <div class="row items-center q-gutter-x-xs no-wrap">
              <span class="text-caption muted">Mostrar</span>
              <q-select
                v-model="filasPorPaginaPausadosArea"
                :options="OPCIONES_FILAS_COLA_TECNICO"
                dense
                outlined
                options-dense
                hide-bottom-space
                aria-label="Pausados por página"
                class="select-filas-pagina"
              />
              <span class="text-caption muted">por página</span>
            </div>

            <q-pagination
              v-model="paginaPausadosArea"
              :max="totalPaginasPausadosArea"
              :max-pages="$q.screen.lt.sm ? 3 : 5"
              direction-links
              active-design="unelevated"
              active-color="primary"
              color="grey-7"
              size="sm"
            />

            <span class="text-caption muted tabular-nums">
              {{ textoMostrandoPausadosArea }}
            </span>
          </div>
        </div>
      </div>

      <!-- Pestaña 3 Gerente de Área: Comparativa de Tiempos entre Técnicos Pares -->
      <div v-else class="panel-card">
        <div class="panel-card__header">
          <div class="row items-center justify-between q-gutter-xs">
            <span class="panel-card__title">
              COMPARATIVA DE TIEMPO EFECTIVO ENTRE TÉCNICOS PARES (POR SERVICIO)
            </span>
            <span class="panel-card__hint">
              Calculado desde reloj real en progreso · Servicios con ≥ 2 técnicos pares
            </span>
          </div>

          <div v-if="comparativaParesGrupos.length" class="pares-filtros-bar q-mt-sm">
            <q-select
              :model-value="filtroServicioParesArea"
              :options="opcionesServicioParesFiltradas"
              use-input
              fill-input
              hide-selected
              input-debounce="0"
              emit-value
              map-options
              outlined
              dense
              clearable
              options-dense
              hide-bottom-space
              :label="filtroServicioParesArea === null ? 'Todos los servicios' : 'Servicio'"
              aria-label="Filtrar comparativa por servicio"
              class="select-toolbar select-filtro-pares select-filtro-pares--servicio"
              @filter="filtrarOpcionesServicioPares"
              @update:model-value="
                (val) => {
                  filtroServicioParesArea = (val as string | null) ?? null;
                  if (!val) textoBusquedaServicioPares = '';
                }
              "
            />
            <q-select
              :model-value="filtroTecnicoParesArea"
              :options="opcionesTecnicoParesArea"
              emit-value
              map-options
              outlined
              dense
              clearable
              options-dense
              hide-bottom-space
              :label="filtroTecnicoParesArea === null ? 'Todos los técnicos' : 'Técnico'"
              aria-label="Filtrar comparativa por técnico"
              class="select-toolbar select-filtro-pares"
              @update:model-value="
                (val) => {
                  filtroTecnicoParesArea = (val as string | null) ?? null;
                }
              "
            />
            <q-select
              :model-value="filtroDesvioParesArea"
              :options="OPCIONES_DESVIO_PARES_AREA"
              emit-value
              map-options
              outlined
              dense
              clearable
              options-dense
              hide-bottom-space
              :label="filtroDesvioParesArea === null ? 'Todos los desvíos' : 'Desvío'"
              aria-label="Filtrar comparativa por desvío"
              class="select-toolbar select-filtro-pares select-filtro-pares--desvio"
              @update:model-value="
                (val) => {
                  filtroDesvioParesArea = (val as FiltroDesvioParesArea | null) ?? null;
                }
              "
            />
          </div>
        </div>

        <div v-if="cargandoPares && !comparativaParesGrupos.length" class="text-center q-pa-lg">
          <q-spinner color="primary" size="28px" />
        </div>

        <div v-else-if="!comparativaParesGrupos.length" class="q-pa-md">
          <div class="empty-row">
            Aún no hay servicios atendidos por 2 o más técnicos pares con tiempo efectivo registrado en este período.
          </div>
        </div>

        <div v-else-if="!comparativaParesAreaFiltrados.length" class="q-pa-md">
          <div class="empty-row">
            No se encontraron servicios o técnicos pares con los filtros aplicados.
          </div>
        </div>

        <div v-else-if="$q.screen.lt.md" class="q-pa-sm pares-mobile-list">
          <div
            v-for="grupo in comparativaParesAreaPaginados"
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
              <template v-for="(grupo, gIdx) in comparativaParesAreaPaginados" :key="grupo.clave">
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
                      gIdx === comparativaParesAreaPaginados.length - 1 &&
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

        <div
          v-if="comparativaParesAreaFiltrados.length"
          class="cola-tecnico-footer pares-footer"
        >
          <div class="row items-center q-gutter-x-xs no-wrap">
            <span class="text-caption muted">Mostrar</span>
            <q-select
              v-model="filasPorPaginaParesArea"
              :options="OPCIONES_FILAS_PARES_AREA"
              dense
              outlined
              options-dense
              hide-bottom-space
              aria-label="Servicios por página"
              class="select-filas-pagina"
            />
            <span class="text-caption muted">por página</span>
          </div>

          <q-pagination
            v-model="paginaParesArea"
            :max="totalPaginasParesArea"
            :max-pages="$q.screen.lt.sm ? 3 : 5"
            direction-links
            active-design="unelevated"
            active-color="primary"
            color="grey-7"
            size="sm"
          />

          <span class="text-caption muted tabular-nums">
            {{ textoMostrandoParesArea }}
          </span>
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
import {
  MOTIVOS_PAUSA,
  type DashboardApoyosPorEstado,
  type DashboardComparativaParGrupo,
  type DashboardPausaActiva,
  type DashboardResumenResponse,
  type EstadoTicket,
  type EstadoVivoTecnicoCorte,
  type MetricasResumenOperativo,
  type MetricasTecnicoResumen,
  type TecnicoDisponible,
  type Ticket,
  type TicketResumenTecnico,
} from '@/models/types';
import { useAuthStore } from '@/stores/authStore';
import { useConfiguracionesStore } from '@/stores/useConfiguracionesStore';
import { esDepartamentoTI, useDepartmentsStore } from '@/stores/useDepartmentsStore';
import {
  ESTADOS_ACTIVOS_TECNICO,
  esPeticionCancelada,
  useTicketStore,
} from '@/stores/ticketStore';
import {
  formatearDuracionLegible,
  formatearMetaMinutos,
  formatearMinutos,
} from '@/utils/formatDuracion';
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
  microSubtitulo?: string;
  color: string;
  claseColor: string;
  clasePill: string;
  claseSpan?: string;
  estadoFiltro?: EstadoTicket;
  participacionFiltro?: 'propios' | 'apoyo';
}

type FiltroEstadoColaTecnico = 'Asignado' | 'En Progreso' | 'En Espera' | 'Reabierto';

const OPCIONES_ESTADO_COLA_TECNICO: Array<{ label: string; value: FiltroEstadoColaTecnico }> = [
  { label: 'Asignado', value: 'Asignado' },
  { label: 'En Progreso', value: 'En Progreso' },
  { label: 'En Espera', value: 'En Espera' },
  { label: 'Reabierto', value: 'Reabierto' },
];

const OPCIONES_FILAS_COLA_TECNICO = [5, 10, 15, 25];
const OPCIONES_FILAS_PARES_AREA = [3, 5, 10];

type FiltroPrioridadArea = 'Crítica' | 'Alta' | 'Media' | 'Baja';
type FiltroSlaPendientesArea = 'vencidos' | 'en_tiempo';
type FiltroDesvioParesArea = 'SOBRE' | 'RANGO' | 'AGILES';

const OPCIONES_PRIORIDAD_AREA: Array<{ label: string; value: FiltroPrioridadArea }> = [
  { label: 'Crítica', value: 'Crítica' },
  { label: 'Alta', value: 'Alta' },
  { label: 'Media', value: 'Media' },
  { label: 'Baja', value: 'Baja' },
];

const OPCIONES_SLA_PENDIENTES_AREA: Array<{ label: string; value: FiltroSlaPendientesArea }> = [
  { label: 'Vencidos', value: 'vencidos' },
  { label: 'En tiempo', value: 'en_tiempo' },
];

const OPCIONES_DESVIO_PARES_AREA: Array<{ label: string; value: FiltroDesvioParesArea }> = [
  { label: 'Sobre promedio', value: 'SOBRE' },
  { label: 'En rango', value: 'RANGO' },
  { label: 'Más ágiles', value: 'AGILES' },
];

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
  apoyos: number;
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
  noResueltos: number;
  totalTitular: number;
  enCola: number;
  activosTotal: number;
  cerrados: number;
  participacionesApoyo: number;
  apoyosPorEstado?: DashboardApoyosPorEstado;
  apoyosActivos: number;
  minutosEfectivosPrincipal: number;
  minutosEfectivosApoyo: number;
  minutosEfectivosTotales: number;
  estadoOperativo: 'EN_PROGRESO' | 'EN_COLA' | 'DISPONIBLE';
  estadoVivoCorte: EstadoVivoTecnicoCorte;
  ticketActualCorte: TicketResumenTecnico | null;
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
const mostrarTecnicosSinMovimiento = ref(false);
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
const filtroEstadoColaTecnico = ref<FiltroEstadoColaTecnico | null>(null);
const paginaColaTecnico = ref<number>(1);
const filasPorPaginaColaTecnico = ref<number>(5);
const totalPaginasColaTecnico = ref<number>(1);
const cargandoColaTecnico = ref<boolean>(false);

// 🛡️ [TABLERO ÁREA - GERENTE_AREA] Estado server-side para Tab 2 y filtros/paginación para Tab 3
const pendientesAreaLista = ref<Ticket[]>([]);
const totalPendientesArea = ref<number>(0);
const filtroPrioridadPendientesArea = ref<FiltroPrioridadArea | null>(null);
const filtroSlaPendientesArea = ref<FiltroSlaPendientesArea | null>(null);
const paginaPendientesArea = ref<number>(1);
const filasPorPaginaPendientesArea = ref<number>(5);
const totalPaginasPendientesArea = ref<number>(1);
const cargandoPendientesArea = ref<boolean>(false);

const pausadosAreaLista = ref<Ticket[]>([]);
const totalPausadosArea = ref<number>(0);
const filtroMotivoPausaArea = ref<string | null>(null);
const filtroTecnicoPausaArea = ref<number | null>(null);
const paginaPausadosArea = ref<number>(1);
const filasPorPaginaPausadosArea = ref<number>(5);
const totalPaginasPausadosArea = ref<number>(1);
const cargandoPausadosArea = ref<boolean>(false);

const filtroServicioParesArea = ref<string | null>(null);
const textoBusquedaServicioPares = ref<string>('');
const filtroTecnicoParesArea = ref<string | null>(null);
const filtroDesvioParesArea = ref<FiltroDesvioParesArea | null>(null);
const paginaParesArea = ref<number>(1);
const filasPorPaginaParesArea = ref<number>(3);

let abortDashboardController: AbortController | null = null;
let secuenciaDashboard = 0;
let abortParesController: AbortController | null = null;
let secuenciaPares = 0;
let abortColaTecnicoController: AbortController | null = null;
let secuenciaColaTecnico = 0;
let abortPendientesAreaController: AbortController | null = null;
let secuenciaPendientesArea = 0;
let abortPausadosAreaController: AbortController | null = null;
let secuenciaPausadosArea = 0;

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
  mostrarTecnicosSinMovimiento.value = false;
  paginaColaTecnico.value = 1;
  paginaPendientesArea.value = 1;
  paginaPausadosArea.value = 1;
  paginaParesArea.value = 1;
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
      return 'Alcance: Cola Personal';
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

const conteoPropiosTecnico = computed(
  () => dashboardResumen.value.conteo_propios ?? dashboardResumen.value.conteo_estados,
);

const totalPropiosEvaluablesTecnico = computed(() => {
  if (typeof dashboardResumen.value.evaluables === 'number') {
    return dashboardResumen.value.evaluables;
  }
  const c = conteoPropiosTecnico.value;
  return Math.max(0, Number(c.total ?? 0) - Number(c.cancelado ?? 0));
});

const resueltosPropiosTecnico = computed(() => {
  if (typeof dashboardResumen.value.resueltos_apoyo?.resueltos_propios === 'number') {
    return dashboardResumen.value.resueltos_apoyo.resueltos_propios;
  }
  if (typeof dashboardResumen.value.resueltos_operativos === 'number') {
    return dashboardResumen.value.resueltos_operativos;
  }
  const c = conteoPropiosTecnico.value;
  return Number(c.por_verificar ?? 0) + Number(c.cerrado ?? 0);
});

const colaActivaPropiosTecnico = computed(() =>
  Number(dashboardResumen.value.cola_activa_propios ?? 0),
);

const colaActivaApoyosTecnico = computed(() =>
  Number(dashboardResumen.value.cola_activa_apoyos ?? 0),
);

const serieVolumenOperativoDiaria = computed<Array<number | null>>(() => {
  const serieOp = dashboardResumen.value.serie_operativa_diaria ?? [];
  return serieOp.map((d) => Number(d.total ?? 0));
});

const serieResueltosOperativosDiaria = computed<Array<number | null>>(() => {
  const serieOp = dashboardResumen.value.serie_operativa_diaria ?? [];
  return serieOp.map((d) => Number(d.resueltos ?? 0));
});

const apoyosTecnico = computed(
  () =>
    dashboardResumen.value.apoyos ?? {
      total: 0,
      activos: 0,
      terminales: 0,
      minutos_totales: 0,
    },
);

const participacionTotalTecnico = computed(
  () =>
    dashboardResumen.value.participacion_total ??
    Number(conteoPropiosTecnico.value.total ?? 0) + Number(apoyosTecnico.value.total ?? 0),
);

const calidadTecnico = computed(
  () =>
    dashboardResumen.value.calidad ?? {
      reaperturas_historicas: 0,
      tasa_reapertura: 0,
    },
);

const pausaJustificadaTecnico = computed(
  () =>
    dashboardResumen.value.pausa_justificada ?? {
      promedio_minutos: 0,
      total_minutos_descontados: 0,
      tickets_con_pausa: 0,
      en_espera: Number(conteoPropiosTecnico.value.en_espera ?? 0),
      serie_diaria: [],
    },
);

const seriePausaTecnicoDiaria = computed<Array<number | null>>(() =>
  (pausaJustificadaTecnico.value.serie_diaria ?? []).map((d) =>
    d.valor === null || d.valor === undefined ? null : Number(d.valor),
  ),
);

const tiempoTomaTecnico = computed(
  () =>
    dashboardResumen.value.tiempo_toma ?? {
      promedio_minutos: null,
      en_meta_porcentaje: null,
      evaluados: 0,
      base_evaluables: 0,
      meta_minutos: 30,
      serie_diaria: [],
    },
);

const valorTiempoTomaTecnico = computed(() => {
  if (
    totalPropiosEvaluablesTecnico.value === 0 ||
    tiempoTomaTecnico.value.promedio_minutos === null ||
    tiempoTomaTecnico.value.promedio_minutos === undefined
  ) {
    return '—';
  }
  return formatearMinutos(tiempoTomaTecnico.value.promedio_minutos);
});

const subtituloTiempoTomaTecnico = computed(() => {
  if (
    totalPropiosEvaluablesTecnico.value === 0 ||
    tiempoTomaTecnico.value.en_meta_porcentaje === null ||
    tiempoTomaTecnico.value.en_meta_porcentaje === undefined
  ) {
    return 'Sin casos propios en el corte';
  }
  return `Base: ${totalPropiosEvaluablesTecnico.value} propios · ${tiempoTomaTecnico.value.en_meta_porcentaje}% en meta`;
});

const serieTiempoTomaDiaria = computed<Array<number | null>>(() =>
  (tiempoTomaTecnico.value.serie_diaria ?? []).map((d) => {
    if (d.promedio_minutos === null || d.promedio_minutos === undefined) return null;
    const val = Number(d.promedio_minutos);
    return Number.isFinite(val) ? val : null;
  }),
);

const estadoTiempoTomaTecnico = computed(() => {
  if (
    totalPropiosEvaluablesTecnico.value === 0 ||
    tiempoTomaTecnico.value.en_meta_porcentaje === null ||
    tiempoTomaTecnico.value.en_meta_porcentaje === undefined
  ) {
    return 'neutral';
  }
  return evaluarSemaforoSla(
    tiempoTomaTecnico.value.en_meta_porcentaje,
    tiempoTomaTecnico.value.evaluados,
  );
});

const slaResolucionTecnico = computed(
  () =>
    dashboardResumen.value.sla_resolucion ?? {
      porcentaje: null,
      promedio_minutos: null,
      evaluables: totalPropiosEvaluablesTecnico.value,
      base_evaluables: totalPropiosEvaluablesTecnico.value,
      serie_diaria: [],
    },
);

const valorSlaResolucionTecnico = computed(() => {
  if (
    totalPropiosEvaluablesTecnico.value === 0 ||
    slaResolucionTecnico.value.porcentaje === null ||
    slaResolucionTecnico.value.porcentaje === undefined
  ) {
    return '—';
  }
  return `${slaResolucionTecnico.value.porcentaje}%`;
});

const subtituloSlaResolucionTecnico = computed(() => {
  if (
    totalPropiosEvaluablesTecnico.value === 0 ||
    slaResolucionTecnico.value.promedio_minutos === null ||
    slaResolucionTecnico.value.promedio_minutos === undefined
  ) {
    return 'Sin casos propios en el corte';
  }
  return `Prom. efectivo: ${formatearMinutos(slaResolucionTecnico.value.promedio_minutos)} · Base: ${totalPropiosEvaluablesTecnico.value} propios`;
});

const serieSlaResolucionTecnico = computed<Array<number | null>>(() =>
  (slaResolucionTecnico.value.serie_diaria ?? []).map((d) =>
    d.valor === null || d.valor === undefined ? null : Number(d.valor),
  ),
);

const estadoSlaResolucionTecnico = computed(() => {
  if (
    totalPropiosEvaluablesTecnico.value === 0 ||
    slaResolucionTecnico.value.porcentaje === null ||
    slaResolucionTecnico.value.porcentaje === undefined
  ) {
    return 'neutral';
  }
  return evaluarSemaforoSla(
    slaResolucionTecnico.value.porcentaje,
    totalPropiosEvaluablesTecnico.value,
  );
});

const estadoPausaJustificadaTecnico = computed(() =>
  evaluarSemaforoPausa(
    pausaJustificadaTecnico.value.promedio_minutos,
    Number(slaResolucionTecnico.value.promedio_minutos ?? 0),
    totalPropiosEvaluablesTecnico.value,
  ),
);

// 🛡️ [TABLERO ÁREA - GERENTE_AREA] KPIs y series 1:1 con fn_get_informes_gestion
const evaluablesArea = computed(() => {
  const c = conteoEstados.value;
  return Math.max(0, Number(c.total ?? 0) - Number(c.cancelado ?? 0));
});

const calidadArea = computed(
  () =>
    dashboardResumen.value.calidad_area ?? {
      reaperturas_historicas: 0,
      tasa_reapertura: 0,
      meta_porcentaje: 5,
    },
);

const slaAsignacionArea = computed(
  () =>
    dashboardResumen.value.sla_asignacion ?? {
      porcentaje: 0,
      promedio_minutos: 0,
      evaluables: evaluablesArea.value,
      serie_diaria: [],
    },
);

const slaResolucionArea = computed(
  () =>
    dashboardResumen.value.sla_resolucion ?? {
      porcentaje: 0,
      promedio_minutos: 0,
      evaluables: evaluablesArea.value,
      serie_diaria: [],
    },
);

const pausaJustificadaArea = computed(
  () =>
    dashboardResumen.value.pausa_justificada ?? {
      promedio_minutos: 0,
      total_minutos_descontados: 0,
      tickets_con_pausa: 0,
      en_espera: Number(conteoEstados.value.en_espera ?? 0),
      serie_diaria: [],
    },
);

const resueltosCoberturaArea = computed(
  () =>
    dashboardResumen.value.resueltos_cobertura ?? {
      resueltos:
        Number(conteoEstados.value.cerrado ?? 0) + Number(conteoEstados.value.por_verificar ?? 0),
      evaluables: evaluablesArea.value,
      suplencias_n1: 0,
      apoyos_total: 0,
      apoyos_minutos_totales: 0,
      serie_diaria: [],
    },
);

const serieVolumenAreaDiaria = computed<Array<number | null>>(() =>
  (dashboardResumen.value.serie_volumen_diaria ?? []).map((d) => Number(d.evaluables ?? 0)),
);

const serieSlaAsignacionArea = computed<Array<number | null>>(() =>
  (slaAsignacionArea.value.serie_diaria ?? []).map((d) =>
    d.valor === null || d.valor === undefined ? null : Number(d.valor),
  ),
);

const serieSlaResolucionArea = computed<Array<number | null>>(() =>
  (slaResolucionArea.value.serie_diaria ?? []).map((d) =>
    d.valor === null || d.valor === undefined ? null : Number(d.valor),
  ),
);

const seriePausaAreaDiaria = computed<Array<number | null>>(() =>
  (pausaJustificadaArea.value.serie_diaria ?? []).map((d) =>
    d.valor === null || d.valor === undefined ? null : Number(d.valor),
  ),
);

const serieResueltosCoberturaArea = computed<Array<number | null>>(() =>
  (resueltosCoberturaArea.value.serie_diaria ?? []).map((d) =>
    d.valor === null || d.valor === undefined ? null : Number(d.valor),
  ),
);

const estadoSlaAsignacionArea = computed(() =>
  evaluarSemaforoSla(
    Number(slaAsignacionArea.value.porcentaje ?? 0),
    slaAsignacionArea.value.evaluables,
  ),
);

const estadoSlaResolucionArea = computed(() =>
  evaluarSemaforoSla(
    Number(slaResolucionArea.value.porcentaje ?? 0),
    slaResolucionArea.value.evaluables,
  ),
);

const estadoPausaJustificadaArea = computed(() =>
  evaluarSemaforoPausa(
    pausaJustificadaArea.value.promedio_minutos,
    Number(slaResolucionArea.value.promedio_minutos ?? 0),
    evaluablesArea.value,
  ),
);

const tasaReaperturaPct = computed<number>(() => {
  if (rol.value === 'TECNICO') {
    return Number(calidadTecnico.value.tasa_reapertura ?? 0);
  }
  if (rol.value === 'GERENTE_AREA') {
    return Number(calidadArea.value.tasa_reapertura ?? 0);
  }
  if (resumenMetricas.value.total_evaluables > 0) {
    return resumenMetricas.value.gobernanza.tasa_reapertura_pct;
  }
  const c = conteoEstados.value;
  const evaluables = c.por_verificar + c.cerrado + c.reabierto;
  if (evaluables === 0) return 0;
  return (c.reabierto / evaluables) * 100;
});

const metaMaxReaperturaPct = computed(() => configuracionesStore.metaMaxReaperturaPct);

const metaEfectivaReaperturaPct = computed(() =>
  rol.value === 'GERENTE_AREA'
    ? Number(calidadArea.value.meta_porcentaje ?? metaMaxReaperturaPct.value)
    : metaMaxReaperturaPct.value,
);

const textoCalidadBadge = computed(() => {
  const pct = tasaReaperturaPct.value.toFixed(1);
  const meta = metaEfectivaReaperturaPct.value;
  if (rol.value === 'TECNICO') {
    return `Mi Calidad: ${calidadTecnico.value.reaperturas_historicas} reaperturas (${pct}%)`;
  }
  if (rol.value === 'GERENTE_AREA') {
    return `Reaperturas Área: ${calidadArea.value.reaperturas_historicas} reaperturas (${pct}% · Meta < ${meta}%)`;
  }
  return `Reaperturas Global: ${pct}% (Meta < ${meta}%)`;
});

const tarjetasKpi = computed<TarjetaKpi[]>(() => {
  if (rol.value === 'TECNICO') {
    const propios = conteoPropiosTecnico.value;
    const ap = apoyosTecnico.value;

    return [
      {
        id: 'mis-propios',
        titulo: 'Mis Propios',
        valor: propios.total,
        subtitulo: 'Titular',
        microSubtitulo: 'Solo titular',
        color: 'var(--st-total)',
        claseColor: 'kpi-box--total',
        clasePill: 'cell-pill--total',
        participacionFiltro: 'propios',
      },
      {
        id: 'en-apoyo',
        titulo: 'En Apoyo',
        valor: ap.total,
        subtitulo: 'Compartido',
        microSubtitulo: `${ap.activos} act. · ${ap.terminales} term.`,
        color: 'var(--warning)',
        claseColor: 'kpi-box--apoyo-dashed',
        clasePill: 'cell-pill--apoyo-amber',
        participacionFiltro: 'apoyo',
      },
      {
        id: 'asignados',
        titulo: 'Asignados',
        valor: propios.asignado,
        subtitulo: 'En cola téc.',
        color: 'var(--st-asignado)',
        claseColor: 'kpi-box--asignado',
        clasePill: 'cell-pill--asignado',
        estadoFiltro: 'Asignado',
        participacionFiltro: 'propios',
      },
      {
        id: 'progreso',
        titulo: 'En Progreso',
        valor: propios.en_progreso,
        subtitulo: 'Atendiendo',
        color: 'var(--st-progreso)',
        claseColor: 'kpi-box--progreso',
        clasePill: 'cell-pill--progreso',
        estadoFiltro: 'En Progreso',
        participacionFiltro: 'propios',
      },
      {
        id: 'espera',
        titulo: 'En Espera',
        valor: propios.en_espera,
        subtitulo: 'Pausados',
        color: 'var(--st-espera)',
        claseColor: 'kpi-box--espera',
        clasePill: 'cell-pill--espera',
        estadoFiltro: 'En Espera',
        participacionFiltro: 'propios',
      },
      {
        id: 'verificar',
        titulo: 'Por Verificar',
        valor: propios.por_verificar,
        subtitulo: 'Validar cierre',
        color: 'var(--st-verificar)',
        claseColor: 'kpi-box--verificar',
        clasePill: 'cell-pill--verificar',
        estadoFiltro: 'Resuelto - Por Verificar',
        participacionFiltro: 'propios',
      },
      {
        id: 'reabiertos',
        titulo: 'Reabiertos',
        valor: propios.reabierto,
        subtitulo: 'Reincidencia',
        color: 'var(--st-reabierto)',
        claseColor: 'kpi-box--reabierto',
        clasePill: 'cell-pill--reabierto',
        estadoFiltro: 'Reabierto',
        participacionFiltro: 'propios',
      },
      {
        id: 'cerrados',
        titulo: 'Cerrados',
        valor: propios.cerrado,
        subtitulo: 'Resueltos',
        color: 'var(--st-cerrado)',
        claseColor: 'kpi-box--cerrado',
        clasePill: 'cell-pill--cerrado',
        estadoFiltro: 'Cerrado',
        participacionFiltro: 'propios',
      },
      {
        id: 'no-resueltos',
        titulo: 'No Resueltos',
        valor: propios.no_resuelto,
        subtitulo: 'Sin solución',
        color: 'var(--st-no-resuelto)',
        claseColor: 'kpi-box--no-resuelto',
        clasePill: 'cell-pill--no-resuelto',
        estadoFiltro: 'No Resuelto',
        participacionFiltro: 'propios',
      },
      {
        id: 'cancelados',
        titulo: 'Cancelados',
        valor: propios.cancelado,
        subtitulo: 'Error / Dup.',
        color: 'var(--st-cancelado)',
        claseColor: 'kpi-box--cancelado',
        clasePill: 'cell-pill--cancelado',
        estadoFiltro: 'Cancelado',
        participacionFiltro: 'propios',
      },
    ];
  }

  const c = conteoEstados.value;
  return [
    {
      id: 'total',
      titulo:
        rol.value === 'GERENTE_AREA'
          ? 'Total Área'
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
      apoyos: 0,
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
      total: Number(row.total_titular ?? row.total ?? 0),
      apoyos: Number(row.apoyos ?? 0),
    });
  }

  return Array.from(mapa.values());
});

const totalesPrioridadTecnico = computed(() =>
  filasPrioridadTecnico.value.reduce(
    (acc, fila) => ({
      asignados: acc.asignados + fila.asignados,
      en_progreso: acc.en_progreso + fila.en_progreso,
      en_espera: acc.en_espera + fila.en_espera,
      por_verificar: acc.por_verificar + fila.por_verificar,
      reabiertos: acc.reabiertos + fila.reabiertos,
      cerrados: acc.cerrados + fila.cerrados,
      no_resueltos: acc.no_resueltos + fila.no_resueltos,
      total: acc.total + fila.total,
      apoyos: acc.apoyos + fila.apoyos,
    }),
    {
      asignados: 0,
      en_progreso: 0,
      en_espera: 0,
      por_verificar: 0,
      reabiertos: 0,
      cerrados: 0,
      no_resueltos: 0,
      total: 0,
      apoyos: 0,
    },
  ),
);

const textoMostrandoColaTecnico = computed(() => {
  const total = totalMisTicketsActivos.value;
  if (total === 0) return 'Mostrando 0 de 0 tickets';
  const inicio = (paginaColaTecnico.value - 1) * filasPorPaginaColaTecnico.value + 1;
  const fin = Math.min(inicio + misTicketsActivosTecnico.value.length - 1, total);
  return `Mostrando ${inicio}–${fin} de ${total} tickets`;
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

const ORDEN_ESTADO_VIVO_CORTE: Record<EstadoVivoTecnicoCorte, number> = {
  atendiendo: 0,
  apoyando: 1,
  disponible: 2,
  sin_movimiento: 3,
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

  const mapaDistribucionArea = new Map(
    (dashboardResumen.value.distribucion_tecnicos ?? []).map((dt) => [Number(dt.id_tecnico), dt]),
  );

  for (const dt of dashboardResumen.value.distribucion_tecnicos ?? []) {
    const idTec = Number(dt.id_tecnico);
    if (!mapaTecnicos.has(idTec)) {
      mapaTecnicos.set(idTec, {
        id: idTec,
        nombre_completo: dt.nombre_completo,
        departamento: dt.departamento,
      });
    }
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
      const distArea = mapaDistribucionArea.get(tec.id);
      const periodo = mapaPeriodoPorTecnico.get(tec.id);
      const carga = tec.carga;

      const ticketActual = carga?.ticket_actual ?? null;
      const ticketApoyoActual = carga?.ticket_apoyo_actual ?? null;
      const horaInicioTexto = ticketActual?.fecha_inicio_atencion
        ? formatearHora12(ticketActual.fecha_inicio_atencion)
        : null;

      const asignados = Number(distArea?.asignados ?? periodo?.asignados ?? carga?.asignados ?? 0);
      const enProgreso = Number(
        distArea?.en_progreso ?? periodo?.en_progreso ?? carga?.en_progreso ?? 0,
      );
      const enEspera = Number(distArea?.en_espera ?? periodo?.en_espera ?? carga?.en_espera ?? 0);
      const porVerificar = Number(distArea?.por_verificar ?? periodo?.por_verificar ?? 0);
      const reabiertos = Number(
        distArea?.reabiertos ?? periodo?.reabiertos ?? carga?.reabiertos ?? 0,
      );
      const cerradosSolo = Number(distArea?.cerrados ?? periodo?.cerrados ?? 0);
      const noResueltos = Number(distArea?.no_resueltos ?? 0);
      const totalTitular =
        distArea !== undefined
          ? Number(distArea.total_titular ?? 0)
          : asignados + enProgreso + enEspera + porVerificar + reabiertos + cerradosSolo + noResueltos;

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
      const participacionesApoyo =
        distArea !== undefined
          ? Number(distArea.apoyos_cantidad ?? 0)
          : Math.max(apoyosActivos, Number(metricasTec?.participaciones_apoyo ?? 0));
      const minutosEfectivosPrincipal = Number(
        distArea?.minutos_efectivos_principal ?? metricasTec?.minutos_efectivos_principal ?? 0,
      );
      const minutosEfectivosApoyo = Number(
        distArea?.minutos_efectivos_apoyo ?? metricasTec?.minutos_efectivos_apoyo ?? 0,
      );
      const minutosEfectivosTotales = Number(
        distArea?.minutos_efectivos_totales ??
          metricasTec?.minutos_efectivos_totales ??
          minutosEfectivosPrincipal + minutosEfectivosApoyo,
      );

      const estadoOperativo: ItemPlantillaTecnico['estadoOperativo'] =
        ticketActual || ticketApoyoActual?.estado === 'En Progreso'
          ? 'EN_PROGRESO'
          : activosVivo > 0 || apoyosActivos > 0
            ? 'EN_COLA'
            : 'DISPONIBLE';

      const tieneMovimientoCorte = totalTitular > 0 || participacionesApoyo > 0;
      const estadoVivoCorte: EstadoVivoTecnicoCorte =
        distArea?.estado ??
        (enProgreso > 0
          ? 'atendiendo'
          : (distArea?.apoyos_por_estado?.en_progreso ?? 0) > 0
            ? 'apoyando'
            : tieneMovimientoCorte
              ? 'disponible'
              : 'sin_movimiento');
      const ticketActualCorte: TicketResumenTecnico | null =
        rol.value === 'GERENTE_AREA'
          ? (distArea?.ticket_actual ?? null)
          : distArea !== undefined
            ? (distArea.ticket_actual ?? null)
            : (ticketActual ?? ticketApoyoActual);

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
        noResueltos,
        totalTitular,
        enCola,
        activosTotal: activosVivo,
        cerrados,
        participacionesApoyo,
        ...(distArea?.apoyos_por_estado ? { apoyosPorEstado: distArea.apoyos_por_estado } : {}),
        apoyosActivos,
        minutosEfectivosPrincipal,
        minutosEfectivosApoyo,
        minutosEfectivosTotales,
        estadoOperativo,
        estadoVivoCorte,
        ticketActualCorte,
      };
    })
    .sort((a, b) => {
      if (rol.value === 'GERENTE_AREA') {
        return (
          ORDEN_ESTADO_VIVO_CORTE[a.estadoVivoCorte] - ORDEN_ESTADO_VIVO_CORTE[b.estadoVivoCorte] ||
          b.totalTitular + b.participacionesApoyo - (a.totalTitular + a.participacionesApoyo) ||
          a.nombre_completo.localeCompare(b.nombre_completo, 'es')
        );
      }
      return (
        ORDEN_ESTADO_PLANTILLA[a.estadoOperativo] - ORDEN_ESTADO_PLANTILLA[b.estadoOperativo] ||
        b.activosTotal + b.apoyosActivos - (a.activosTotal + a.apoyosActivos) ||
        a.nombre_completo.localeCompare(b.nombre_completo, 'es')
      );
    });
});

const tecnicosConMovimientoArea = computed(() =>
  resumenPlantilla.value.filter((t) => t.totalTitular > 0 || t.participacionesApoyo > 0),
);

const cantidadSinMovimientoArea = computed(
  () => resumenPlantilla.value.length - tecnicosConMovimientoArea.value.length,
);

const mostrarToggleSinMovimientoArea = computed(
  () => tecnicosConMovimientoArea.value.length > 0 && cantidadSinMovimientoArea.value > 0,
);

const plantillaVisibleArea = computed(() => {
  if (!tecnicosConMovimientoArea.value.length || mostrarTecnicosSinMovimiento.value) {
    return resumenPlantilla.value;
  }
  return tecnicosConMovimientoArea.value;
});

const textoConteoTecnicosArea = computed(() => {
  if (cantidadSinMovimientoArea.value > 0) {
    return `${tecnicosConMovimientoArea.value.length} con actividad`;
  }
  const total = resumenPlantilla.value.length;
  return `${total} ${total === 1 ? 'técnico' : 'técnicos'}`;
});

function claseBadgeEstadoCorte(estado: EstadoVivoTecnicoCorte): string {
  if (estado === 'atendiendo') return 'tech-badge--green';
  if (estado === 'apoyando') return 'tech-badge--amber';
  if (estado === 'disponible') return 'tech-badge--neutral';
  return 'tech-badge--muted';
}

function etiquetaBadgeEstadoCorte(estado: EstadoVivoTecnicoCorte): string {
  if (estado === 'atendiendo') return 'Atendiendo';
  if (estado === 'apoyando') return 'En apoyo';
  if (estado === 'disponible') return 'Disponible';
  return 'Sin movimiento';
}

function subtituloEstadoCorte(t: ItemPlantillaTecnico): string | null {
  if (t.estadoVivoCorte === 'atendiendo' && t.ticketActualCorte) {
    return `Atendiendo ${t.ticketActualCorte.folio} (${t.ticketActualCorte.departamento_solicitante})`;
  }
  if (t.estadoVivoCorte === 'apoyando' && t.ticketActualCorte) {
    return `Apoyando ${t.ticketActualCorte.folio} (${t.ticketActualCorte.departamento_solicitante})`;
  }
  return null;
}

const totalesEquipoArea = computed(() =>
  resumenPlantilla.value.reduce(
    (acc, t) => ({
      asignados: acc.asignados + t.asignados,
      enProgreso: acc.enProgreso + t.enProgreso,
      enEspera: acc.enEspera + t.enEspera,
      porVerificar: acc.porVerificar + t.porVerificar,
      reabiertos: acc.reabiertos + t.reabiertos,
      cerradosSolo: acc.cerradosSolo + t.cerradosSolo,
      noResueltos: acc.noResueltos + t.noResueltos,
      totalTitular: acc.totalTitular + t.totalTitular,
      apoyos: acc.apoyos + t.participacionesApoyo,
    }),
    {
      asignados: 0,
      enProgreso: 0,
      enEspera: 0,
      porVerificar: 0,
      reabiertos: 0,
      cerradosSolo: 0,
      noResueltos: 0,
      totalTitular: 0,
      apoyos: 0,
    },
  ),
);

const opcionesMotivoPausaArea = computed<Array<{ label: string; value: string }>>(() => {
  const motivos =
    dashboardResumen.value.motivos_pausa_disponibles &&
    dashboardResumen.value.motivos_pausa_disponibles.length > 0
      ? dashboardResumen.value.motivos_pausa_disponibles
      : [...MOTIVOS_PAUSA];
  return motivos.map((m) => ({ label: m, value: m }));
});

const opcionesTecnicoAreaFiltro = computed<Array<{ label: string; value: number }>>(() =>
  [...resumenPlantilla.value]
    .sort((a, b) => a.nombre_completo.localeCompare(b.nombre_completo, 'es'))
    .map((t) => ({ label: t.nombre_completo, value: t.id })),
);

function tooltipApoyosTecnico(t: ItemPlantillaTecnico): string {
  const totalParticipacion = t.totalTitular + t.participacionesApoyo;
  if (t.participacionesApoyo <= 0) {
    return `Sin apoyos en el período — Participación total: ${t.totalTitular} tickets titulares`;
  }
  const ap = t.apoyosPorEstado;
  const partes: string[] = [];
  if (ap) {
    if (ap.en_progreso > 0) partes.push(`${ap.en_progreso} En Progreso`);
    if (ap.por_verificar > 0) partes.push(`${ap.por_verificar} Por Verificar`);
    if (ap.cerrados > 0) partes.push(`${ap.cerrados} ${ap.cerrados === 1 ? 'Cerrado' : 'Cerrados'}`);
    if (ap.no_resueltos > 0) {
      partes.push(`${ap.no_resueltos} ${ap.no_resueltos === 1 ? 'No Resuelto' : 'No Resueltos'}`);
    }
    if (ap.otros > 0) partes.push(`${ap.otros} ${ap.otros === 1 ? 'Otro' : 'Otros'}`);
  }
  const desglose = partes.length > 0 ? `Apoyos por estado: ${partes.join(' · ')} — ` : '';
  return `${desglose}Participación total: ${totalParticipacion} tickets (${t.totalTitular} titular + ${t.participacionesApoyo} apoyo) · Horas en apoyo: ${formatearMinutos(t.minutosEfectivosApoyo)}`;
}

const textoMostrandoPendientesArea = computed(() => {
  const total = totalPendientesArea.value;
  if (total === 0) return 'Mostrando 0 de 0 tickets';
  const inicio = (paginaPendientesArea.value - 1) * filasPorPaginaPendientesArea.value + 1;
  const fin = Math.min(inicio + pendientesAreaLista.value.length - 1, total);
  return `Mostrando ${inicio}–${fin} de ${total} tickets`;
});

const textoMostrandoPausadosArea = computed(() => {
  const total = totalPausadosArea.value;
  if (total === 0) return 'Mostrando 0 de 0 tickets';
  const inicio = (paginaPausadosArea.value - 1) * filasPorPaginaPausadosArea.value + 1;
  const fin = Math.min(inicio + pausadosAreaLista.value.length - 1, total);
  return `Mostrando ${inicio}–${fin} de ${total} tickets`;
});

function minutosEsperaTicket(ticket: Ticket): number {
  if (typeof ticket.minutos_espera_asignacion === 'number' && Number.isFinite(ticket.minutos_espera_asignacion)) {
    return Math.max(0, ticket.minutos_espera_asignacion);
  }
  return Math.max(0, Math.round((Date.now() - new Date(ticket.fecha_creacion).getTime()) / 60000));
}

function esSlaAsignacionVencidoTicket(ticket: Ticket): boolean {
  if (typeof ticket.sla_asignacion_vencido === 'boolean') {
    return ticket.sla_asignacion_vencido;
  }
  return minutosEsperaTicket(ticket) > (ticket.tiempo_max_asignacion_minutos || 60);
}

function minutosPausaTicket(ticket: Ticket): number {
  if (typeof ticket.tiempo_pausa_minutos === 'number' && Number.isFinite(ticket.tiempo_pausa_minutos)) {
    return Math.max(0, ticket.tiempo_pausa_minutos);
  }
  const pausa = pausaPorTicketId.value.get(Number(ticket.id));
  if (pausa && Number(pausa.tiempo_pausa_minutos ?? 0) > 0) {
    return Number(pausa.tiempo_pausa_minutos);
  }
  return Math.max(0, Math.round((Date.now() - new Date(ticket.fecha_creacion).getTime()) / 60000));
}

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

const opcionesServicioParesTodas = computed<Array<{ label: string; value: string }>>(() =>
  [...comparativaParesGrupos.value]
    .sort((a, b) => a.catalogo_incidencia.localeCompare(b.catalogo_incidencia, 'es'))
    .map((g) => ({ label: g.catalogo_incidencia, value: g.clave })),
);

const opcionesServicioParesFiltradas = computed<Array<{ label: string; value: string }>>(() => {
  const q = textoBusquedaServicioPares.value.trim().toLowerCase();
  if (!q) return opcionesServicioParesTodas.value;
  return opcionesServicioParesTodas.value.filter((op) => op.label.toLowerCase().includes(q));
});

function filtrarOpcionesServicioPares(
  val: string,
  update: (fn: () => void) => void,
): void {
  update(() => {
    textoBusquedaServicioPares.value = val;
  });
}

const opcionesTecnicoParesArea = computed<Array<{ label: string; value: string }>>(() => {
  const nombres = new Set<string>();
  for (const g of comparativaParesGrupos.value) {
    for (const t of g.tecnicos) {
      nombres.add(t.tecnico);
    }
  }
  return Array.from(nombres)
    .sort((a, b) => a.localeCompare(b, 'es'))
    .map((n) => ({ label: n, value: n }));
});

const comparativaParesAreaFiltrados = computed<GrupoComparativaPares[]>(() => {
  const servicio = filtroServicioParesArea.value;
  const tecnico = filtroTecnicoParesArea.value;
  const desvio = filtroDesvioParesArea.value;

  const filtrados: GrupoComparativaPares[] = [];
  for (const g of comparativaParesGrupos.value) {
    if (servicio && g.clave !== servicio) continue;
    const tecnicosFiltrados = g.tecnicos.filter((t) => {
      if (tecnico !== null && t.tecnico !== tecnico) return false;
      if (desvio === 'SOBRE') return t.claseDesvio === 'warn' || t.claseDesvio === 'bad';
      if (desvio === 'RANGO') return t.claseDesvio === 'info';
      if (desvio === 'AGILES') return t.claseDesvio === 'ok';
      return true;
    });
    if (tecnicosFiltrados.length === 0) continue;
    filtrados.push({
      ...g,
      tecnicos: tecnicosFiltrados,
    });
  }
  return filtrados;
});

const totalPaginasParesArea = computed(() =>
  Math.max(1, Math.ceil(comparativaParesAreaFiltrados.value.length / filasPorPaginaParesArea.value)),
);

const comparativaParesAreaPaginados = computed<GrupoComparativaPares[]>(() => {
  const inicio = (paginaParesArea.value - 1) * filasPorPaginaParesArea.value;
  return comparativaParesAreaFiltrados.value.slice(inicio, inicio + filasPorPaginaParesArea.value);
});

const textoMostrandoParesArea = computed(() => {
  const total = comparativaParesAreaFiltrados.value.length;
  if (total === 0) return 'Mostrando 0 de 0 servicios';
  const inicio = (paginaParesArea.value - 1) * filasPorPaginaParesArea.value + 1;
  const fin = Math.min(inicio + comparativaParesAreaPaginados.value.length - 1, total);
  return `Mostrando ${inicio}–${fin} de ${total} servicios`;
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

function alClickKpi(
  idx: number,
  estado?: EstadoTicket,
  participacion?: 'propios' | 'apoyo',
): void {
  kpiSeleccionadoIdx.value = idx;
  irABandejaConEstado(estado, participacion);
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

function irABandejaConEstado(
  estado?: EstadoTicket,
  participacion?: 'propios' | 'apoyo',
): void {
  const queryPeriodo =
    rol.value === 'TECNICO' || rol.value === 'GERENTE_AREA'
      ? {
          anio: String(anioSeleccionado.value),
          mes: String(mesSeleccionado.value),
        }
      : queryMesSeleccionado();
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      ...queryPeriodo,
      ...(participacion ? { participacion } : {}),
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
  const queryPeriodo =
    rol.value === 'GERENTE_AREA'
      ? {
          anio: String(anioSeleccionado.value),
          mes: String(mesSeleccionado.value),
        }
      : queryMesSeleccionado();
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      ...queryPeriodo,
      tecnico: String(idTecnico),
      ...(estado ? { estado } : {}),
    },
  });
}

function irABandejaConPrioridadYEstado(prioridad: string, estado?: EstadoTicket): void {
  const queryPeriodo =
    rol.value === 'TECNICO'
      ? {
          anio: String(anioSeleccionado.value),
          mes: String(mesSeleccionado.value),
          participacion: 'propios',
        }
      : queryMesSeleccionado();
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      ...queryPeriodo,
      prioridad,
      ...(estado ? { estado } : {}),
    },
  });
}

function irABandejaConApoyosYPrioridad(prioridad?: string): void {
  void router.push({
    path: rutaBandejaRol.value,
    query: {
      anio: String(anioSeleccionado.value),
      mes: String(mesSeleccionado.value),
      participacion: 'apoyo',
      ...(prioridad ? { prioridad } : {}),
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

async function cargarColaActivaTecnico(): Promise<void> {
  if (!authStore.isAuthenticated || rol.value !== 'TECNICO') return;

  if (abortColaTecnicoController) {
    abortColaTecnicoController.abort();
  }
  const controller = new AbortController();
  abortColaTecnicoController = controller;
  const seq = ++secuenciaColaTecnico;

  cargandoColaTecnico.value = true;
  try {
    const rango = calcularRangoMesCalendario(anioSeleccionado.value, mesSeleccionado.value);
    const estadosFiltro: EstadoTicket[] =
      filtroEstadoColaTecnico.value === null
        ? [...ESTADOS_ACTIVOS_TECNICO]
        : [filtroEstadoColaTecnico.value];

    const resp = await ticketStore.consultarTicketsPaginados(
      {
        fecha_desde: rango.desde,
        fecha_hasta: rango.hasta,
        solo_activos: true,
        estados: estadosFiltro,
        page: paginaColaTecnico.value,
        limit: filasPorPaginaColaTecnico.value,
      },
      controller.signal,
    );
    if (seq !== secuenciaColaTecnico) return;

    const maxPaginas = Math.max(1, Number(resp.pagination.total_pages ?? 1));
    if (paginaColaTecnico.value > maxPaginas) {
      paginaColaTecnico.value = maxPaginas;
      return;
    }

    misTicketsActivosTecnico.value = resp.data;
    totalMisTicketsActivos.value = Number(resp.pagination.total ?? 0);
    totalPaginasColaTecnico.value = maxPaginas;
  } catch (err: unknown) {
    if (esPeticionCancelada(err) || seq !== secuenciaColaTecnico) return;
  } finally {
    if (seq === secuenciaColaTecnico) {
      cargandoColaTecnico.value = false;
      if (abortColaTecnicoController === controller) {
        abortColaTecnicoController = null;
      }
    }
  }
}

async function cargarPendientesArea(): Promise<void> {
  if (!authStore.isAuthenticated || rol.value !== 'GERENTE_AREA') return;

  if (abortPendientesAreaController) {
    abortPendientesAreaController.abort();
  }
  const controller = new AbortController();
  abortPendientesAreaController = controller;
  const seq = ++secuenciaPendientesArea;

  cargandoPendientesArea.value = true;
  try {
    const rango = calcularRangoMesCalendario(anioSeleccionado.value, mesSeleccionado.value);
    const resp = await ticketStore.consultarTicketsPaginados(
      {
        fecha_desde: rango.desde,
        fecha_hasta: rango.hasta,
        estados: ['Abierto'],
        orden: 'sla_asignacion',
        ...(filtroPrioridadPendientesArea.value !== null
          ? { prioridad: filtroPrioridadPendientesArea.value }
          : {}),
        ...(filtroSlaPendientesArea.value !== null
          ? { sla_estado: filtroSlaPendientesArea.value }
          : {}),
        page: paginaPendientesArea.value,
        limit: filasPorPaginaPendientesArea.value,
      },
      controller.signal,
    );
    if (seq !== secuenciaPendientesArea) return;

    const maxPaginas = Math.max(1, Number(resp.pagination.total_pages ?? 1));
    if (paginaPendientesArea.value > maxPaginas) {
      paginaPendientesArea.value = maxPaginas;
      return;
    }

    pendientesAreaLista.value = resp.data;
    totalPendientesArea.value = Number(resp.pagination.total ?? 0);
    totalPaginasPendientesArea.value = maxPaginas;
  } catch (err: unknown) {
    if (esPeticionCancelada(err) || seq !== secuenciaPendientesArea) return;
  } finally {
    if (seq === secuenciaPendientesArea) {
      cargandoPendientesArea.value = false;
      if (abortPendientesAreaController === controller) {
        abortPendientesAreaController = null;
      }
    }
  }
}

async function cargarPausadosArea(): Promise<void> {
  if (!authStore.isAuthenticated || rol.value !== 'GERENTE_AREA') return;

  if (abortPausadosAreaController) {
    abortPausadosAreaController.abort();
  }
  const controller = new AbortController();
  abortPausadosAreaController = controller;
  const seq = ++secuenciaPausadosArea;

  cargandoPausadosArea.value = true;
  try {
    const rango = calcularRangoMesCalendario(anioSeleccionado.value, mesSeleccionado.value);
    const resp = await ticketStore.consultarTicketsPaginados(
      {
        fecha_desde: rango.desde,
        fecha_hasta: rango.hasta,
        estados: ['En Espera'],
        ...(filtroMotivoPausaArea.value !== null
          ? { motivo_pausa: filtroMotivoPausaArea.value }
          : {}),
        ...(filtroTecnicoPausaArea.value !== null
          ? { id_tecnico: filtroTecnicoPausaArea.value, participacion: 'propios' as const }
          : {}),
        page: paginaPausadosArea.value,
        limit: filasPorPaginaPausadosArea.value,
      },
      controller.signal,
    );
    if (seq !== secuenciaPausadosArea) return;

    const maxPaginas = Math.max(1, Number(resp.pagination.total_pages ?? 1));
    if (paginaPausadosArea.value > maxPaginas) {
      paginaPausadosArea.value = maxPaginas;
      return;
    }

    pausadosAreaLista.value = resp.data;
    totalPausadosArea.value = Number(resp.pagination.total ?? 0);
    totalPaginasPausadosArea.value = maxPaginas;
  } catch (err: unknown) {
    if (esPeticionCancelada(err) || seq !== secuenciaPausadosArea) return;
  } finally {
    if (seq === secuenciaPausadosArea) {
      cargandoPausadosArea.value = false;
      if (abortPausadosAreaController === controller) {
        abortPausadosAreaController = null;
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
  // - /tickets/metricas sin detalle (< 20 KB) (omitido para GERENTE_AREA al servirse 1:1 desde dashboard-resumen)
  // - /tickets/dashboard-resumen agregado (~5-14 KB; +pares bajo demanda)
  // - /tickets/tecnicos?incluir_carga=true (~3-8 KB)
  // - Colas accionables vía GET /tickets paginado server-side
  const tareas: Promise<unknown>[] = [
    configuracionesStore.cargarOperativas(),
    departmentsStore.cargarDepartamentos().catch(() => undefined),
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

  if (rol.value !== 'GERENTE_AREA' && rol.value !== 'TECNICO') {
    tareas.push(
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
    );
  }

  if (rol.value === 'TECNICO') {
    tareas.push(cargarColaActivaTecnico());
  } else if (rol.value === 'GERENTE_AREA') {
    tareas.push(
      ticketStore
        .cargarTecnicosConCarga(undefined, controller.signal)
        .then((lista) => {
          if (seq !== secuenciaDashboard) return;
          tecnicosConCarga.value = lista;
        })
        .catch(() => undefined),
      cargarPendientesArea(),
      cargarPausadosArea(),
    );
  } else {
    if (rol.value && ['ADMINISTRADOR', 'MESA_TECNICA', 'DIRECTOR'].includes(rol.value)) {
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

    if (rol.value !== 'DIRECTOR') {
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

watch([filtroEstadoColaTecnico, filasPorPaginaColaTecnico], () => {
  if (rol.value !== 'TECNICO') return;
  if (paginaColaTecnico.value !== 1) {
    paginaColaTecnico.value = 1;
    return;
  }
  void cargarColaActivaTecnico();
});

watch(paginaColaTecnico, () => {
  if (rol.value !== 'TECNICO') return;
  void cargarColaActivaTecnico();
});

watch([filtroPrioridadPendientesArea, filtroSlaPendientesArea, filasPorPaginaPendientesArea], () => {
  if (rol.value !== 'GERENTE_AREA') return;
  if (paginaPendientesArea.value !== 1) {
    paginaPendientesArea.value = 1;
    return;
  }
  void cargarPendientesArea();
});

watch(paginaPendientesArea, () => {
  if (rol.value !== 'GERENTE_AREA') return;
  void cargarPendientesArea();
});

watch([filtroMotivoPausaArea, filtroTecnicoPausaArea, filasPorPaginaPausadosArea], () => {
  if (rol.value !== 'GERENTE_AREA') return;
  if (paginaPausadosArea.value !== 1) {
    paginaPausadosArea.value = 1;
    return;
  }
  void cargarPausadosArea();
});

watch(paginaPausadosArea, () => {
  if (rol.value !== 'GERENTE_AREA') return;
  void cargarPausadosArea();
});

watch(
  [filtroServicioParesArea, filtroTecnicoParesArea, filtroDesvioParesArea, filasPorPaginaParesArea],
  () => {
    paginaParesArea.value = 1;
  },
);

watch(totalPaginasParesArea, (maxPag) => {
  if (paginaParesArea.value > maxPag) {
    paginaParesArea.value = maxPag;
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
  if (abortColaTecnicoController) {
    abortColaTecnicoController.abort();
    abortColaTecnicoController = null;
  }
  if (abortPendientesAreaController) {
    abortPendientesAreaController.abort();
    abortPendientesAreaController = null;
  }
  if (abortPausadosAreaController) {
    abortPausadosAreaController.abort();
    abortPausadosAreaController = null;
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

.corte-mensual-shell--tecnico {
  flex-direction: column;
  gap: 12px;

  .corte-selector-zone {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border-subtle);
  }
}

.corte-cards-grid--tecnico {
  width: 100%;
  flex-basis: auto;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;

  :deep(.kpi-sla-card__val-row) {
    flex-wrap: wrap;
    row-gap: 2px;
  }

  :deep(.kpi-sla-card__val) {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
    overflow-wrap: anywhere;
  }

  :deep(.kpi-sla-card__sub) {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
    line-height: 1.35;
  }

  :deep(.kpi-sla-card__spark) {
    min-width: 52px;
  }
}

@media (max-width: 1279px) {
  .corte-cards-grid--tecnico {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 959px) {
  .corte-cards-grid--tecnico {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 599px) {
  .corte-cards-grid--tecnico {
    grid-template-columns: 1fr;
  }
}

.tecnico-participacion-banner {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  padding: 8px 13px;
  border-radius: var(--radius-md);
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  font-size: 0.78rem;
  color: var(--text-muted);

  &__icon {
    color: var(--brand-ink);
    flex-shrink: 0;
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

  &--apoyo-dashed {
    border: 1.5px dashed color-mix(in srgb, var(--warning) 52%, transparent);
    background: color-mix(in srgb, var(--warning-soft) 55%, var(--surface-card));

    &:hover {
      border-color: var(--warning);
    }
  }

  &--span-2 {
    @media (min-width: 1120px) {
      grid-column: span 2;
    }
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

  &__micro {
    margin-top: 4px;
    font-size: 0.68rem;
    color: var(--text-muted);
    line-height: 1.25;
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

  &--total {
    background: var(--surface-subtle);
    border-color: var(--border-strong);
  }
}

.matriz-tfoot-row {
  border-top: 1px solid var(--border-strong);
  background: var(--surface-subtle);

  td {
    padding: 10px 5px;
    font-size: 0.74rem;
    letter-spacing: 0.02em;
  }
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

  &--apoyo {
    background: var(--info-soft);
    color: var(--info);
  }

  &--apoyo-amber {
    background: var(--warning-soft);
    color: var(--warning);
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

  &--area {
    @media (min-width: 768px) and (max-width: 1024px) {
      grid-template-columns: 1fr;
    }

    @media (min-width: 1025px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}

.matriz-table--area {
  th,
  td {
    padding: 9px 4px;
  }

  .cell-pill {
    padding: 2px 6px;
    font-size: 0.76rem;
  }
}

.matriz-table--tecnico {
  th,
  td {
    padding: 9px 2px;
  }

  th:first-child,
  td:first-child {
    padding-left: 10px;
  }

  th:last-child,
  td:last-child {
    padding-right: 10px;
  }

  .matriz-total-label {
    white-space: nowrap;
    font-size: 0.71rem;
    letter-spacing: 0.01em;
  }

  .cell-pill {
    min-width: 20px;
    padding: 2px 4px;
    font-size: 0.74rem;
  }
}

.toggle-sin-movimiento-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: var(--surface-subtle);
  color: var(--text-muted);
  font-size: 0.73rem;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-ui),
    border-color var(--transition-ui),
    color var(--transition-ui);

  &:hover {
    background: var(--surface-hover);
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.area-cuadre-footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 9px 14px;
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-bg);
  font-size: 0.74rem;
  color: var(--text-muted);

  &__icon {
    color: var(--brand-ink);
    flex-shrink: 0;
  }
}

// 🛡️ [ESTÁNDAR UI BANDEJA] Mismo estilo de q-select (40px, label flotante, clearable) que TicketsToolbar.vue
.select-toolbar {
  :deep(.q-field__control),
  :deep(.q-field__marginal) {
    min-height: 40px;
    height: 40px;
  }

  :deep(.q-field__native) {
    flex-wrap: nowrap;
    font-size: 0.82rem;
    font-weight: 500;
    min-height: 40px;

    > span {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  :deep(.q-field__input) {
    min-height: 24px;
    font-size: 0.82rem;
    font-weight: 500;
    line-height: 1.25;
  }
}

.btn-accion-icono {
  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
  padding: 0;
  border-radius: var(--radius-sm);
}

.area-tab2-filtros {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.select-filtro-area {
  flex: 1 1 175px;
  min-width: 165px;

  &--wide {
    flex: 1 1 195px;
    min-width: 185px;
  }
}

.pause-meta-line {
  font-size: 0.74rem;
  line-height: 1.3;
}

.pares-filtros-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.select-filtro-pares {
  flex: 1 1 200px;
  min-width: 190px;

  &--servicio {
    flex: 2 1 380px;
    min-width: 360px;
  }

  &--desvio {
    flex: 1 1 190px;
    min-width: 180px;
  }
}

@media (max-width: 959px) {
  .select-filtro-pares,
  .select-filtro-pares--servicio,
  .select-filtro-pares--desvio {
    flex: 1 1 100%;
    min-width: 0;
    width: 100%;
  }
}

@media (max-width: 599px) {
  .select-filtro-area,
  .select-filtro-area--wide {
    flex: 1 1 100%;
    max-width: 100%;
    min-width: 0;
  }
}

.pares-footer {
  padding: 12px 16px;
  margin-top: 0;
}

.panel-subhead {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-bottom: 12px;

  &--cola-tecnico {
    gap: 8px;

    @media (min-width: 1200px) {
      flex-wrap: nowrap;
    }
  }
}

.cola-tecnico-title {
  @media (min-width: 1200px) {
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.71rem;
    letter-spacing: 0.03em;
  }
}

.cola-tecnico-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;

  @media (min-width: 1200px) {
    flex-wrap: nowrap;
    flex-shrink: 0;
    gap: 6px;
  }
}

.select-estado-cola {
  min-width: 160px;

  @media (min-width: 1200px) {
    width: 160px;
    min-width: 155px;
    max-width: 170px;
  }
}

@media (max-width: 599px) {
  .select-estado-cola {
    flex: 1 1 100%;
    min-width: 0;
    width: 100%;
  }
}

.action-list {
  display: flex;
  flex-direction: column;
  gap: 8px;

  &--loading {
    opacity: 0.65;
    transition: opacity var(--transition-ui);
  }
}

.cola-tecnico-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 12px;
  border-top: 1px solid var(--border-subtle);
  padding-top: 12px;
  margin-top: 12px;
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
  .cola-tecnico-footer {
    justify-content: center;
    text-align: center;
  }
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
  white-space: nowrap;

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

  &--amber {
    background: var(--warning-soft);
    color: var(--st-espera);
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

  &--neutral {
    background: var(--surface-subtle);
    color: var(--text-primary);
    border: 1px solid var(--border-subtle);
  }

  &--muted {
    background: transparent;
    color: var(--text-muted);
    border: 1px solid var(--border-subtle);
    font-weight: 500;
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
  .action-row:not(.action-row--pausa) {
    flex-direction: column;
    align-items: stretch;

    .action-row__info {
      flex: 0 1 auto;
      width: 100%;
    }
  }

  .action-row--pausa {
    flex-wrap: nowrap;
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
