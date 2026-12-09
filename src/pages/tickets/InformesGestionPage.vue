<!-- 🛡️ [INFORMES DE GESTIÓN POR ROL] Expediente Narrativo, Medidores SLA y Trazabilidad Cronológica (/informes-gestion) -->
<template>
  <q-page class="q-pa-md q-pa-sm-lg informes-page">
    <!-- CABECERA PRINCIPAL -->
    <div class="row items-end justify-between q-col-gutter-sm q-mb-lg no-print">
      <div class="col-12 col-md">
        <div class="row items-center q-gutter-xs q-mb-xs">
          <span class="page-eyebrow q-mb-none">
            <q-icon name="description" size="14px" />
            Auditoría y Trazabilidad · Informes de Gestión
          </span>
          <span class="soft-badge soft-badge--ok">
            <span class="soft-badge__dot" />
            America/Caracas · 0 Duraciones Negativas
          </span>
        </div>
        <h1 class="page-title">{{ encabezadoVista.titulo }}</h1>
        <p class="page-subtitle">{{ encabezadoVista.subtitulo }}</p>
      </div>

      <div class="col-12 col-md-auto">
        <div class="row items-center q-gutter-sm">
          <q-btn
            outline
            unelevated
            no-caps
            color="secondary"
            icon="refresh"
            label="Actualizar"
            :class="{ 'col-grow': $q.screen.xs }"
            :loading="cargando"
            @click="cargarInforme"
          />
          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="picture_as_pdf"
            label="Vista Previa PDF"
            :class="{ 'col-grow': $q.screen.xs }"
            :disable="cargando || !informe"
            @click="modalPdfAbierto = true"
          />
        </div>
      </div>
    </div>

    <!-- BARRA DE CORTE MENSUAL + FILTROS CONTEXTUALES POR ROL -->
    <q-card flat bordered class="modern-card corte-mensual-shell q-mb-lg no-print">
      <div class="row q-col-gutter-md items-end">
        <div class="col-12 col-sm-auto">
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
        </div>

        <!-- Filtro Sub-Gerencia TI: exclusivo DIRECTOR y ADMINISTRADOR -->
        <div v-if="esVistaGlobal" class="col-12 col-sm-6 col-md-3">
          <div class="corte-selector-zone">
            <span class="corte-selector-label">Sub-Gerencia TI</span>
            <q-select
              v-model="filtroSubGerenciaId"
              :options="areasTiActivas"
              :display-value="etiquetaSubGerenciaFiltro"
              option-value="id"
              option-label="nombre"
              emit-value
              map-options
              outlined
              dense
              clearable
              hide-bottom-space
              class="corte-select-control"
              aria-label="Filtrar por Sub-Gerencia TI"
              @update:model-value="cargarInforme"
            />
          </div>
        </div>

        <!-- Filtro Especialista del Área: exclusivo GERENTE_AREA -->
        <div v-if="esVistaGerente" class="col-12 col-sm-6 col-md-3">
          <div class="corte-selector-zone">
            <span class="corte-selector-label">Especialista del Área</span>
            <q-select
              v-model="filtroTecnicoId"
              :options="opcionesTecnicosGerente"
              :display-value="etiquetaTecnicoFiltro"
              option-value="id"
              option-label="nombre"
              emit-value
              map-options
              outlined
              dense
              clearable
              hide-bottom-space
              class="corte-select-control"
              aria-label="Filtrar por especialista del área"
              @update:model-value="cargarInforme"
            />
          </div>
        </div>

        <!-- Filtro Estado -->
        <div class="col-12 col-sm-6 col-md-2">
          <div class="corte-selector-zone">
            <span class="corte-selector-label">Estado</span>
            <q-select
              v-model="filtroEstado"
              :options="ESTADOS_DISPONIBLES"
              :display-value="filtroEstado ?? 'Todos'"
              outlined
              dense
              clearable
              hide-bottom-space
              class="corte-select-control"
              aria-label="Filtrar por estado"
              @update:model-value="cargarInforme"
            />
          </div>
        </div>

        <!-- Filtro Prioridad -->
        <div class="col-12 col-sm-6 col-md-2">
          <div class="corte-selector-zone">
            <span class="corte-selector-label">Prioridad</span>
            <q-select
              v-model="filtroPrioridad"
              :options="PRIORIDADES_DISPONIBLES"
              :display-value="filtroPrioridad ?? 'Todas'"
              outlined
              dense
              clearable
              hide-bottom-space
              class="corte-select-control"
              aria-label="Filtrar por prioridad"
              @update:model-value="cargarInforme"
            />
          </div>
        </div>

        <!-- Píldora informativa de alcance RBAC / Anti-IDOR -->
        <div class="col-12 col-md-auto q-ml-auto">
          <div class="row items-center q-gutter-xs">
            <span class="soft-badge soft-badge--primary">
              <q-icon name="verified_user" size="14px" />
              {{ etiquetaAlcanceSesion }}
            </span>
            <span class="text-caption muted tabular-nums">
              {{ rangoMesCorto }}
            </span>
          </div>
        </div>
      </div>
    </q-card>

    <!-- ESTADO DE ERROR -->
    <q-card
      v-if="errorCarga"
      flat
      bordered
      class="modern-card error-banner q-pa-md q-mb-lg no-print"
    >
      <div class="row items-center justify-between q-gutter-sm">
        <div class="row items-center q-gutter-sm">
          <q-icon name="error_outline" size="20px" color="negative" />
          <span class="text-body2 text-weight-medium">{{ errorCarga }}</span>
        </div>
        <q-btn
          flat
          dense
          no-caps
          color="negative"
          label="Reintentar"
          @click="cargarInforme"
        />
      </div>
    </q-card>

    <!-- SKELETON DE CARGA INICIAL -->
    <div v-if="cargando && !informe" class="q-gutter-y-md no-print">
      <q-card flat bordered class="modern-card q-pa-lg">
        <q-skeleton type="text" width="28%" class="q-mb-sm" />
        <q-skeleton type="text" width="60%" height="28px" class="q-mb-md" />
        <q-skeleton type="rect" height="72px" class="q-mb-md" />
        <div class="row q-col-gutter-md">
          <div v-for="n in 4" :key="n" class="col-12 col-sm-6 col-lg-3">
            <q-skeleton type="rect" height="82px" />
          </div>
        </div>
      </q-card>
      <div class="row q-col-gutter-md">
        <div class="col-12 col-lg-5">
          <q-skeleton type="rect" height="260px" />
        </div>
        <div class="col-12 col-lg-7">
          <q-skeleton type="rect" height="260px" />
        </div>
      </div>
    </div>

    <!-- CONTENIDO PRINCIPAL ADAPTADO AL ROL EN SESIÓN -->
    <div v-else-if="informe" class="q-gutter-y-lg no-print">
      <!-- =================================================================== -->
      <!-- 1. HOJA DE NARRATIVA EJECUTIVA AUTOMÁTICA + 4 KPIs TABULARES        -->
      <!-- =================================================================== -->
      <q-card flat bordered class="modern-card narrative-sheet q-pa-md q-pa-sm-lg">
        <div class="row items-start justify-between q-col-gutter-sm q-mb-md">
          <div class="col-12 col-sm row items-start no-wrap q-gutter-x-sm">
            <div class="narrative-mark" aria-hidden="true">§</div>
            <div class="min-w-0">
              <div class="section-kicker">{{ narrativaActual.kicker }}</div>
              <h2 class="narrative-headline">{{ narrativaActual.titulo }}</h2>
            </div>
          </div>
          <div class="col-12 col-sm-auto">
            <span class="soft-badge soft-badge--slate tabular-nums">
              Corte {{ etiquetaMesLargo }}
            </span>
          </div>
        </div>

        <div class="narrative-body q-pa-md q-mb-md">
          <p class="q-ma-none text-body2">{{ narrativaActual.parrafos[0] }}</p>
          <p v-if="narrativaActual.parrafos[1]" class="q-mt-xs q-mb-none text-caption muted">
            {{ narrativaActual.parrafos[1] }}
          </p>
        </div>

        <div class="row q-col-gutter-sm tabular-nums">
          <div
            v-for="kpi in tarjetasKpiPrincipales"
            :key="kpi.etiqueta"
            class="col-12 col-sm-6 col-lg-3"
          >
            <div class="kpi-pill-card" :class="`kpi-pill-card--${kpi.tono}`">
              <span class="kpi-pill-card__label">{{ kpi.etiqueta }}</span>
              <div class="kpi-pill-card__value">{{ kpi.valor }}</div>
              <span class="kpi-pill-card__sub">{{ kpi.detalle }}</span>
            </div>
          </div>
        </div>
      </q-card>

      <!-- =================================================================== -->
      <!-- 2. BLOQUE DIDÁCTICO SLA / PULSO OPERATIVO SEGÚN ROL                 -->
      <!-- =================================================================== -->

      <!-- 2.A TECNICO: Barra interactiva de desglose SLA + motivos de pausa descontados -->
      <q-card
        v-if="payloadTecnico"
        flat
        bordered
        class="modern-card q-pa-md q-pa-sm-lg"
      >
        <div class="row items-center justify-between q-col-gutter-xs q-mb-sm">
          <div class="col-12 col-sm">
            <div class="section-kicker">Desglose Auditado del Reloj SLA</div>
            <h3 class="section-title">
              Comportamiento de Meta de Resolución ({{ payloadTecnico.kpis.total_asignados }}
              tickets evaluables)
            </h3>
          </div>
          <div class="col-12 col-sm-auto">
            <span class="text-caption muted">
              Haz clic en cada segmento para inspeccionar el criterio aplicado
            </span>
          </div>
        </div>

        <div
          v-if="segmentosSlaTecnico.total > 0"
          class="sla-segmented-bar q-mb-md tabular-nums"
          role="group"
          aria-label="Segmentos de cumplimiento SLA"
        >
          <button
            v-if="segmentosSlaTecnico.enMetaSinPausa > 0"
            type="button"
            class="sla-seg sla-seg--ok"
            :class="{ 'sla-seg--active': segmentoSlaActivo === 'en_meta' }"
            :style="{ flexGrow: Math.max(1, segmentosSlaTecnico.enMetaSinPausa) }"
            @click="segmentoSlaActivo = 'en_meta'"
          >
            En meta: {{ payloadTecnico.desglose_sla.en_meta }}
            ({{ segmentosSlaTecnico.pctMeta }}%)
          </button>
          <button
            v-if="payloadTecnico.desglose_sla.pausados_descontados.tickets_con_pausa > 0"
            type="button"
            class="sla-seg sla-seg--warn"
            :class="{ 'sla-seg--active': segmentoSlaActivo === 'pausados' }"
            :style="{
              flexGrow: Math.max(
                1,
                payloadTecnico.desglose_sla.pausados_descontados.tickets_con_pausa,
              ),
            }"
            @click="segmentoSlaActivo = 'pausados'"
          >
            Con pausa: {{ payloadTecnico.desglose_sla.pausados_descontados.tickets_con_pausa }}
          </button>
          <button
            v-if="payloadTecnico.desglose_sla.fuera_de_meta > 0"
            type="button"
            class="sla-seg sla-seg--bad"
            :class="{ 'sla-seg--active': segmentoSlaActivo === 'fuera_meta' }"
            :style="{ flexGrow: Math.max(1, payloadTecnico.desglose_sla.fuera_de_meta) }"
            @click="segmentoSlaActivo = 'fuera_meta'"
          >
            Fuera de meta: {{ payloadTecnico.desglose_sla.fuera_de_meta }}
          </button>
        </div>

        <div class="pulse-detail-box q-pa-sm q-mb-md text-body2">
          {{ detalleSegmentoSlaTecnico }}
        </div>

        <div class="row q-col-gutter-sm tabular-nums">
          <div
            v-for="m in payloadTecnico.desglose_sla.pausados_descontados.por_motivo"
            :key="m.motivo"
            class="col-12 col-sm-6 col-md-3"
          >
            <div class="mini-stat-box">
              <span class="mini-stat-box__title">{{ m.motivo }}</span>
              <div class="row items-baseline justify-between q-mt-xs">
                <strong class="text-ink">{{ formatearMinutos(m.minutos) }}</strong>
                <span class="text-caption muted">{{ m.tickets }} tickets</span>
              </div>
            </div>
          </div>
        </div>
      </q-card>

      <!-- 2.B MESA_TECNICA: Embudo de Derivación Nivel 1 -> Sub-Gerencias N2 -->
      <q-card
        v-else-if="payloadMesa"
        flat
        bordered
        class="modern-card q-pa-md q-pa-sm-lg"
      >
        <div class="row items-center justify-between q-col-gutter-xs q-mb-md">
          <div class="col-12 col-sm">
            <div class="section-kicker">Embudo de Recepción y Derivación N1</div>
            <h3 class="section-title">
              Distribución de {{ payloadMesa.embudo_derivacion.ingresados_totales }} Solicitudes
              Ingresadas en el Corte
            </h3>
          </div>
          <div class="col-12 col-sm-auto">
            <span class="soft-badge soft-badge--ok tabular-nums">
              Contención FCR N1: {{ payloadMesa.kpis.pct_fcr_sobre_n1 }}%
            </span>
          </div>
        </div>

        <div class="row q-col-gutter-sm tabular-nums">
          <div class="col-12 col-sm-6 col-md-3">
            <div class="mini-stat-box mini-stat-box--highlight">
              <span class="mini-stat-box__title">TI-MT · Resueltos Directo N1</span>
              <div class="text-h6 text-weight-bold text-ink q-mt-xs">
                {{ payloadMesa.embudo_derivacion.resueltos_directo_n1 }} tickets
              </div>
              <span class="text-caption muted">
                En cola N1: {{ payloadMesa.embudo_derivacion.en_cola_n1 }} · Cancelados:
                {{ payloadMesa.embudo_derivacion.cancelados }}
              </span>
            </div>
          </div>

          <div
            v-for="sg in payloadMesa.embudo_derivacion.derivados_por_sub_gerencia"
            :key="sg.id_departamento"
            class="col-12 col-sm-6 col-md-3"
          >
            <div class="mini-stat-box">
              <span class="mini-stat-box__title">{{ sg.codigo }} · {{ sg.sub_gerencia }}</span>
              <div class="text-h6 text-weight-bold text-ink q-mt-xs">
                {{ sg.total }} derivados
              </div>
              <span class="text-caption muted">
                {{ sg.directos_catalogo }} catálogo · {{ sg.transferidos_desde_n1 }} transf. N1
              </span>
            </div>
          </div>
        </div>
      </q-card>

      <!-- 2.C GERENTE_AREA: Motivos de pausa y cuellos de botella de la sub-gerencia -->
      <q-card
        v-else-if="payloadGerente"
        flat
        bordered
        class="modern-card q-pa-md q-pa-sm-lg"
      >
        <div class="row items-center justify-between q-col-gutter-xs q-mb-md">
          <div class="col-12 col-sm">
            <div class="section-kicker">
              Control de Jurisdicción · {{ payloadGerente.kpis.codigo_sub_gerencia }}
            </div>
            <h3 class="section-title">
              Tiempo Detenido por Motivo Tipificado ({{
                formatearMinutos(payloadGerente.kpis.total_pausa_minutos)
              }}
              acumulados)
            </h3>
          </div>
          <div class="col-12 col-sm-auto">
            <span class="soft-badge soft-badge--amber tabular-nums">
              Suplencias N1: {{ payloadGerente.kpis.suplencias_recibidas }} · Reaperturas:
              {{ payloadGerente.kpis.reaperturas }}
            </span>
          </div>
        </div>

        <div class="row q-col-gutter-sm tabular-nums">
          <div
            v-for="mp in payloadGerente.motivos_pausa"
            :key="mp.motivo"
            class="col-12 col-sm-6 col-md-3"
          >
            <div class="mini-stat-box">
              <div class="row items-center justify-between q-mb-xs">
                <span class="mini-stat-box__title">{{ mp.motivo }}</span>
                <span class="soft-badge soft-badge--neutral">{{ mp.pct_minutos }}%</span>
              </div>
              <div class="text-subtitle1 text-weight-bold text-ink">
                {{ formatearMinutos(mp.minutos_totales) }}
              </div>
              <span class="text-caption muted">
                {{ mp.tickets_afectados }} tickets afectados
              </span>
            </div>
          </div>
        </div>
      </q-card>

      <!-- 2.D GLOBAL (DIRECTOR / ADMINISTRADOR): Hitos de Evolución Mensual (6 meses) -->
      <q-card
        v-else-if="payloadGlobal"
        flat
        bordered
        class="modern-card q-pa-md q-pa-sm-lg"
      >
        <div class="row items-center justify-between q-col-gutter-xs q-mb-md">
          <div class="col-12 col-sm">
            <div class="section-kicker">Pulso Histórico Institucional</div>
            <h3 class="section-title">
              Evolución Mensual de Demanda y Cumplimiento SLA (Ventana Móvil de 6 Meses)
            </h3>
          </div>
          <div class="col-12 col-sm-auto">
            <span class="soft-badge soft-badge--primary tabular-nums">
              FCR Nivel 1 Global: {{ payloadGlobal.kpis.pct_fcr_n1 }}%
            </span>
          </div>
        </div>

        <div class="row q-col-gutter-sm tabular-nums">
          <div
            v-for="mesItem in payloadGlobal.evolucion_mensual"
            :key="mesItem.periodo"
            class="col-6 col-sm-4 col-md-2"
          >
            <div
              class="mini-stat-box"
              :class="{
                'mini-stat-box--highlight': mesItem.periodo === periodoSeleccionadoClave,
              }"
            >
              <span class="mini-stat-box__title">{{ formatearPeriodoCorto(mesItem.periodo) }}</span>
              <div class="text-subtitle1 text-weight-bold text-ink q-mt-xs">
                {{ mesItem.total }} tickets
              </div>
              <span
                class="text-caption text-weight-medium"
                :class="claseTextoSla(mesItem.pct_sla_resolucion, mesItem.evaluables)"
              >
                {{ mesItem.evaluables > 0 ? `${mesItem.pct_sla_resolucion}% SLA` : 'Sin casos' }}
              </span>
            </div>
          </div>
        </div>
      </q-card>

      <!-- =================================================================== -->
      <!-- 3. MEDIDORES HORIZONTALES CON META + GRÁFICOS VECTORIALES SVG       -->
      <!-- =================================================================== -->
      <div class="row q-col-gutter-md">
        <!-- Medidores Horizontales (Bullet Meters) -->
        <div class="col-12 col-lg-5">
          <q-card flat bordered class="modern-card q-pa-md full-height column justify-between">
            <div class="q-mb-md">
              <div class="row items-center justify-between q-gutter-xs">
                <span class="section-kicker q-mb-none">Medidores Horizontales</span>
                <span class="text-caption muted tabular-nums">
                  {{ bloqueMedidores.etiquetaMeta }}
                </span>
              </div>
              <h3 class="section-title q-mt-xs">{{ bloqueMedidores.titulo }}</h3>
              <p class="text-caption muted q-ma-none">{{ bloqueMedidores.subtitulo }}</p>
            </div>

            <div v-if="bloqueMedidores.items.length === 0" class="empty-box q-pa-lg text-center">
              <span class="text-caption muted">Sin registros suficientes en el período.</span>
            </div>

            <div v-else class="q-gutter-y-md q-my-auto tabular-nums">
              <div
                v-for="med in bloqueMedidores.items"
                :key="med.id"
                class="bullet-meter"
              >
                <div class="row items-baseline justify-between q-gutter-xs q-mb-xs">
                  <div class="min-w-0 col">
                    <span class="text-body2 text-weight-medium text-ink ellipsis block">
                      {{ med.etiqueta }}
                    </span>
                    <span class="text-caption muted">{{ med.auxiliar }}</span>
                  </div>
                  <span
                    class="chip"
                    :class="med.tonoChip"
                  >
                    {{ med.valorTexto }}
                  </span>
                </div>

                <div class="bullet-meter__track">
                  <div
                    class="bullet-meter__fill"
                    :class="`bullet-meter__fill--${med.tonoChip}`"
                    :style="{ width: `${Math.min(100, Math.max(0, med.porcentajeBarra))}%` }"
                  />
                  <div
                    v-if="med.metaPct !== null"
                    class="bullet-meter__target"
                    :style="{ left: `${med.metaPct}%` }"
                    :title="`Meta: ${med.metaPct}%`"
                  />
                </div>
              </div>
            </div>
          </q-card>
        </div>

        <!-- Gráficos Estadísticos Auditados (SVG Nativos Responsivos) -->
        <div class="col-12 col-lg-7">
          <div class="row q-col-gutter-md full-height">
            <!-- Gráfico 1 -->
            <div class="col-12 col-sm-6">
              <q-card flat bordered class="modern-card q-pa-md full-height column">
                <div class="q-mb-sm">
                  <h3 class="section-title">{{ titulosGraficos.g1Titulo }}</h3>
                  <p class="text-caption muted q-ma-none">{{ titulosGraficos.g1Sub }}</p>
                </div>

                <!-- TECNICO G1: Donut por Estado -->
                <div
                  v-if="payloadTecnico"
                  class="col column items-center justify-center q-py-xs"
                >
                  <template v-if="donutTecnicoEstados.segmentos.length > 0">
                    <svg viewBox="0 0 180 180" class="chart-donut-svg" aria-hidden="true">
                      <circle
                        cx="90"
                        cy="90"
                        r="60"
                        fill="none"
                        stroke="var(--surface-subtle)"
                        stroke-width="22"
                      />
                      <circle
                        v-for="seg in donutTecnicoEstados.segmentos"
                        :key="seg.etiqueta"
                        cx="90"
                        cy="90"
                        r="60"
                        fill="none"
                        :stroke="seg.color"
                        stroke-width="22"
                        :stroke-dasharray="`${seg.longitud} ${donutTecnicoEstados.circunferencia}`"
                        :stroke-dashoffset="-seg.offset"
                        transform="rotate(-90 90 90)"
                      />
                      <text x="90" y="86" text-anchor="middle" class="donut-center-total">
                        {{ donutTecnicoEstados.total }}
                      </text>
                      <text x="90" y="104" text-anchor="middle" class="donut-center-caption">
                        tickets
                      </text>
                    </svg>
                    <div class="row justify-center q-gutter-xs q-mt-sm">
                      <span
                        v-for="seg in donutTecnicoEstados.segmentos"
                        :key="seg.etiqueta"
                        class="chart-legend-item tabular-nums"
                      >
                        <span class="chart-legend-dot" :style="{ background: seg.color }" />
                        {{ seg.etiqueta }} ({{ seg.valor }})
                      </span>
                    </div>
                  </template>
                  <div v-else class="text-caption muted">Sin tickets en el período</div>
                </div>

                <!-- MESA_TECNICA G1: Barras verticales de Embudo por Área TI -->
                <div
                  v-else-if="payloadMesa"
                  class="col column justify-end q-pt-sm"
                >
                  <svg viewBox="0 0 320 185" class="chart-svg-wide" aria-hidden="true">
                    <line x1="28" y1="150" x2="308" y2="150" class="chart-axis-line" />
                    <g v-for="(b, idx) in barrasEmbudoMesa" :key="b.codigo">
                      <rect
                        :x="b.x"
                        :y="150 - b.h"
                        :width="b.w"
                        :height="Math.max(2, b.h)"
                        rx="5"
                        :fill="idx === 0 ? 'var(--success)' : 'var(--brand-primary)'"
                      />
                      <text
                        :x="b.x + b.w / 2"
                        :y="Math.max(14, 145 - b.h)"
                        text-anchor="middle"
                        class="chart-value-label"
                      >
                        {{ b.valor }}
                      </text>
                      <text
                        :x="b.x + b.w / 2"
                        y="168"
                        text-anchor="middle"
                        class="chart-tick-label"
                      >
                        {{ b.codigo }}
                      </text>
                    </g>
                  </svg>
                </div>

                <!-- GERENTE_AREA G1: Barras agrupadas Resueltos vs Activos por Especialista -->
                <div
                  v-else-if="payloadGerente"
                  class="col column justify-between q-pt-xs"
                >
                  <template v-if="barrasEquipoGerente.length > 0">
                    <svg viewBox="0 0 320 175" class="chart-svg-wide" aria-hidden="true">
                      <line x1="20" y1="142" x2="308" y2="142" class="chart-axis-line" />
                      <g v-for="item in barrasEquipoGerente" :key="item.id">
                        <rect
                          :x="item.x"
                          :y="142 - item.hResueltos"
                          :width="item.barW"
                          :height="Math.max(2, item.hResueltos)"
                          rx="4"
                          fill="var(--brand-primary)"
                        />
                        <rect
                          :x="item.x + item.barW + 3"
                          :y="142 - item.hActivos"
                          :width="item.barW"
                          :height="Math.max(2, item.hActivos)"
                          rx="4"
                          fill="var(--warning)"
                        />
                        <text
                          :x="item.x + item.barW + 1.5"
                          y="160"
                          text-anchor="middle"
                          class="chart-tick-label"
                        >
                          {{ item.nombreCorto }}
                        </text>
                      </g>
                    </svg>
                    <div class="row justify-center q-gutter-md q-mt-xs">
                      <span class="chart-legend-item">
                        <span class="chart-legend-dot" style="background: var(--brand-primary)" />
                        Resueltos/Cerrados
                      </span>
                      <span class="chart-legend-item">
                        <span class="chart-legend-dot" style="background: var(--warning)" />
                        Activos/Pausa
                      </span>
                    </div>
                  </template>
                  <div v-else class="col row items-center justify-center text-caption muted">
                    Sin actividad registrada
                  </div>
                </div>

                <!-- GLOBAL G1: Evolución Mensual (Barras Volumen + Línea % SLA) -->
                <div
                  v-else-if="payloadGlobal"
                  class="col column justify-between q-pt-xs"
                >
                  <svg viewBox="0 0 320 175" class="chart-svg-wide" aria-hidden="true">
                    <line x1="20" y1="142" x2="306" y2="142" class="chart-axis-line" />
                    <g v-for="pt in graficoEvolucionGlobal.puntos" :key="pt.periodo">
                      <rect
                        :x="pt.x - 14"
                        :y="142 - pt.hVolumen"
                        width="28"
                        :height="Math.max(2, pt.hVolumen)"
                        rx="4"
                        fill="var(--brand-primary-soft)"
                        stroke="var(--brand-primary)"
                        stroke-width="1"
                      />
                      <text
                        :x="pt.x"
                        y="160"
                        text-anchor="middle"
                        class="chart-tick-label"
                      >
                        {{ pt.etiqueta }}
                      </text>
                    </g>
                    <polyline
                      v-if="graficoEvolucionGlobal.polyline"
                      :points="graficoEvolucionGlobal.polyline"
                      fill="none"
                      stroke="var(--brand-ink)"
                      stroke-width="2.4"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <g v-for="pt in graficoEvolucionGlobal.puntos" :key="`dot-${pt.periodo}`">
                      <circle
                        :cx="pt.x"
                        :cy="pt.ySla"
                        r="3.6"
                        fill="var(--surface-card)"
                        stroke="var(--brand-ink)"
                        stroke-width="2.2"
                      />
                      <text
                        :x="pt.x"
                        :y="Math.max(12, pt.ySla - 7)"
                        text-anchor="middle"
                        class="chart-value-label"
                      >
                        {{ pt.pctSla }}%
                      </text>
                    </g>
                  </svg>
                  <div class="row justify-center q-gutter-md q-mt-xs">
                    <span class="chart-legend-item">
                      <span class="chart-legend-dot" style="background: var(--brand-primary)" />
                      Volumen mensual
                    </span>
                    <span class="chart-legend-item">
                      <span class="chart-legend-dot" style="background: var(--brand-ink)" />
                      % SLA Resolución
                    </span>
                  </div>
                </div>
              </q-card>
            </div>

            <!-- Gráfico 2 -->
            <div class="col-12 col-sm-6">
              <q-card flat bordered class="modern-card q-pa-md full-height column">
                <div class="q-mb-sm">
                  <h3 class="section-title">{{ titulosGraficos.g2Titulo }}</h3>
                  <p class="text-caption muted q-ma-none">{{ titulosGraficos.g2Sub }}</p>
                </div>

                <!-- TECNICO G2: Barras horizontales Top Departamentos -->
                <div
                  v-if="payloadTecnico"
                  class="col column justify-center q-gutter-y-sm tabular-nums"
                >
                  <template v-if="payloadTecnico.graficos.top_departamentos.length > 0">
                    <div
                      v-for="dep in topDepartamentosTecnicoChart"
                      :key="dep.id_departamento"
                      class="hbar-row"
                    >
                      <div class="row items-center justify-between text-caption q-mb-xs">
                        <span class="text-ink text-weight-medium ellipsis col">
                          {{ dep.departamento }}
                        </span>
                        <strong class="text-ink q-ml-sm">{{ dep.cantidad }}</strong>
                      </div>
                      <div class="hbar-track">
                        <div class="hbar-fill" :style="{ width: `${dep.pct}%` }" />
                      </div>
                    </div>
                  </template>
                  <div v-else class="text-center text-caption muted">
                    Sin departamentos atendidos en el corte
                  </div>
                </div>

                <!-- MESA_TECNICA G2: Curva Diaria Apilada (FCR N1 + Derivados) -->
                <div
                  v-else-if="payloadMesa"
                  class="col column justify-between q-pt-xs"
                >
                  <template v-if="barrasCurvaDiariaMesa.length > 0">
                    <svg viewBox="0 0 320 175" class="chart-svg-wide" aria-hidden="true">
                      <line x1="16" y1="142" x2="308" y2="142" class="chart-axis-line" />
                      <g v-for="d in barrasCurvaDiariaMesa" :key="d.fecha">
                        <rect
                          :x="d.x"
                          :y="142 - d.hDerivados"
                          :width="d.w"
                          :height="Math.max(0, d.hDerivados)"
                          rx="2"
                          fill="var(--brand-primary)"
                        />
                        <rect
                          :x="d.x"
                          :y="142 - d.hDerivados - d.hFcr"
                          :width="d.w"
                          :height="Math.max(0, d.hFcr)"
                          rx="2"
                          fill="var(--success)"
                        />
                        <text
                          v-if="d.mostrarEtiqueta"
                          :x="d.x + d.w / 2"
                          y="160"
                          text-anchor="middle"
                          class="chart-tick-label"
                        >
                          {{ d.diaCorto }}
                        </text>
                      </g>
                    </svg>
                    <div class="row justify-center q-gutter-md q-mt-xs">
                      <span class="chart-legend-item">
                        <span class="chart-legend-dot" style="background: var(--success)" />
                        FCR Nivel 1
                      </span>
                      <span class="chart-legend-item">
                        <span class="chart-legend-dot" style="background: var(--brand-primary)" />
                        Derivados N2
                      </span>
                    </div>
                  </template>
                  <div v-else class="col row items-center justify-center text-caption muted">
                    Sin curva diaria en el período
                  </div>
                </div>

                <!-- GERENTE_AREA G2: Donut Motivos de Pausa SLA -->
                <div
                  v-else-if="payloadGerente"
                  class="col column items-center justify-center q-py-xs"
                >
                  <template v-if="donutGerentePausas.total > 0">
                    <svg viewBox="0 0 180 180" class="chart-donut-svg" aria-hidden="true">
                      <circle
                        cx="90"
                        cy="90"
                        r="60"
                        fill="none"
                        stroke="var(--surface-subtle)"
                        stroke-width="22"
                      />
                      <circle
                        v-for="seg in donutGerentePausas.segmentos"
                        :key="seg.etiqueta"
                        cx="90"
                        cy="90"
                        r="60"
                        fill="none"
                        :stroke="seg.color"
                        stroke-width="22"
                        :stroke-dasharray="`${seg.longitud} ${donutGerentePausas.circunferencia}`"
                        :stroke-dashoffset="-seg.offset"
                        transform="rotate(-90 90 90)"
                      />
                      <text x="90" y="86" text-anchor="middle" class="donut-center-total">
                        {{ formatearMinutos(donutGerentePausas.total) }}
                      </text>
                      <text x="90" y="104" text-anchor="middle" class="donut-center-caption">
                        en pausa
                      </text>
                    </svg>
                    <div class="row justify-center q-gutter-xs q-mt-sm">
                      <span
                        v-for="seg in donutGerentePausas.segmentos"
                        :key="seg.etiqueta"
                        class="chart-legend-item tabular-nums"
                      >
                        <span class="chart-legend-dot" :style="{ background: seg.color }" />
                        {{ seg.etiqueta }} ({{ seg.pct }}%)
                      </span>
                    </div>
                  </template>
                  <div v-else class="text-caption muted">0 minutos en pausa en el período</div>
                </div>

                <!-- GLOBAL G2: Benchmarking TI-MT vs TI-SOP vs TI-RED -->
                <div
                  v-else-if="payloadGlobal"
                  class="col column justify-between q-pt-xs"
                >
                  <svg viewBox="0 0 320 175" class="chart-svg-wide" aria-hidden="true">
                    <line x1="20" y1="142" x2="306" y2="142" class="chart-axis-line" />
                    <g v-for="b in barrasBenchmarkingGlobal" :key="b.codigo">
                      <rect
                        :x="b.x"
                        :y="142 - b.hAsig"
                        width="24"
                        :height="Math.max(2, b.hAsig)"
                        rx="4"
                        fill="var(--info)"
                      />
                      <rect
                        :x="b.x + 28"
                        :y="142 - b.hResol"
                        width="24"
                        :height="Math.max(2, b.hResol)"
                        rx="4"
                        fill="var(--brand-primary)"
                      />
                      <text
                        :x="b.x + 12"
                        :y="Math.max(13, 137 - b.hAsig)"
                        text-anchor="middle"
                        class="chart-value-label"
                      >
                        {{ Math.round(b.pctAsig) }}%
                      </text>
                      <text
                        :x="b.x + 40"
                        :y="Math.max(13, 137 - b.hResol)"
                        text-anchor="middle"
                        class="chart-value-label"
                      >
                        {{ Math.round(b.pctResol) }}%
                      </text>
                      <text
                        :x="b.x + 26"
                        y="160"
                        text-anchor="middle"
                        class="chart-tick-label"
                      >
                        {{ b.codigo }} ({{ b.total }})
                      </text>
                    </g>
                  </svg>
                  <div class="row justify-center q-gutter-md q-mt-xs">
                    <span class="chart-legend-item">
                      <span class="chart-legend-dot" style="background: var(--info)" />
                      % SLA Asignación
                    </span>
                    <span class="chart-legend-item">
                      <span class="chart-legend-dot" style="background: var(--brand-primary)" />
                      % SLA Resolución
                    </span>
                  </div>
                </div>
              </q-card>
            </div>

            <!-- Gráfico 3 (Ancho completo): exclusivo GLOBAL Top Departamentos Usuarias -->
            <div
              v-if="payloadGlobal && topDepartamentosGlobalChart.length > 0"
              class="col-12"
            >
              <q-card flat bordered class="modern-card q-pa-md">
                <div class="row items-center justify-between q-mb-sm">
                  <div>
                    <h3 class="section-title">
                      Top Unidades y Departamentos Solicitantes con Mayor Demanda
                    </h3>
                    <p class="text-caption muted q-ma-none">
                      Focalización de soporte preventivo, renovación de equipos y capacitación
                    </p>
                  </div>
                </div>
                <div class="row q-col-gutter-sm tabular-nums">
                  <div
                    v-for="dep in topDepartamentosGlobalChart"
                    :key="dep.departamento_id"
                    class="col-12 col-sm-6"
                  >
                    <div class="hbar-row">
                      <div class="row items-center justify-between text-caption q-mb-xs">
                        <span class="text-ink text-weight-medium ellipsis col">
                          {{ dep.departamento }} ·
                          <span class="muted">{{ dep.oficina }}</span>
                        </span>
                        <strong class="text-ink q-ml-sm">
                          {{ dep.total }} ({{ formatearMinutos(dep.promedio_efectivo_minutos) }})
                        </strong>
                      </div>
                      <div class="hbar-track">
                        <div class="hbar-fill" :style="{ width: `${dep.pct}%` }" />
                      </div>
                    </div>
                  </div>
                </div>
              </q-card>
            </div>
          </div>
        </div>
      </div>

      <!-- =================================================================== -->
      <!-- 4. LÍNEA DE TIEMPO CRONOLÓGICA Y SWITCH A TABLA FORMAL              -->
      <!-- =================================================================== -->
      <q-card flat bordered class="modern-card overflow-hidden">
        <div class="section-header q-pa-md">
          <div class="row items-center justify-between q-col-gutter-sm">
            <div class="col-12 col-md">
              <span class="section-kicker">Trazabilidad Paso a Paso</span>
              <h3 class="section-title">{{ encabezadoTrazabilidad.titulo }}</h3>
              <p class="text-caption muted q-ma-none">{{ encabezadoTrazabilidad.subtitulo }}</p>
            </div>

            <div class="col-12 col-md-auto">
              <div class="row items-center q-gutter-sm">
                <q-input
                  v-model="busquedaLocal"
                  outlined
                  dense
                  clearable
                  debounce="150"
                  placeholder="Filtrar folio, área o incidencia..."
                  class="trazabilidad-search"
                >
                  <template #prepend>
                    <q-icon name="search" size="18px" />
                  </template>
                </q-input>

                <div class="mode-segmented" role="group" aria-label="Modo de visualización">
                  <button
                    type="button"
                    class="mode-segmented__btn"
                    :class="{ 'mode-segmented__btn--active': modoAuditoria === 'timeline' }"
                    @click="modoAuditoria = 'timeline'"
                  >
                    Línea de Tiempo
                  </button>
                  <button
                    type="button"
                    class="mode-segmented__btn"
                    :class="{ 'mode-segmented__btn--active': modoAuditoria === 'tabla' }"
                    @click="modoAuditoria = 'tabla'"
                  >
                    Tabla Formal
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- MODO 1: LÍNEA DE TIEMPO CRONOLÓGICA -->
        <div v-if="modoAuditoria === 'timeline'" class="q-pa-md">
          <div v-if="nodosTimelineFiltrados.length === 0" class="q-pa-lg text-center">
            <span class="text-body2 muted">
              No se encontraron registros para los criterios seleccionados.
            </span>
          </div>

          <div v-else class="timeline-spine q-gutter-y-md tabular-nums">
            <div
              v-for="nodo in nodosTimelinePaginados"
              :key="nodo.key"
              class="timeline-node"
            >
              <span
                class="timeline-node__dot"
                :class="`timeline-node__dot--${nodo.semaforo}`"
              />
              <div class="timeline-node__card q-pa-md">
                <div class="row items-center justify-between q-col-gutter-xs q-mb-xs">
                  <div class="col-12 col-sm row items-center q-gutter-xs">
                    <span class="folio-pill">{{ nodo.codigo }}</span>
                    <span class="text-body2 text-weight-bold text-ink">
                      {{ nodo.titulo }}
                    </span>
                    <span v-if="nodo.subtitulo" class="text-caption muted">
                      · {{ nodo.subtitulo }}
                    </span>
                  </div>

                  <div class="col-12 col-sm-auto row items-center q-gutter-xs">
                    <PrioridadBadge v-if="nodo.prioridad" :prioridad="nodo.prioridad" compacto />
                    <span v-if="nodo.estadoTicket" class="chip" :class="claseEstado(nodo.estadoTicket)">
                      {{ nodo.estadoTicket }}
                    </span>
                    <span class="chip" :class="nodo.semaforo">
                      {{ nodo.etiquetaSemaforo }}
                    </span>
                  </div>
                </div>

                <p class="text-body2 text-ink q-my-xs">{{ nodo.descripcion }}</p>

                <div class="timeline-node__footer row items-center justify-between q-col-gutter-xs q-pt-xs q-mt-xs">
                  <div class="col-12 col-sm-auto row items-center q-gutter-md text-caption muted">
                    <span>
                      {{ nodo.metricaPrimariaLabel }}:
                      <strong class="text-ink">{{ nodo.metricaPrimariaValor }}</strong>
                    </span>
                    <span v-if="nodo.metricaSecundaria">
                      {{ nodo.metricaSecundaria }}
                    </span>
                    <span v-if="nodo.fechaTexto">{{ nodo.fechaTexto }}</span>
                  </div>

                  <div class="col-12 col-sm-4 col-md-3 row items-center no-wrap q-gutter-x-xs">
                    <span class="text-caption muted shrink-0">{{ nodo.barraLabel }}:</span>
                    <div class="hbar-track col">
                      <div
                        class="hbar-fill"
                        :class="`hbar-fill--${nodo.semaforo}`"
                        :style="{ width: `${Math.min(100, Math.max(4, nodo.pctBarra))}%` }"
                      />
                    </div>
                    <span class="text-caption text-weight-bold text-ink shrink-0">
                      {{ Math.round(nodo.pctBarra) }}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="nodosTimelineFiltrados.length > limiteTimelineVisible"
              class="text-center q-pt-sm"
            >
              <q-btn
                flat
                no-caps
                color="primary"
                :label="`Mostrar más (${nodosTimelineFiltrados.length - limiteTimelineVisible} restantes)`"
                @click="limiteTimelineVisible += 15"
              />
            </div>
          </div>
        </div>

        <!-- MODO 2: TABLA FORMAL QUASAR -->
        <div v-else>
          <q-table
            flat
            class="modern-table"
            :rows="nodosTimelineFiltrados"
            :columns="columnasTablaTrazabilidad"
            row-key="key"
            :grid="$q.screen.lt.md"
            :pagination="{ rowsPerPage: 10 }"
            :rows-per-page-options="[10, 20, 50]"
            no-data-label="Sin registros para los criterios seleccionados"
          >
            <template #body-cell-codigo="props">
              <q-td :props="props">
                <span class="folio-pill tabular-nums">{{ props.row.codigo }}</span>
              </q-td>
            </template>
            <template #body-cell-titulo="props">
              <q-td :props="props" class="celda-wrap">
                <div class="text-weight-bold text-ink">{{ props.row.titulo }}</div>
                <div v-if="props.row.subtitulo" class="text-caption muted">
                  {{ props.row.subtitulo }}
                </div>
              </q-td>
            </template>
            <template #body-cell-descripcion="props">
              <q-td :props="props" class="celda-wrap">
                <span class="text-body2 text-ink">{{ props.row.descripcion }}</span>
              </q-td>
            </template>
            <template #body-cell-metrica="props">
              <q-td :props="props">
                <div class="tabular-nums text-weight-medium text-ink">
                  {{ props.row.metricaPrimariaValor }}
                </div>
                <div v-if="props.row.metricaSecundaria" class="text-caption muted tabular-nums">
                  {{ props.row.metricaSecundaria }}
                </div>
              </q-td>
            </template>
            <template #body-cell-semaforo="props">
              <q-td :props="props">
                <div class="row items-center justify-end q-gutter-xs">
                  <PrioridadBadge
                    v-if="props.row.prioridad"
                    :prioridad="props.row.prioridad"
                    compacto
                  />
                  <span class="chip" :class="props.row.semaforo">
                    {{ props.row.etiquetaSemaforo }}
                  </span>
                </div>
              </q-td>
            </template>
          </q-table>
        </div>
      </q-card>

      <!-- =================================================================== -->
      <!-- 5. ANEXO TÉCNICO / MATRIZ COMPLEMENTARIA SEGÚN ROL                  -->
      <!-- =================================================================== -->

      <!-- 5.A TECNICO: Libro Automatizado de Hallazgos, Repuestos y No Resueltos -->
      <q-card v-if="payloadTecnico" flat bordered class="modern-card overflow-hidden">
        <div class="section-header q-pa-md row items-center justify-between q-gutter-xs">
          <div>
            <span class="section-kicker section-kicker--warn">Anexo Técnico Automatizado</span>
            <h3 class="section-title">
              Libro de Hallazgos, Pausas por Repuesto/Proveedor y Casos No Resueltos
            </h3>
          </div>
          <span class="soft-badge soft-badge--amber tabular-nums">
            {{ payloadTecnico.hallazgos_repuestos.length }} hallazgos en el período
          </span>
        </div>

        <q-table
          flat
          class="modern-table"
          :rows="payloadTecnico.hallazgos_repuestos"
          :columns="columnasHallazgosTecnico"
          row-key="id"
          :grid="$q.screen.lt.md"
          :pagination="{ rowsPerPage: 10 }"
          no-data-label="Sin bloqueos por repuestos/proveedores ni dictámenes de No Resuelto en este período"
        >
          <template #body-cell-folio="props">
            <q-td :props="props">
              <span class="folio-pill tabular-nums">{{ props.row.folio }}</span>
            </q-td>
          </template>
          <template #body-cell-detalle="props">
            <q-td :props="props" class="celda-wrap">
              <div class="text-weight-medium text-ink">
                {{ props.row.causa_raiz || props.row.observacion || props.row.catalogo_incidencia }}
              </div>
              <div class="text-caption muted">
                {{ props.row.motivo_pausa ? `Motivo pausa: ${props.row.motivo_pausa}` : 'Dictamen técnico con causa raíz' }}
              </div>
            </q-td>
          </template>
          <template #body-cell-estado="props">
            <q-td :props="props">
              <span class="chip" :class="claseEstado(props.row.estado)">
                {{ props.row.estado }}
              </span>
            </q-td>
          </template>
          <template #body-cell-prioridad="props">
            <q-td :props="props">
              <PrioridadBadge :prioridad="props.row.prioridad" compacto />
            </q-td>
          </template>
        </q-table>
      </q-card>

      <!-- 5.B GERENTE_AREA: Matriz Comparativa Completa de Técnicos del Equipo -->
      <q-card v-else-if="payloadGerente" flat bordered class="modern-card overflow-hidden">
        <div class="section-header q-pa-md row items-center justify-between q-gutter-xs">
          <div>
            <span class="section-kicker">Desempeño del Equipo</span>
            <h3 class="section-title">
              Comparativa de Especialistas — {{ payloadGerente.kpis.sub_gerencia }}
            </h3>
          </div>
          <span class="soft-badge soft-badge--slate tabular-nums">
            {{ payloadGerente.comparativa_tecnicos.length }} integrantes
          </span>
        </div>

        <q-table
          flat
          class="modern-table"
          :rows="payloadGerente.comparativa_tecnicos"
          :columns="columnasComparativaGerente"
          row-key="tecnico_id"
          :grid="$q.screen.lt.md"
          :pagination="{ rowsPerPage: 10 }"
          no-data-label="Sin especialistas registrados en esta sub-gerencia"
        >
          <template #body-cell-pct_sla_resolucion="props">
            <q-td :props="props">
              <span class="chip tabular-nums" :class="claseSemaforoPct(props.row.pct_sla_resolucion, props.row.asignados_principal)">
                {{ props.row.pct_sla_resolucion }}%
              </span>
            </q-td>
          </template>
        </q-table>
      </q-card>

      <!-- 5.C GLOBAL: Ranking de Oficinas Postales Solicitantes -->
      <q-card v-else-if="payloadGlobal" flat bordered class="modern-card overflow-hidden">
        <div class="section-header q-pa-md row items-center justify-between q-gutter-xs">
          <div>
            <span class="section-kicker">Demanda Territorial</span>
            <h3 class="section-title">
              Top Oficinas Postales Solicitantes y Cumplimiento SLA
            </h3>
          </div>
          <span class="soft-badge soft-badge--slate tabular-nums">
            {{ payloadGlobal.top_oficinas_departamentos.top_oficinas.length }} oficinas con demanda
          </span>
        </div>

        <q-table
          flat
          class="modern-table"
          :rows="payloadGlobal.top_oficinas_departamentos.top_oficinas"
          :columns="columnasTopOficinasGlobal"
          row-key="oficina_id"
          :grid="$q.screen.lt.md"
          hide-pagination
          :pagination="{ rowsPerPage: 10 }"
          no-data-label="Sin oficinas registradas en el período"
        >
          <template #body-cell-pct_sla_resolucion="props">
            <q-td :props="props">
              <span class="chip tabular-nums" :class="claseSemaforoPct(props.row.pct_sla_resolucion, props.row.total)">
                {{ props.row.pct_sla_resolucion }}%
              </span>
            </q-td>
          </template>
        </q-table>
      </q-card>
    </div>

    <!-- ===================================================================== -->
    <!-- MODAL DE VISTA PREVIA / IMPRESIÓN PDF INSTITUCIONAL                   -->
    <!-- ===================================================================== -->
    <q-dialog v-model="modalPdfAbierto" maximized transition-show="fade" transition-hide="fade">
      <div class="pdf-dialog-backdrop q-pa-sm q-pa-md-lg">
        <div class="pdf-sheet-wrapper">
          <!-- Barra superior del visor (no imprimible) -->
          <div class="pdf-toolbar row items-center justify-between q-pa-md no-print">
            <div class="row items-center q-gutter-sm">
              <span class="soft-badge soft-badge--ok">
                <span class="soft-badge__dot" />
                Expediente Institucional Listo
              </span>
              <span class="text-body2 text-weight-bold text-ink">
                {{ encabezadoVista.titulo }} · {{ etiquetaMesLargo }}
              </span>
            </div>
            <div class="row items-center q-gutter-sm">
              <q-btn
                unelevated
                no-caps
                color="primary"
                icon="print"
                label="Imprimir / Guardar PDF"
                @click="imprimirDocumentoPdf"
              />
              <q-btn
                outline
                unelevated
                no-caps
                color="secondary"
                icon="close"
                label="Cerrar"
                @click="modalPdfAbierto = false"
              />
            </div>
          </div>

          <!-- Hoja imprimible -->
          <div v-if="informe" id="areaImprimibleInforme" class="pdf-printable-sheet q-pa-md q-pa-sm-xl">
            <div class="pdf-cintillo row items-center justify-between q-col-gutter-sm q-pa-md q-mb-md">
              <div class="col-12 col-sm-7 row items-center no-wrap q-gutter-x-md">
                <div class="pdf-logo-badge">
                  <span>MPPT</span>
                  <strong>IPOSTEL</strong>
                </div>
                <div>
                  <div class="text-caption muted text-uppercase text-weight-bold">
                    República Bolivariana de Venezuela · MPPT
                  </div>
                  <div class="text-body2 text-weight-bold text-ink">
                    Instituto Postal Telegráfico de Venezuela · Dirección TIC
                  </div>
                  <div class="text-caption text-primary text-weight-bold">
                    Sistema HelpDesk TI · Auditoría Automática SLA
                  </div>
                </div>
              </div>
              <div class="col-12 col-sm-5 text-left text-sm-right tabular-nums">
                <div class="text-caption text-weight-bold text-ink">{{ codigoDocumentoPdf }}</div>
                <div class="text-caption muted">Período: {{ rangoMesCorto }}</div>
                <div class="text-caption muted">
                  Zona horaria: {{ informe.meta.zona_horaria }}
                </div>
              </div>
            </div>

            <div class="q-pb-sm q-mb-md pdf-title-divider">
              <div class="section-kicker">{{ narrativaActual.kicker }}</div>
              <h2 class="text-h6 q-ma-none text-ink">{{ narrativaActual.titulo }}</h2>
            </div>

            <!-- 1. Narrativa -->
            <div class="q-mb-md">
              <div class="text-caption text-uppercase text-weight-bold text-ink q-mb-xs">
                1. Síntesis Ejecutiva Auditada
              </div>
              <div class="narrative-body q-pa-sm text-body2">
                {{ narrativaActual.parrafos.join(' ') }}
              </div>
            </div>

            <!-- 2. Cuadro KPIs -->
            <div class="q-mb-md">
              <div class="text-caption text-uppercase text-weight-bold text-ink q-mb-xs">
                2. Indicadores Oficiales del Período
              </div>
              <div class="row q-col-gutter-sm tabular-nums">
                <div
                  v-for="kpi in tarjetasKpiPrincipales"
                  :key="`pdf-${kpi.etiqueta}`"
                  class="col-6 col-sm-3"
                >
                  <div class="kpi-pill-card">
                    <span class="kpi-pill-card__label">{{ kpi.etiqueta }}</span>
                    <div class="kpi-pill-card__value">{{ kpi.valor }}</div>
                    <span class="kpi-pill-card__sub">{{ kpi.detalle }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 3. Trazabilidad tabular (primeros 25 registros) -->
            <div class="q-mb-lg">
              <div class="text-caption text-uppercase text-weight-bold text-ink q-mb-xs">
                3. {{ encabezadoTrazabilidad.titulo }}
              </div>
              <table class="pdf-formal-table tabular-nums">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Unidad / Responsable</th>
                    <th>Detalle Operativo</th>
                    <th>Métrica SLA</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="fila in nodosTimelineFiltrados.slice(0, 25)" :key="`pdf-row-${fila.key}`">
                    <td class="text-weight-bold">{{ fila.codigo }}</td>
                    <td>
                      <div>{{ fila.titulo }}</div>
                      <div v-if="fila.subtitulo" class="muted">{{ fila.subtitulo }}</div>
                    </td>
                    <td>{{ fila.descripcion }}</td>
                    <td>{{ fila.metricaPrimariaValor }}</td>
                    <td>{{ fila.etiquetaSemaforo }}</td>
                  </tr>
                  <tr v-if="nodosTimelineFiltrados.length === 0">
                    <td colspan="5" class="text-center muted">
                      Sin registros en el período seleccionado.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- 4. Firmas -->
            <div class="row q-col-gutter-lg q-pt-lg text-center pdf-signatures">
              <div class="col-4">
                <div class="pdf-sign-line q-pt-xs">
                  <div class="text-caption text-weight-bold text-ink">
                    {{ authStore.usuario?.nombre ?? 'Responsable TI' }}
                  </div>
                  <div class="text-caption muted">
                    Elaborado por · {{ etiquetaAlcanceSesion }}
                  </div>
                </div>
              </div>
              <div class="col-4">
                <div class="pdf-sign-line q-pt-xs">
                  <div class="text-caption text-weight-bold text-ink">
                    Supervisión de Gestión TI
                  </div>
                  <div class="text-caption muted">Revisado y Validado SLA</div>
                </div>
              </div>
              <div class="col-4">
                <div class="pdf-sign-line q-pt-xs">
                  <div class="text-caption text-weight-bold text-ink">
                    Dirección General TIC
                  </div>
                  <div class="text-caption muted">Conformidad Institucional IPOSTEL</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import PrioridadBadge from '@/components/common/PrioridadBadge.vue';
import SelectorMesCalendario from '@/components/common/SelectorMesCalendario.vue';
import {
  ESTADOS_DISPONIBLES,
  ESTADO_CLASS,
  NOMBRES_MESES,
  NOMBRES_MESES_CORTOS,
  PRIORIDADES_DISPONIBLES,
  calcularRangoMesCalendario,
} from '@/composables/useTickets';
import type {
  EstadoTicket,
  InformeGestionGerenteAreaPayload,
  InformeGestionGlobalPayload,
  InformeGestionMesaTecnicaPayload,
  InformeGestionTecnicoPayload,
  InformesGestionResponse,
  Prioridad,
} from '@/models/types';
import { useAuthStore } from '@/stores/authStore';
import { esPeticionCancelada, useTicketStore } from '@/stores/ticketStore';
import { useDepartmentsStore } from '@/stores/useDepartmentsStore';
import { ordenarPorTexto } from '@/utils/ordenarOpciones';

const $q = useQuasar();
const authStore = useAuthStore();
const ticketStore = useTicketStore();
const departmentsStore = useDepartmentsStore();

const ahoraSistema = new Date();
const anioActualSistema = ahoraSistema.getFullYear();
const mesActualSistema = ahoraSistema.getMonth();

const anioSeleccionado = ref<number>(anioActualSistema);
const mesSeleccionado = ref<number>(mesActualSistema);

const filtroSubGerenciaId = ref<number | null>(null);
const filtroTecnicoId = ref<number | null>(null);
const filtroEstado = ref<EstadoTicket | null>(null);
const filtroPrioridad = ref<Prioridad | null>(null);

const busquedaLocal = ref('');
const modoAuditoria = ref<'timeline' | 'tabla'>('timeline');
const segmentoSlaActivo = ref<'en_meta' | 'pausados' | 'fuera_meta'>('en_meta');
const limiteTimelineVisible = ref(15);
const modalPdfAbierto = ref(false);

const cargando = ref(false);
const errorCarga = ref<string | null>(null);
const informe = ref<InformesGestionResponse | null>(null);

const esMesActual = computed(
  () => anioSeleccionado.value === anioActualSistema && mesSeleccionado.value === mesActualSistema,
);

const rangoMesActual = computed(() =>
  calcularRangoMesCalendario(anioSeleccionado.value, mesSeleccionado.value),
);

const etiquetaMesLargo = computed(
  () => `${NOMBRES_MESES[mesSeleccionado.value] ?? ''} ${anioSeleccionado.value}`,
);

const periodoSeleccionadoClave = computed(
  () => `${anioSeleccionado.value}-${String(mesSeleccionado.value + 1).padStart(2, '0')}`,
);

const rangoMesCorto = computed(() => {
  const ultimoDia = new Date(anioSeleccionado.value, mesSeleccionado.value + 1, 0).getDate();
  const mesCorto = NOMBRES_MESES_CORTOS[mesSeleccionado.value] ?? '';
  return `01–${String(ultimoDia).padStart(2, '0')} ${mesCorto} ${anioSeleccionado.value}`;
});

const esVistaGlobal = computed(
  () => authStore.role === 'DIRECTOR' || authStore.role === 'ADMINISTRADOR',
);
const esVistaGerente = computed(() => authStore.role === 'GERENTE_AREA');

// Type guards reactivos por vista retornada desde el backend
const payloadTecnico = computed<InformeGestionTecnicoPayload | null>(() =>
  informe.value?.meta.vista === 'TECNICO'
    ? (informe.value.payload as InformeGestionTecnicoPayload)
    : null,
);

const payloadMesa = computed<InformeGestionMesaTecnicaPayload | null>(() =>
  informe.value?.meta.vista === 'MESA_TECNICA'
    ? (informe.value.payload as InformeGestionMesaTecnicaPayload)
    : null,
);

const payloadGerente = computed<InformeGestionGerenteAreaPayload | null>(() =>
  informe.value?.meta.vista === 'GERENTE_AREA'
    ? (informe.value.payload as InformeGestionGerenteAreaPayload)
    : null,
);

const payloadGlobal = computed<InformeGestionGlobalPayload | null>(() =>
  informe.value?.meta.vista === 'GLOBAL'
    ? (informe.value.payload as InformeGestionGlobalPayload)
    : null,
);

function normalizarClave(valor: string | null | undefined): string {
  return (valor ?? '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const areasTiActivas = computed(() =>
  ordenarPorTexto(
    departmentsStore.departments.filter(
      (d) => d.is_activo && normalizarClave(d.tipo_departamento) === 'SUB-GERENCIA TI',
    ),
    (d) => d.nombre,
  ),
);

const etiquetaSubGerenciaFiltro = computed(() => {
  if (filtroSubGerenciaId.value === null) return 'Todas las Sub-Gerencias';
  return (
    areasTiActivas.value.find((d) => d.id === filtroSubGerenciaId.value)?.nombre ??
    'Todas las Sub-Gerencias'
  );
});

const opcionesTecnicosGerente = computed(() => {
  const desdeStore = ticketStore.tecnicosDisponibles.map((t) => ({
    id: t.id,
    nombre: t.nombre_completo,
  }));
  if (desdeStore.length > 0) return ordenarPorTexto(desdeStore, (t) => t.nombre);
  if (payloadGerente.value) {
    return ordenarPorTexto(
      payloadGerente.value.comparativa_tecnicos.map((t) => ({
        id: t.tecnico_id,
        nombre: t.tecnico,
      })),
      (t) => t.nombre,
    );
  }
  return [];
});

const etiquetaTecnicoFiltro = computed(() => {
  if (filtroTecnicoId.value === null) return 'Todo el equipo';
  return (
    opcionesTecnicosGerente.value.find((t) => t.id === filtroTecnicoId.value)?.nombre ??
    'Todo el equipo'
  );
});

const etiquetaAlcanceSesion = computed(() => {
  const rol = authStore.role;
  const user = authStore.usuario;
  if (rol === 'TECNICO') {
    return `Especialista: ${user?.nombre ?? 'Sesión Activa'}`;
  }
  if (rol === 'MESA_TECNICA') {
    return 'Alcance Nivel 1 · TI-MT';
  }
  if (rol === 'GERENTE_AREA') {
    const cod =
      payloadGerente.value?.kpis.codigo_sub_gerencia ??
      informe.value?.meta.filtros_aplicados.codigo_sub_gerencia;
    return cod ? `Sub-Gerencia ${cod}` : 'Mi Sub-Gerencia TI';
  }
  if (filtroSubGerenciaId.value !== null) {
    const d = areasTiActivas.value.find((x) => x.id === filtroSubGerenciaId.value);
    return d ? `Filtro: ${d.codigo}` : 'Sub-Gerencia Filtrada';
  }
  return 'Alcance Institucional 360°';
});

const encabezadoVista = computed(() => {
  const rol = authStore.role;
  if (rol === 'TECNICO') {
    return {
      titulo: 'Informe Personal de Gestión y Trazabilidad SLA',
      subtitulo:
        'Expediente individual auditado desde bitácora: cumplimiento SLA neto, pausas descontadas, dependencias atendidas y hallazgos.',
    };
  }
  if (rol === 'MESA_TECNICA') {
    return {
      titulo: 'Informe de Gestión Nivel 1 · Triaje, FCR y Gobernanza',
      subtitulo:
        'Auditoría operativa de recepción global, resolución en primer contacto (TI-MT), embudo de derivación, suplencias y cierres.',
    };
  }
  if (rol === 'GERENTE_AREA') {
    return {
      titulo: 'Informe de Gestión de Sub-Gerencia TI',
      subtitulo:
        'Balance auditado del equipo de especialistas, tiempos efectivos y de apoyo, motivos de pausa y control jurisdiccional.',
    };
  }
  return {
    titulo: 'Informe Ejecutivo de Gestión Tecnológica 360°',
    subtitulo:
      'Memoria consolidada DTIC: evolución mensual, benchmarking TI-MT · TI-SOP · TI-RED, demanda por oficina y salud SLA por sub-gerencia.',
  };
});

function formatearMinutos(minutos: number): string {
  const valor = Math.max(0, Number(minutos ?? 0));
  if (valor < 60) return `${Math.round(valor)} min`;
  const horas = Math.floor(valor / 60);
  const resto = Math.round(valor % 60);
  return resto > 0 ? `${horas}h ${resto}m` : `${horas}h`;
}

function formatearFechaHoraCorta(iso: string | null | undefined): string {
  if (!iso) return '—';
  const fecha = new Date(iso);
  if (!Number.isFinite(fecha.getTime())) return iso.slice(0, 16);
  const dd = String(fecha.getDate()).padStart(2, '0');
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const yyyy = fecha.getFullYear();
  const hh = String(fecha.getHours()).padStart(2, '0');
  const min = String(fecha.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} · ${hh}:${min}`;
}

function formatearPeriodoCorto(periodoYm: string): string {
  const [aStr, mStr] = periodoYm.split('-');
  const idx = Number(mStr) - 1;
  const mes = NOMBRES_MESES_CORTOS[idx] ?? mStr;
  return `${mes} ${aStr}`;
}

function claseEstado(estado: EstadoTicket): string {
  return ESTADO_CLASS[estado] ?? 'neutral';
}

function claseSemaforoPct(pct: number, muestra: number, meta = 85): 'ok' | 'warn' | 'bad' | 'neutral' {
  if (muestra <= 0) return 'neutral';
  if (pct >= meta) return 'ok';
  if (pct >= meta - 12) return 'warn';
  return 'bad';
}

function claseTextoSla(pct: number, muestra: number): string {
  if (muestra <= 0) return 'muted';
  if (pct >= 85) return 'text-positive';
  if (pct >= 73) return 'text-warning';
  return 'text-negative';
}

// ============================================================================
// 1. NARRATIVA EJECUTIVA AUTOMÁTICA Y 4 TARJETAS KPI POR ROL
// ============================================================================

const narrativaActual = computed(() => {
  const periodo = etiquetaMesLargo.value;

  if (payloadTecnico.value) {
    const k = payloadTecnico.value.kpis;
    const d = payloadTecnico.value.desglose_sla;
    const nombre = authStore.usuario?.nombre ?? 'el especialista en sesión';
    return {
      kicker: `Expediente Técnico Individual · ${informe.value?.meta.filtros_aplicados.codigo_sub_gerencia ?? 'TI'}`,
      titulo: `Resumen Cronológico de Intervenciones — ${nombre}`,
      parrafos: [
        `Durante ${periodo}, ${nombre} gestionó ${k.total_asignados} tickets principales evaluables (${k.resueltos_cerrados} resueltos/cerrados, ${k.en_atencion_activos} en atención activa y ${k.en_espera} en espera), registrando un cumplimiento de ${k.pct_sla_resolucion}% en SLA de Resolución con un promedio neto de ${formatearMinutos(k.promedio_efectivo_minutos)} por caso.`,
        `Se descontaron ${formatearMinutos(d.pausados_descontados.total_minutos_descontados)} de pausa justificada en ${d.pausados_descontados.tickets_con_pausa} tickets${k.participaciones_apoyo > 0 ? ` y se aportaron ${formatearMinutos(k.minutos_efectivos_apoyo)} adicionales en ${k.participaciones_apoyo} colaboraciones como técnico de apoyo` : ''}.`,
      ],
    };
  }

  if (payloadMesa.value) {
    const k = payloadMesa.value.kpis;
    return {
      kicker: 'Expediente de Triaje y Gobernanza · Nivel 1 (TI-MT)',
      titulo: 'Auditoría de Recepción Global, Resolución FCR y Control de Calidad',
      parrafos: [
        `En ${periodo}, Mesa Técnica recibió ${k.total_ingresados_periodo} solicitudes y contuvo en Nivel 1 un total de ${k.resueltos_fcr_n1} sobre ${k.alcance_n1_ti_mt} casos TI-MT (${k.pct_fcr_sobre_n1}% FCR Nivel 1 · ${k.pct_fcr_global}% sobre la demanda global), con un tiempo promedio de triaje/asignación de ${formatearMinutos(k.promedio_triaje_asignacion_minutos)}.`,
        `En funciones de gobernanza operativa se auditaron ${k.suplencias_ejecutadas} asignaciones en suplencia, ${k.reaperturas} reaperturas (${k.tasa_reapertura_pct}%), ${k.cierres_confirmados} cierres confirmados (${k.pct_conformidad_usuario}% conformidad) y ${k.cierres_administrativos} cierres administrativos.`,
      ],
    };
  }

  if (payloadGerente.value) {
    const k = payloadGerente.value.kpis;
    return {
      kicker: `Expediente de Supervisión Departamental · ${k.codigo_sub_gerencia}`,
      titulo: `Balance Auditado de Equipo y SLAs — ${k.sub_gerencia}`,
      parrafos: [
        `En el corte ${periodo}, la unidad ${k.sub_gerencia} (${k.codigo_sub_gerencia}) procesó ${k.total_tickets} solicitudes (${k.evaluables} evaluables, ${k.resueltos_cerrados} resueltas/cerradas, ${k.activos} activas y ${k.en_espera} en pausa), alcanzando ${k.pct_sla_asignacion}% en SLA de Asignación y ${k.pct_sla_resolucion}% en SLA de Resolución.`,
        `El tiempo efectivo promedio se ubicó en ${formatearMinutos(k.promedio_efectivo_minutos)}, acumulando ${formatearMinutos(k.total_pausa_minutos)} de reloj detenido tipificado, ${k.suplencias_recibidas} suplencias desde Nivel 1 y ${k.reaperturas} reaperturas.`,
      ],
    };
  }

  const k = payloadGlobal.value?.kpis;
  return {
    kicker: 'Expediente Maestro Institucional · Dirección TIC',
    titulo: 'Memoria Auditada de Gestión Tecnológica y Cumplimiento SLA',
    parrafos: [
      `Durante ${periodo}, la gestión tecnológica consolidó ${k?.total_tickets ?? 0} tickets registrados (${k?.evaluables ?? 0} evaluables, ${k?.resueltos_cerrados ?? 0} resueltos/cerrados, ${k?.activos ?? 0} activos y ${k?.en_espera ?? 0} en espera), alcanzando ${k?.pct_sla_asignacion ?? 0}% en SLA de Asignación y ${k?.pct_sla_resolucion ?? 0}% en SLA de Resolución Efectiva.`,
      `La contención en primer nivel se situó en ${k?.pct_fcr_n1 ?? 0}%, con ${k?.pct_conformidad_usuario ?? 0}% de conformidad usuaria, ${k?.tasa_reapertura_pct ?? 0}% de tasa de reapertura y ${k?.total_suplencias ?? 0} actuaciones por suplencia.`,
    ],
  };
});

interface TarjetaKpiVista {
  etiqueta: string;
  valor: string;
  detalle: string;
  tono: 'primary' | 'ok' | 'warn' | 'neutral';
}

const tarjetasKpiPrincipales = computed<TarjetaKpiVista[]>(() => {
  if (payloadTecnico.value) {
    const k = payloadTecnico.value.kpis;
    return [
      {
        etiqueta: 'Tickets Asignados',
        valor: `${k.total_asignados}`,
        detalle: `${k.resueltos_cerrados} resueltos · ${k.en_atencion_activos} activos`,
        tono: 'neutral',
      },
      {
        etiqueta: 'SLA Resolución Neta',
        valor: `${k.pct_sla_resolucion}%`,
        detalle: `Prom. efectivo: ${formatearMinutos(k.promedio_efectivo_minutos)}`,
        tono: k.pct_sla_resolucion >= 85 ? 'ok' : 'warn',
      },
      {
        etiqueta: 'Pausas Descontadas',
        valor: formatearMinutos(k.total_pausa_minutos),
        detalle: `${k.en_espera} en espera actualmente`,
        tono: 'primary',
      },
      {
        etiqueta: 'Colaboración Apoyo',
        valor: `${k.participaciones_apoyo} casos`,
        detalle: `${formatearMinutos(k.minutos_efectivos_apoyo)} efectivos aportados`,
        tono: 'neutral',
      },
    ];
  }

  if (payloadMesa.value) {
    const k = payloadMesa.value.kpis;
    return [
      {
        etiqueta: 'Demanda Ingresada',
        valor: `${k.total_ingresados_periodo}`,
        detalle: `${k.alcance_n1_ti_mt} en alcance Nivel 1 (TI-MT)`,
        tono: 'neutral',
      },
      {
        etiqueta: 'Resolución FCR N1',
        valor: `${k.resueltos_fcr_n1} (${k.pct_fcr_sobre_n1}%)`,
        detalle: `${k.pct_fcr_global}% del volumen total TI`,
        tono: k.pct_fcr_sobre_n1 >= 80 ? 'ok' : 'primary',
      },
      {
        etiqueta: 'SLA Triaje / Asignación',
        valor: `${k.pct_sla_asignacion_n1}%`,
        detalle: `Prom. despacho: ${formatearMinutos(k.promedio_triaje_asignacion_minutos)}`,
        tono: k.pct_sla_asignacion_n1 >= 85 ? 'ok' : 'warn',
      },
      {
        etiqueta: 'Gobernanza y Cierres',
        valor: `${k.pct_conformidad_usuario}% conf.`,
        detalle: `${k.suplencias_ejecutadas} supl. · ${k.reaperturas} reap. · ${k.cierres_administrativos} admin.`,
        tono: 'primary',
      },
    ];
  }

  if (payloadGerente.value) {
    const k = payloadGerente.value.kpis;
    return [
      {
        etiqueta: `Volumen ${k.codigo_sub_gerencia}`,
        valor: `${k.total_tickets}`,
        detalle: `${k.resueltos_cerrados} resueltos · ${k.activos} activos · ${k.en_espera} espera`,
        tono: 'neutral',
      },
      {
        etiqueta: 'SLA Asignación Área',
        valor: `${k.pct_sla_asignacion}%`,
        detalle: `Prom.: ${formatearMinutos(k.promedio_asignacion_minutos)}`,
        tono: k.pct_sla_asignacion >= 85 ? 'ok' : 'warn',
      },
      {
        etiqueta: 'SLA Resolución Área',
        valor: `${k.pct_sla_resolucion}%`,
        detalle: `Prom. efectivo: ${formatearMinutos(k.promedio_efectivo_minutos)}`,
        tono: k.pct_sla_resolucion >= 85 ? 'ok' : 'warn',
      },
      {
        etiqueta: 'Pausa Acumulada',
        valor: formatearMinutos(k.total_pausa_minutos),
        detalle: `${k.suplencias_recibidas} suplencias · ${k.reaperturas} reaperturas`,
        tono: 'primary',
      },
    ];
  }

  const k = payloadGlobal.value?.kpis;
  return [
    {
      etiqueta: 'Total Auditado',
      valor: `${k?.total_tickets ?? 0}`,
      detalle: `${k?.evaluables ?? 0} evaluables · ${k?.resueltos_cerrados ?? 0} resueltos`,
      tono: 'neutral',
    },
    {
      etiqueta: 'SLA Asignación Global',
      valor: `${k?.pct_sla_asignacion ?? 0}%`,
      detalle: `Prom.: ${formatearMinutos(k?.promedio_asignacion_minutos ?? 0)}`,
      tono: (k?.pct_sla_asignacion ?? 0) >= 85 ? 'ok' : 'warn',
    },
    {
      etiqueta: 'SLA Resolución Global',
      valor: `${k?.pct_sla_resolucion ?? 0}%`,
      detalle: `Prom. efectivo: ${formatearMinutos(k?.promedio_efectivo_minutos ?? 0)}`,
      tono: (k?.pct_sla_resolucion ?? 0) >= 85 ? 'ok' : 'warn',
    },
    {
      etiqueta: 'Calidad y Conformidad',
      valor: `${k?.pct_conformidad_usuario ?? 0}%`,
      detalle: `Reapertura: ${k?.tasa_reapertura_pct ?? 0}% · Supl.: ${k?.total_suplencias ?? 0}`,
      tono: 'primary',
    },
  ];
});

// ============================================================================
// 2. SEGMENTOS SLA INTERACTIVOS (TECNICO)
// ============================================================================

const segmentosSlaTecnico = computed(() => {
  const d = payloadTecnico.value?.desglose_sla;
  const total = payloadTecnico.value?.kpis.total_asignados ?? 0;
  if (!d || total <= 0) {
    return { total: 0, enMetaSinPausa: 0, pctMeta: 0 };
  }
  const pctMeta = Math.round((d.en_meta * 1000) / total) / 10;
  const enMetaSinPausa = Math.max(
    1,
    d.en_meta - Math.min(d.en_meta, d.pausados_descontados.tickets_con_pausa),
  );
  return { total, enMetaSinPausa, pctMeta };
});

const detalleSegmentoSlaTecnico = computed(() => {
  const d = payloadTecnico.value?.desglose_sla;
  if (!d) return '';
  if (segmentoSlaActivo.value === 'pausados') {
    const activos = d.pausados_descontados.por_motivo
      .filter((m) => m.tickets > 0 || m.minutos > 0)
      .map((m) => `${m.motivo}: ${m.tickets} tickets (${formatearMinutos(m.minutos)})`);
    return activos.length > 0
      ? `Pausas justificadas descontadas del reloj SLA → ${activos.join(' · ')}.`
      : 'No se registraron minutos de pausa en los tickets principales del período.';
  }
  if (segmentoSlaActivo.value === 'fuera_meta') {
    return `${d.fuera_de_meta} tickets superaron la ventana neta de resolución (tiempo efectivo en estado En Progreso mayor a la meta de su prioridad).`;
  }
  return `${d.en_meta} tickets se mantienen o cerraron dentro de la ventana meta neta de resolución de su prioridad SLA.`;
});

// ============================================================================
// 3. MEDIDORES HORIZONTALES Y GRÁFICOS VECTORIALES SVG
// ============================================================================

interface ItemMedidorHorizontal {
  id: string;
  etiqueta: string;
  auxiliar: string;
  valorTexto: string;
  porcentajeBarra: number;
  metaPct: number | null;
  tonoChip: 'ok' | 'warn' | 'bad' | 'info' | 'neutral';
}

const bloqueMedidores = computed<{
  titulo: string;
  subtitulo: string;
  etiquetaMeta: string;
  items: ItemMedidorHorizontal[];
}>(() => {
  if (payloadTecnico.value) {
    const lista = payloadTecnico.value.graficos.top_departamentos.slice(0, 6);
    const maxCant = Math.max(1, ...lista.map((d) => d.cantidad));
    return {
      titulo: 'Principales Dependencias Atendidas',
      subtitulo: 'Concentración operativa del especialista por unidad solicitante',
      etiquetaMeta: 'Distribución relativa',
      items: lista.map((d) => ({
        id: `dep-${d.id_departamento}`,
        etiqueta: d.departamento,
        auxiliar: d.oficina,
        valorTexto: `${d.cantidad} casos`,
        porcentajeBarra: (d.cantidad * 100) / maxCant,
        metaPct: null,
        tonoChip: 'info',
      })),
    };
  }

  if (payloadMesa.value) {
    const k = payloadMesa.value.kpis;
    const estabilidad = Math.max(0, Math.round((100 - k.tasa_reapertura_pct) * 100) / 100);
    return {
      titulo: 'Indicadores de Eficiencia Nivel 1 (TI-MT)',
      subtitulo: 'Desempeño frente a meta institucional del 85%',
      etiquetaMeta: 'Marca vertical = Meta 85%',
      items: [
        {
          id: 'mt-fcr',
          etiqueta: 'Contención FCR sobre Alcance N1',
          auxiliar: `${k.resueltos_fcr_n1} de ${k.alcance_n1_ti_mt} casos TI-MT`,
          valorTexto: `${k.pct_fcr_sobre_n1}%`,
          porcentajeBarra: k.pct_fcr_sobre_n1,
          metaPct: 85,
          tonoChip: claseSemaforoPct(k.pct_fcr_sobre_n1, k.alcance_n1_ti_mt, 85),
        },
        {
          id: 'mt-asig',
          etiqueta: 'Cumplimiento SLA Triaje y Asignación',
          auxiliar: `Prom. ${formatearMinutos(k.promedio_triaje_asignacion_minutos)}`,
          valorTexto: `${k.pct_sla_asignacion_n1}%`,
          porcentajeBarra: k.pct_sla_asignacion_n1,
          metaPct: 85,
          tonoChip: claseSemaforoPct(k.pct_sla_asignacion_n1, k.total_ingresados_periodo, 85),
        },
        {
          id: 'mt-conf',
          etiqueta: 'Conformidad Usuaria en Cierres',
          auxiliar: `${k.cierres_confirmados} confirmados · ${k.cierres_administrativos} admin.`,
          valorTexto: `${k.pct_conformidad_usuario}%`,
          porcentajeBarra: k.pct_conformidad_usuario,
          metaPct: 85,
          tonoChip: claseSemaforoPct(k.pct_conformidad_usuario, k.cierres_confirmados, 85),
        },
        {
          id: 'mt-calidad',
          etiqueta: 'Estabilidad sin Reapertura',
          auxiliar: `${k.reaperturas} reaperturas en el período`,
          valorTexto: `${estabilidad}%`,
          porcentajeBarra: estabilidad,
          metaPct: 90,
          tonoChip: claseSemaforoPct(estabilidad, k.total_ingresados_periodo, 90),
        },
      ],
    };
  }

  if (payloadGerente.value) {
    const lista = payloadGerente.value.comparativa_tecnicos.slice(0, 6);
    return {
      titulo: `Cumplimiento SLA por Especialista (${payloadGerente.value.kpis.codigo_sub_gerencia})`,
      subtitulo: 'Efectividad individual de resolución neta frente a meta del 85%',
      etiquetaMeta: 'Marca vertical = Meta 85%',
      items: lista.map((t) => ({
        id: `tec-${t.tecnico_id}`,
        etiqueta: t.tecnico,
        auxiliar: `${t.resueltos_cerrados}/${t.asignados_principal} resueltos · ${formatearMinutos(t.minutos_efectivos_totales)} totales`,
        valorTexto: `${t.pct_sla_resolucion}%`,
        porcentajeBarra: t.pct_sla_resolucion,
        metaPct: 85,
        tonoChip: claseSemaforoPct(t.pct_sla_resolucion, t.asignados_principal, 85),
      })),
    };
  }

  const oficinas = payloadGlobal.value?.top_oficinas_departamentos.top_oficinas.slice(0, 6) ?? [];
  return {
    titulo: 'Salud SLA en Principales Oficinas Postales',
    subtitulo: 'Cumplimiento de resolución en las sedes con mayor demanda del corte',
    etiquetaMeta: 'Marca vertical = Meta 85%',
    items: oficinas.map((o) => ({
      id: `ofi-${o.oficina_id}`,
      etiqueta: `${o.codigo_oficina} · ${o.oficina}`,
      auxiliar: `${o.total} tickets (${o.resueltos_cerrados} resueltos)`,
      valorTexto: `${o.pct_sla_resolucion}%`,
      porcentajeBarra: o.pct_sla_resolucion,
      metaPct: 85,
      tonoChip: claseSemaforoPct(o.pct_sla_resolucion, o.total, 85),
    })),
  };
});

const titulosGraficos = computed(() => {
  if (payloadTecnico.value) {
    return {
      g1Titulo: 'Distribución por Estado',
      g1Sub: 'Composición actual de la bitácora del especialista',
      g2Titulo: 'Volumen por Dependencia',
      g2Sub: 'Unidades solicitantes con más atenciones',
    };
  }
  if (payloadMesa.value) {
    return {
      g1Titulo: 'Embudo por Sub-Gerencia TI',
      g1Sub: 'Contención TI-MT vs. derivación especializada',
      g2Titulo: 'Curva Diaria de Recepción',
      g2Sub: 'FCR Nivel 1 vs. casos derivados por jornada',
    };
  }
  if (payloadGerente.value) {
    return {
      g1Titulo: 'Carga por Especialista',
      g1Sub: 'Resueltos/Cerrados vs. Activos y En Espera',
      g2Titulo: 'Peso por Motivo de Pausa',
      g2Sub: 'Distribución de minutos detenidos en el área',
    };
  }
  return {
    g1Titulo: 'Evolución Mensual (6 Meses)',
    g1Sub: 'Volumen de tickets vs. % SLA Resolución',
    g2Titulo: 'Benchmarking TI-MT · TI-SOP · TI-RED',
    g2Sub: '% SLA Asignación vs. % SLA Resolución',
  };
});

const PALETA_DONUT_TOKENS = [
  'var(--brand-primary)',
  'var(--info)',
  'var(--success)',
  'var(--warning)',
  'var(--danger)',
  'var(--st-cerrado)',
];

function construirSegmentosDonut(
  entradas: Array<{ etiqueta: string; valor: number }>,
  radio = 60,
) {
  const circunferencia = 2 * Math.PI * radio;
  const filtradas = entradas.filter((e) => e.valor > 0);
  const total = filtradas.reduce((acc, e) => acc + e.valor, 0);
  let acumulado = 0;
  const segmentos = filtradas.map((e, idx) => {
    const longitud = total > 0 ? (e.valor / total) * circunferencia : 0;
    const pct = total > 0 ? Math.round((e.valor * 1000) / total) / 10 : 0;
    const seg = {
      etiqueta: e.etiqueta,
      valor: e.valor,
      pct,
      longitud,
      offset: acumulado,
      color: PALETA_DONUT_TOKENS[idx % PALETA_DONUT_TOKENS.length] ?? 'var(--brand-primary)',
    };
    acumulado += longitud;
    return seg;
  });
  return { circunferencia, total, segmentos };
}

const donutTecnicoEstados = computed(() =>
  construirSegmentosDonut(
    (payloadTecnico.value?.graficos.por_estado ?? []).map((e) => ({
      etiqueta: e.estado,
      valor: e.cantidad,
    })),
  ),
);

const topDepartamentosTecnicoChart = computed(() => {
  const lista = (payloadTecnico.value?.graficos.top_departamentos ?? []).slice(0, 5);
  const max = Math.max(1, ...lista.map((d) => d.cantidad));
  return lista.map((d) => ({
    ...d,
    pct: Math.round((d.cantidad * 100) / max),
  }));
});

const barrasEmbudoMesa = computed(() => {
  if (!payloadMesa.value) return [];
  const emb = payloadMesa.value.embudo_derivacion;
  const datos = [
    { codigo: 'TI-MT', valor: emb.resueltos_directo_n1 + emb.en_cola_n1 },
    ...emb.derivados_por_sub_gerencia.slice(0, 4).map((d) => ({
      codigo: d.codigo,
      valor: d.total,
    })),
  ];
  const max = Math.max(1, ...datos.map((d) => d.valor));
  const anchoDisponible = 260;
  const paso = anchoDisponible / Math.max(1, datos.length);
  const w = Math.min(38, Math.max(22, paso - 14));
  return datos.map((d, idx) => ({
    ...d,
    x: 34 + idx * paso + (paso - w) / 2,
    w,
    h: (d.valor / max) * 118,
  }));
});

const barrasCurvaDiariaMesa = computed(() => {
  const serie = payloadMesa.value?.curva_diaria ?? [];
  if (serie.length === 0) return [];
  const max = Math.max(1, ...serie.map((d) => d.fcr_n1 + d.derivados));
  const anchoDisponible = 286;
  const paso = anchoDisponible / serie.length;
  const w = Math.max(4, Math.min(18, paso - 3));
  const saltoEtiqueta = serie.length > 16 ? 4 : serie.length > 9 ? 2 : 1;
  return serie.map((d, idx) => ({
    fecha: d.fecha,
    diaCorto: d.fecha.slice(8, 10),
    x: 20 + idx * paso,
    w,
    hFcr: (d.fcr_n1 / max) * 118,
    hDerivados: (d.derivados / max) * 118,
    mostrarEtiqueta: idx % saltoEtiqueta === 0 || idx === serie.length - 1,
  }));
});

const barrasEquipoGerente = computed(() => {
  const lista = (payloadGerente.value?.comparativa_tecnicos ?? []).slice(0, 6);
  if (lista.length === 0) return [];
  const max = Math.max(
    1,
    ...lista.map((t) => Math.max(t.resueltos_cerrados, t.activos + t.en_espera)),
  );
  const anchoDisponible = 276;
  const paso = anchoDisponible / lista.length;
  const barW = Math.max(8, Math.min(16, (paso - 12) / 2));
  return lista.map((t, idx) => ({
    id: t.tecnico_id,
    nombreCorto: (t.tecnico.split(' ')[0] ?? t.tecnico).slice(0, 10),
    x: 26 + idx * paso + (paso - (barW * 2 + 3)) / 2,
    barW,
    hResueltos: (t.resueltos_cerrados / max) * 112,
    hActivos: ((t.activos + t.en_espera) / max) * 112,
  }));
});

const donutGerentePausas = computed(() =>
  construirSegmentosDonut(
    (payloadGerente.value?.motivos_pausa ?? []).map((m) => ({
      etiqueta: m.motivo.split(' ')[0] ?? m.motivo,
      valor: Math.round(m.minutos_totales),
    })),
  ),
);

const graficoEvolucionGlobal = computed(() => {
  const lista = payloadGlobal.value?.evolucion_mensual ?? [];
  if (lista.length === 0) return { puntos: [], polyline: '' };
  const maxVol = Math.max(1, ...lista.map((m) => m.total));
  const anchoDisponible = 264;
  const paso = lista.length > 1 ? anchoDisponible / (lista.length - 1) : 0;
  const puntos = lista.map((m, idx) => {
    const x = lista.length > 1 ? 32 + idx * paso : 160;
    const hVolumen = (m.total / maxVol) * 108;
    const ySla = 136 - (Math.min(100, Math.max(0, m.pct_sla_resolucion)) / 100) * 108;
    return {
      periodo: m.periodo,
      etiqueta: formatearPeriodoCorto(m.periodo).split(' ')[0] ?? m.periodo,
      x,
      hVolumen,
      ySla,
      pctSla: Math.round(m.pct_sla_resolucion),
    };
  });
  return {
    puntos,
    polyline: puntos.map((p) => `${p.x},${p.ySla}`).join(' '),
  };
});

const barrasBenchmarkingGlobal = computed(() => {
  const lista = payloadGlobal.value?.benchmarking_areas ?? [];
  if (lista.length === 0) return [];
  const paso = 276 / lista.length;
  return lista.map((b, idx) => ({
    codigo: b.codigo,
    total: b.total,
    pctAsig: b.pct_sla_asignacion,
    pctResol: b.pct_sla_resolucion,
    x: 24 + idx * paso + (paso - 52) / 2,
    hAsig: (Math.min(100, Math.max(0, b.pct_sla_asignacion)) / 100) * 112,
    hResol: (Math.min(100, Math.max(0, b.pct_sla_resolucion)) / 100) * 112,
  }));
});

const topDepartamentosGlobalChart = computed(() => {
  const lista = (payloadGlobal.value?.top_oficinas_departamentos.top_departamentos ?? []).slice(
    0,
    6,
  );
  const max = Math.max(1, ...lista.map((d) => d.total));
  return lista.map((d) => ({
    ...d,
    pct: Math.round((d.total * 100) / max),
  }));
});

// ============================================================================
// 4. NODOS UNIFICADOS PARA LÍNEA DE TIEMPO Y TABLA FORMAL SEGÚN ROL
// ============================================================================

interface NodoTrazabilidad {
  key: string;
  codigo: string;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  estadoTicket?: EstadoTicket;
  prioridad?: string;
  metricaPrimariaLabel: string;
  metricaPrimariaValor: string;
  metricaSecundaria: string;
  fechaTexto: string;
  barraLabel: string;
  pctBarra: number;
  semaforo: 'ok' | 'warn' | 'bad' | 'info';
  etiquetaSemaforo: string;
}

const encabezadoTrazabilidad = computed(() => {
  if (payloadTecnico.value) {
    return {
      titulo: 'Cronología Auditada de Tickets Atendidos',
      subtitulo:
        'Cada registro refleja participación Principal o Apoyo, consumo neto de ventana SLA y pausas descontadas',
    };
  }
  if (payloadMesa.value) {
    return {
      titulo: 'Bandeja de Control y Actuaciones de Gobernanza Nivel 1',
      subtitulo:
        'Tickets por verificar, cola TI-MT, reaperturas, suplencias ejecutadas y cierres administrativos',
    };
  }
  if (payloadGerente.value) {
    return {
      titulo: `Detalle Operativo de Tickets del Equipo (${payloadGerente.value.kpis.codigo_sub_gerencia})`,
      subtitulo:
        'Trazabilidad de tiempos de asignación, atención efectiva, apoyos activos y pausas por ticket',
    };
  }
  return {
    titulo: 'Consolidado Ejecutivo por Sub-Gerencia TI',
    subtitulo:
      'Plantilla operativa, carga activa, backlog en espera, cierres y cumplimiento SLA por unidad',
  };
});

const ETIQUETA_CONTROL_MESA: Record<string, string> = {
  POR_VERIFICAR: 'Por Verificar Cierre',
  ABIERTO_N1: 'En Cola Nivel 1',
  REABIERTO: 'Ticket Reabierto',
  SUPLENCIA: 'Asignado en Suplencia',
  CIERRE_ADMINISTRATIVO: 'Cierre Administrativo',
};

const nodosTimelineBase = computed<NodoTrazabilidad[]>(() => {
  if (payloadTecnico.value) {
    return payloadTecnico.value.bitacora_tickets.map((t) => {
      const metaMin = Math.max(1, t.meta_resolucion_minutos);
      const pctVentana = Math.min(100, (t.tiempo_efectivo_minutos * 100) / metaMin);
      const semaforo: 'ok' | 'warn' | 'bad' =
        t.estado === 'En Espera'
          ? 'warn'
          : t.cumple_sla_resolucion === false
            ? 'bad'
            : 'ok';
      const etiquetaSemaforo =
        t.estado === 'En Espera'
          ? 'EN PAUSA'
          : t.cumple_sla_resolucion === false
            ? 'EXCEDIDO'
            : 'EN META';
      return {
        key: `tec-${t.rol_participacion}-${t.id}`,
        codigo: t.folio,
        titulo: `${t.oficina_solicitante} · ${t.departamento_solicitante}`,
        subtitulo: t.rol_participacion === 'APOYO' ? 'Colaboración de Apoyo' : 'Responsable Principal',
        descripcion: `${t.catalogo_incidencia}${t.ultimo_motivo_pausa ? ` · Última pausa: ${t.ultimo_motivo_pausa}` : ''}`,
        estadoTicket: t.estado,
        prioridad: t.prioridad,
        metricaPrimariaLabel: 'Tiempo Neto',
        metricaPrimariaValor: formatearMinutos(t.tiempo_efectivo_minutos),
        metricaSecundaria:
          t.tiempo_pausa_minutos > 0
            ? `Pausa desc.: ${formatearMinutos(t.tiempo_pausa_minutos)}`
            : `Meta: ${formatearMinutos(t.meta_resolucion_minutos)}`,
        fechaTexto: formatearFechaHoraCorta(t.fecha_creacion),
        barraLabel: 'Ventana SLA',
        pctBarra: pctVentana,
        semaforo,
        etiquetaSemaforo,
      };
    });
  }

  if (payloadMesa.value) {
    return payloadMesa.value.bandeja_control.map((b) => {
      const semaforo: 'ok' | 'warn' | 'bad' | 'info' =
        b.categoria_control === 'REABIERTO'
          ? 'bad'
          : b.categoria_control === 'POR_VERIFICAR' || b.categoria_control === 'SUPLENCIA'
            ? 'warn'
            : 'info';
      return {
        key: `mt-${b.id}`,
        codigo: b.folio,
        titulo: `${b.departamento_solicitante} · ${b.solicitante}`,
        subtitulo: `${b.codigo_sub_gerencia} (${b.tecnico ?? 'Sin técnico asignado'})`,
        descripcion: `${ETIQUETA_CONTROL_MESA[b.categoria_control] ?? b.categoria_control}${b.cantidad_reaperturas > 0 ? ` · ${b.cantidad_reaperturas} reapertura(s)` : ''}${b.tuvo_suplencia ? ' · Suplencia N1 registrada' : ''}`,
        estadoTicket: b.estado,
        prioridad: b.prioridad,
        metricaPrimariaLabel: 'En estado actual',
        metricaPrimariaValor: formatearMinutos(b.minutos_en_estado_actual),
        metricaSecundaria: b.tipo_cierre ? `Cierre: ${b.tipo_cierre}` : '',
        fechaTexto: formatearFechaHoraCorta(b.fecha_creacion),
        barraLabel: 'Prioridad control',
        pctBarra:
          b.categoria_control === 'POR_VERIFICAR'
            ? 85
            : b.categoria_control === 'REABIERTO'
              ? 100
              : 55,
        semaforo,
        etiquetaSemaforo: ETIQUETA_CONTROL_MESA[b.categoria_control] ?? b.categoria_control,
      };
    });
  }

  if (payloadGerente.value) {
    return payloadGerente.value.detalle_equipo.map((t) => {
      const semaforo: 'ok' | 'warn' | 'bad' =
        t.estado === 'En Espera'
          ? 'warn'
          : t.cumple_sla_resolucion === false
            ? 'bad'
            : 'ok';
      return {
        key: `ga-${t.id}`,
        codigo: t.folio,
        titulo: t.tecnico ?? 'Sin especialista asignado',
        subtitulo: `${t.departamento_solicitante}${t.cantidad_apoyos > 0 ? ` · +${t.cantidad_apoyos} apoyo(s)` : ''}`,
        descripcion: `${t.catalogo_incidencia}${t.ultimo_motivo_pausa ? ` · Pausa: ${t.ultimo_motivo_pausa}` : ''}${t.tuvo_suplencia ? ' · Asignado en suplencia N1' : ''}`,
        estadoTicket: t.estado,
        prioridad: t.prioridad,
        metricaPrimariaLabel: 'Efectivo',
        metricaPrimariaValor: formatearMinutos(t.tiempo_efectivo_minutos),
        metricaSecundaria: `Asig.: ${formatearMinutos(t.tiempo_asignacion_minutos)} · Pausa: ${formatearMinutos(t.tiempo_pausa_minutos)}`,
        fechaTexto: formatearFechaHoraCorta(t.fecha_creacion),
        barraLabel: 'SLA Asig./Res.',
        pctBarra:
          t.cumple_sla_resolucion === false ? 100 : t.cumple_sla_asignacion === false ? 75 : 45,
        semaforo,
        etiquetaSemaforo:
          t.estado === 'En Espera'
            ? 'EN PAUSA'
            : t.cumple_sla_resolucion === false
              ? 'SLA EXCEDIDO'
              : 'EN META',
      };
    });
  }

  return (payloadGlobal.value?.resumen_sub_gerencias ?? []).map((sg) => {
    const totalVol = sg.carga_activa + sg.en_espera + sg.resueltos_cerrados + sg.no_resueltos;
    const semaforo: 'ok' | 'warn' | 'bad' | 'info' =
      totalVol === 0
        ? 'info'
        : sg.pct_sla_resolucion >= 85
          ? 'ok'
          : sg.pct_sla_resolucion >= 73
            ? 'warn'
            : 'bad';
    return {
      key: `sg-${sg.sub_gerencia_id}`,
      codigo: sg.codigo,
      titulo: sg.sub_gerencia,
      subtitulo: `${sg.tecnicos_activos} especialistas activos`,
      descripcion: `Resueltos/Cerrados: ${sg.resueltos_cerrados} · Carga activa: ${sg.carga_activa} · En espera: ${sg.en_espera} · No resueltos: ${sg.no_resueltos} · Cierres admin.: ${sg.cierres_administrativos}`,
      metricaPrimariaLabel: 'SLA Resolución',
      metricaPrimariaValor: `${sg.pct_sla_resolucion}%`,
      metricaSecundaria: `SLA Asig.: ${sg.pct_sla_asignacion}% · Conformidad: ${sg.pct_conformidad_usuario}%`,
      fechaTexto: '',
      barraLabel: 'Cumplimiento',
      pctBarra: sg.pct_sla_resolucion,
      semaforo,
      etiquetaSemaforo: `${sg.pct_sla_resolucion}% SLA`,
    };
  });
});

const nodosTimelineFiltrados = computed(() => {
  const q = busquedaLocal.value.trim().toLowerCase();
  if (!q) return nodosTimelineBase.value;
  return nodosTimelineBase.value.filter(
    (n) =>
      n.codigo.toLowerCase().includes(q) ||
      n.titulo.toLowerCase().includes(q) ||
      n.subtitulo.toLowerCase().includes(q) ||
      n.descripcion.toLowerCase().includes(q),
  );
});

const nodosTimelinePaginados = computed(() =>
  nodosTimelineFiltrados.value.slice(0, limiteTimelineVisible.value),
);

const columnasTablaTrazabilidad: QTableColumn<NodoTrazabilidad>[] = [
  { name: 'codigo', label: 'Código / Folio', field: 'codigo', align: 'left', sortable: true },
  { name: 'titulo', label: 'Dependencia / Responsable', field: 'titulo', align: 'left', sortable: true },
  { name: 'descripcion', label: 'Incidencia y Trazabilidad', field: 'descripcion', align: 'left' },
  { name: 'metrica', label: 'Reloj / SLA', field: 'metricaPrimariaValor', align: 'left' },
  { name: 'semaforo', label: 'Dictamen', field: 'etiquetaSemaforo', align: 'right' },
];

const columnasHallazgosTecnico: QTableColumn<
  InformeGestionTecnicoPayload['hallazgos_repuestos'][number]
>[] = [
  { name: 'folio', label: 'Folio', field: 'folio', align: 'left', sortable: true },
  {
    name: 'departamento_solicitante',
    label: 'Dependencia',
    field: 'departamento_solicitante',
    align: 'left',
    sortable: true,
  },
  { name: 'detalle', label: 'Diagnóstico / Repuesto o Causa Raíz', field: 'catalogo_incidencia', align: 'left' },
  {
    name: 'tiempo_pausa_minutos',
    label: 'Tiempo Detenido',
    field: 'tiempo_pausa_minutos',
    align: 'center',
    sortable: true,
    format: (v: number) => formatearMinutos(v),
  },
  { name: 'estado', label: 'Estado', field: 'estado', align: 'center' },
  { name: 'prioridad', label: 'Prioridad', field: 'prioridad', align: 'right' },
];

const columnasComparativaGerente: QTableColumn<
  InformeGestionGerenteAreaPayload['comparativa_tecnicos'][number]
>[] = [
  { name: 'tecnico', label: 'Especialista', field: 'tecnico', align: 'left', sortable: true },
  {
    name: 'asignados_principal',
    label: 'Asignados',
    field: 'asignados_principal',
    align: 'center',
    sortable: true,
  },
  {
    name: 'resueltos_cerrados',
    label: 'Res. / Cerr.',
    field: 'resueltos_cerrados',
    align: 'center',
    sortable: true,
  },
  { name: 'activos', label: 'Activos', field: 'activos', align: 'center', sortable: true },
  { name: 'en_espera', label: 'En Espera', field: 'en_espera', align: 'center', sortable: true },
  {
    name: 'participaciones_apoyo',
    label: 'Apoyos',
    field: 'participaciones_apoyo',
    align: 'center',
    sortable: true,
    format: (v: number, row) =>
      v > 0 ? `${v} (${formatearMinutos(row.minutos_efectivos_apoyo)})` : '0',
  },
  {
    name: 'minutos_efectivos_totales',
    label: 'Tiempo Efectivo Total',
    field: 'minutos_efectivos_totales',
    align: 'center',
    sortable: true,
    format: (v: number) => formatearMinutos(v),
  },
  {
    name: 'pct_sla_resolucion',
    label: 'SLA Resol.',
    field: 'pct_sla_resolucion',
    align: 'right',
    sortable: true,
  },
];

const columnasTopOficinasGlobal: QTableColumn<
  InformeGestionGlobalPayload['top_oficinas_departamentos']['top_oficinas'][number]
>[] = [
  {
    name: 'codigo_oficina',
    label: 'Código',
    field: 'codigo_oficina',
    align: 'left',
    sortable: true,
  },
  { name: 'oficina', label: 'Oficina Postal', field: 'oficina', align: 'left', sortable: true },
  { name: 'total', label: 'Tickets', field: 'total', align: 'center', sortable: true },
  {
    name: 'resueltos_cerrados',
    label: 'Resueltos / Cerrados',
    field: 'resueltos_cerrados',
    align: 'center',
    sortable: true,
  },
  {
    name: 'pct_sla_resolucion',
    label: 'SLA Resolución',
    field: 'pct_sla_resolucion',
    align: 'right',
    sortable: true,
  },
];

const codigoDocumentoPdf = computed(() => {
  const rol = informe.value?.meta.vista ?? 'TI';
  return `DOC-DTIC-${rol}-${periodoSeleccionadoClave.value}`;
});

function imprimirDocumentoPdf(): void {
  window.print();
}

// ============================================================================
// NAVEGACIÓN MENSUAL Y CARGA DEL ENDPOINT INDEPENDIENTE
// ============================================================================

function seleccionarMesAnio(anio: number, mesIndex: number): void {
  if (anio > anioActualSistema || (anio === anioActualSistema && mesIndex > mesActualSistema)) {
    return;
  }
  anioSeleccionado.value = anio;
  mesSeleccionado.value = mesIndex;
  limiteTimelineVisible.value = 15;
  void cargarInforme();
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

let abortControllerEnCurso: AbortController | null = null;
let secuenciaCarga = 0;

async function cargarInforme(): Promise<void> {
  if (abortControllerEnCurso) {
    abortControllerEnCurso.abort();
  }
  const controller = new AbortController();
  abortControllerEnCurso = controller;
  const seq = ++secuenciaCarga;

  cargando.value = true;
  errorCarga.value = null;

  try {
    const rango = rangoMesActual.value;
    const respuesta = await ticketStore.cargarInformesGestion(
      {
        fecha_desde: rango.desde,
        fecha_hasta: rango.hasta,
        ...(esVistaGlobal.value && filtroSubGerenciaId.value !== null
          ? { sub_gerencia_id: filtroSubGerenciaId.value }
          : {}),
        ...(esVistaGerente.value && filtroTecnicoId.value !== null
          ? { tecnico_id: filtroTecnicoId.value }
          : {}),
        ...(filtroEstado.value ? { estado: filtroEstado.value } : {}),
        ...(filtroPrioridad.value ? { prioridad: filtroPrioridad.value } : {}),
      },
      controller.signal,
    );

    if (seq !== secuenciaCarga) return;
    informe.value = respuesta;
  } catch (err: unknown) {
    if (esPeticionCancelada(err) || seq !== secuenciaCarga) {
      return;
    }
    errorCarga.value =
      err instanceof Error ? err.message : 'No fue posible cargar el Informe de Gestión.';
  } finally {
    if (seq === secuenciaCarga) {
      cargando.value = false;
      if (abortControllerEnCurso === controller) {
        abortControllerEnCurso = null;
      }
    }
  }
}

onMounted(async () => {
  const tareas: Array<Promise<unknown>> = [cargarInforme()];
  if (esVistaGlobal.value) {
    tareas.push(departmentsStore.cargarDepartamentos());
  }
  if (esVistaGerente.value) {
    tareas.push(ticketStore.cargarTecnicosDisponibles());
  }
  await Promise.allSettled(tareas);
});

onBeforeUnmount(() => {
  if (abortControllerEnCurso) {
    abortControllerEnCurso.abort();
    abortControllerEnCurso = null;
  }
});
</script>

<style scoped lang="scss">
.informes-page {
  max-width: 1400px;
  margin: 0 auto;
}

.min-w-0 {
  min-width: 0;
}

.shrink-0 {
  flex-shrink: 0;
}

.muted {
  color: var(--text-muted);
}

// Franja superior unificada (idéntica a las vistas hermanas aprobadas)
.corte-mensual-shell {
  padding: 12px 14px;
}

.corte-selector-zone {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.corte-selector-label {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.corte-select-control {
  min-width: 0;

  :deep(.q-field__control) {
    min-height: 40px;
    height: 40px;
  }

  :deep(.q-field__native) {
    min-height: 38px;
    padding-top: 0;
    padding-bottom: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  :deep(.q-field__marginal) {
    height: 40px;
  }
}

.error-banner {
  border-color: var(--danger);
  background: var(--danger-soft);
  color: var(--danger);
}

// Hoja de Narrativa Ejecutiva (Modelo 3 adaptado a tokens Linear Inset Emerald)
.narrative-sheet {
  border-color: var(--border-strong) !important;
  border-left: 4px solid var(--brand-primary) !important;
}

.narrative-mark {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  background: var(--brand-primary);
  color: var(--brand-on-primary);
  display: grid;
  place-items: center;
  font-size: 0.85rem;
  font-weight: 700;
  flex-shrink: 0;
}

.section-kicker {
  display: block;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--brand-ink);

  &--warn {
    color: var(--warning);
  }
}

.narrative-headline {
  font-size: 1.12rem;
  font-weight: 700;
  line-height: 1.3;
  margin: 2px 0 0;
  color: var(--text-primary);
}

.narrative-body {
  background: var(--surface-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  line-height: 1.55;
}

.section-title {
  font-size: 0.96rem;
  font-weight: 700;
  line-height: 1.3;
  margin: 2px 0 0;
  color: var(--text-primary);
}

.section-header {
  border-bottom: 1px solid var(--border-subtle);
}

// Tarjetas KPI tabulares
.kpi-pill-card {
  height: 100%;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--surface-card);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 3px;

  &--primary {
    background: var(--brand-primary-soft);
    border-color: var(--border-strong);
  }

  &--ok {
    background: var(--success-soft);
  }

  &--warn {
    background: var(--warning-soft);
  }

  &__label {
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  &__value {
    font-size: 1.3rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary);
  }

  &__sub {
    font-size: 0.75rem;
    color: var(--text-muted);
  }
}

// Barra segmentada interactiva SLA (TECNICO)
.sla-segmented-bar {
  display: flex;
  width: 100%;
  min-height: 36px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
}

.sla-seg {
  border: none;
  padding: 6px 10px;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: opacity var(--transition-ui);

  &:hover {
    opacity: 0.9;
  }

  &--active {
    outline: 2px solid var(--text-primary);
    outline-offset: -2px;
  }

  &--ok {
    background: var(--success);
    color: var(--brand-on-primary);
  }

  &--warn {
    background: var(--warning-soft);
    color: var(--warning);
  }

  &--bad {
    background: var(--danger);
    color: var(--brand-on-primary);
  }
}

.pulse-detail-box {
  background: var(--surface-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
}

.mini-stat-box {
  height: 100%;
  padding: 11px 13px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--surface-subtle);

  &--highlight {
    background: var(--brand-primary-soft);
    border-color: var(--border-strong);
  }

  &__title {
    display: block;
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }
}

// Medidores horizontales con línea de meta
.bullet-meter {
  &__track {
    position: relative;
    height: 9px;
    border-radius: var(--radius-pill);
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
    overflow: visible;
  }

  &__fill {
    height: 100%;
    border-radius: var(--radius-pill);
    background: var(--brand-primary);
    transition: width var(--transition-ui);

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

  &__target {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 2px;
    background: var(--text-primary);
    border-radius: 2px;
  }
}

// Gráficos SVG nativos
.chart-donut-svg {
  width: 158px;
  height: 158px;
}

.donut-center-total {
  fill: var(--text-primary);
  font-size: 16px;
  font-weight: 700;
}

.donut-center-caption {
  fill: var(--text-muted);
  font-size: 10px;
  font-weight: 600;
}

.chart-svg-wide {
  width: 100%;
  height: 175px;
}

.chart-axis-line {
  stroke: var(--border-subtle);
  stroke-width: 1;
}

.chart-value-label {
  fill: var(--text-primary);
  font-size: 9.5px;
  font-weight: 700;
}

.chart-tick-label {
  fill: var(--text-muted);
  font-size: 9.5px;
  font-weight: 600;
}

.chart-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.72rem;
  color: var(--text-secondary);
}

.chart-legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.hbar-track {
  height: 7px;
  border-radius: var(--radius-pill);
  background: var(--surface-subtle);
  overflow: hidden;
}

.hbar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--brand-primary);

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

// Buscador y switch Línea de Tiempo / Tabla Formal
.trazabilidad-search {
  min-width: 230px;
}

.mode-segmented {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  border: 1px solid var(--border-subtle);

  &__btn {
    border: none;
    background: transparent;
    color: var(--text-muted);
    font-size: 0.76rem;
    font-weight: 600;
    padding: 5px 11px;
    border-radius: 6px;
    cursor: pointer;
    transition:
      background-color var(--transition-ui),
      color var(--transition-ui);

    &--active {
      background: var(--surface-card);
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
    }
  }
}

// Línea de tiempo cronológica (Modelo 3)
.timeline-spine {
  position: relative;

  &::before {
    content: '';
    position: absolute;
    top: 10px;
    bottom: 10px;
    left: 11px;
    width: 2px;
    background: var(--border-subtle);
  }
}

.timeline-node {
  position: relative;
  padding-left: 34px;

  &__dot {
    position: absolute;
    left: 5px;
    top: 14px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--brand-primary);
    border: 3px solid var(--surface-card);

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

  &__card {
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background: var(--surface-subtle);
    transition:
      background-color var(--transition-ui),
      border-color var(--transition-ui);

    &:hover {
      background: var(--surface-card);
      border-color: var(--border-strong);
    }
  }

  &__footer {
    border-top: 1px solid var(--border-subtle);
  }
}

.folio-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.74rem;
  font-weight: 700;
  background: var(--brand-primary-soft);
  color: var(--brand-ink);
}

.celda-wrap {
  white-space: normal;
  max-width: 380px;
}

.empty-box {
  border: 1px dashed var(--border-subtle);
  border-radius: var(--radius-sm);
}

// Visor e impresión PDF Institucional
.pdf-dialog-backdrop {
  background: var(--shell-outer-bg);
  min-height: 100%;
  overflow-y: auto;
}

.pdf-sheet-wrapper {
  max-width: 980px;
  margin: 0 auto;
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.pdf-toolbar {
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-subtle);
}

.pdf-cintillo {
  border: 1.5px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
}

.pdf-logo-badge {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-sm);
  background: var(--brand-primary);
  color: var(--brand-on-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 0.65rem;
  line-height: 1.15;
  flex-shrink: 0;
}

.pdf-title-divider {
  border-bottom: 2px solid var(--brand-primary);
}

.pdf-formal-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;

  th,
  td {
    border: 1px solid var(--border-subtle);
    padding: 7px 9px;
    text-align: left;
    vertical-align: top;
  }

  th {
    background: var(--surface-subtle);
    color: var(--text-muted);
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
}

.pdf-sign-line {
  border-top: 1px solid var(--text-secondary);
}

@media (max-width: 599px) {
  .trazabilidad-search {
    width: 100%;
    min-width: 0;
  }
}

@media print {
  .no-print {
    display: none !important;
  }

  .pdf-dialog-backdrop {
    padding: 0 !important;
    background: transparent !important;
  }

  .pdf-sheet-wrapper {
    max-width: 100% !important;
    border: none !important;
  }
}
</style>
