<!-- 🛡️ [INFORMES DE GESTIÓN POR ROL] Expediente Narrativo, Medidores SLA, Chart.js HD y PDF Institucional (/informes-gestion) -->
<template>
  <q-page class="q-pa-md q-pa-sm-lg informes-page">
    <!-- CABECERA PRINCIPAL -->
    <div class="row items-end justify-between q-col-gutter-sm q-mb-lg no-print">
      <div class="col-12 col-md">
        <div class="row items-center q-gutter-xs q-mb-xs">
          <span class="page-eyebrow q-mb-none">
            <q-icon name="description" size="14px" />
            IPOSTEL · Libro de Auditoría y Trazabilidad SLA
          </span>
          <span class="soft-badge soft-badge--ok">
            <span class="soft-badge__dot" />
            America/Caracas · Cadena Cronológica Verificada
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
            label="Vista Previa PDF Institucional"
            :class="{ 'col-grow': $q.screen.xs }"
            :disable="cargando || !informe"
            @click="abrirVistaPreviaPdf"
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
        <q-btn flat dense no-caps color="negative" label="Reintentar" @click="cargarInforme" />
      </div>
    </q-card>

    <!-- SKELETON DE CARGA INICIAL -->
    <div v-if="cargando && !informe" class="q-gutter-y-md no-print">
      <q-card flat bordered class="modern-card q-pa-lg">
        <q-skeleton type="text" width="28%" class="q-mb-sm" />
        <q-skeleton type="text" width="60%" height="28px" class="q-mb-md" />
        <q-skeleton type="rect" height="72px" class="q-mb-md" />
        <div class="informes-kpi-grid">
          <q-skeleton v-for="n in 4" :key="n" type="rect" height="118px" />
        </div>
      </q-card>
      <div class="row q-col-gutter-md">
        <div class="col-12 col-lg-5">
          <q-skeleton type="rect" height="270px" />
        </div>
        <div class="col-12 col-lg-7">
          <q-skeleton type="rect" height="270px" />
        </div>
      </div>
    </div>

    <!-- CONTENIDO PRINCIPAL ADAPTADO AL ROL EN SESIÓN (MODELO 3) -->
    <div v-else-if="informe" class="q-gutter-y-lg no-print">
      <!-- =================================================================== -->
      <!-- 1. HOJA DE NARRATIVA EJECUTIVA + COMPARATIVA WORD + 4 KpiSlaCard    -->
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
          <div class="col-12 col-sm-auto row items-center q-gutter-xs">
            <q-btn
              outline
              dense
              no-caps
              size="sm"
              color="primary"
              :icon="comparativaWordAbierta ? 'expand_less' : 'compare_arrows'"
              label="Comparar vs. Antiguo Word (.docx)"
              class="docx-compare-btn"
              @click="comparativaWordAbierta = !comparativaWordAbierta"
            />
          </div>
        </div>

        <!-- Texto Narrativo Auto-Generado con Pills Resaltados -->
        <div class="narrative-body q-pa-md q-mb-md">
          <p
            v-for="(parrafo, pIdx) in narrativaActual.segmentos"
            :key="`nar-p-${pIdx}`"
            :class="pIdx === 0 ? 'q-ma-none text-body2' : 'q-mt-xs q-mb-none text-caption muted'"
          >
            <template v-for="(seg, sIdx) in parrafo" :key="`nar-s-${pIdx}-${sIdx}`">
              <span
                v-if="seg.tono"
                class="narrative-pill tabular-nums"
                :class="`narrative-pill--${seg.tono}`"
              >
                {{ seg.texto }}
              </span>
              <template v-else>{{ seg.texto }}</template>
            </template>
          </p>
        </div>

        <!-- Drawer Comparativo Antes (.docx) vs Ahora (PostgreSQL) -->
        <div v-if="comparativaWordAbierta" class="row q-col-gutter-sm q-mb-md">
          <div class="col-12 col-md-6">
            <div class="docx-diff-box docx-diff-box--before q-pa-md">
              <div class="docx-diff-box__title docx-diff-box__title--before">
                Antes · Informes Word Manuales (.docx)
              </div>
              <ul class="docx-diff-list q-my-xs q-pl-md">
                <li>
                  Textos genéricos sin editar:
                  <code>"se completaron con un xx% de Efectividad"</code> y
                  <code>"XX estaciones"</code>.
                </li>
                <li>
                  Errores de copia y pega: informes de noviembre citando
                  <code>"mes de agosto"</code> o <code>"mes de julio"</code> con fechas desfasadas.
                </li>
                <li>
                  Cuadros de repuestos y logros vacíos sin vínculo con el reloj real de atención.
                </li>
              </ul>
            </div>
          </div>
          <div class="col-12 col-md-6">
            <div class="docx-diff-box docx-diff-box--after q-pa-md">
              <div class="docx-diff-box__title docx-diff-box__title--after">
                Ahora · Auditoría Automática db_helpdesk_ti
              </div>
              <ul class="docx-diff-list q-my-xs q-pl-md">
                <li>
                  Indicadores exactos desde PostgreSQL sin edición humana y con
                  <code>0 duraciones negativas</code>.
                </li>
                <li>
                  Cadena estricta
                  <code>creación ≤ asignación ≤ inicio ≤ resolución ≤ cierre</code> verificada.
                </li>
                <li>
                  Rescate automático de sedes reales, servicios e inventario de repuestos desde
                  tickets pausados.
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- 4 tarjetas KPI con borde semáforo y sparklines (KpiSlaCard) -->
        <div class="informes-kpi-grid">
          <KpiSlaCard
            v-for="kpi in tarjetasKpiSla"
            :key="kpi.titulo"
            :titulo="kpi.titulo"
            :valor="kpi.valor"
            :valor-sufijo="kpi.valorSufijo"
            :valor-compacto="kpi.valorCompacto"
            :subtitulo="kpi.subtitulo"
            :estado="kpi.estado"
            :estado-valor="kpi.estadoValor"
            :pildora="kpi.pildora"
            :pildora-destacada="kpi.pildoraDestacada"
            :serie="kpi.serie"
            :sparkline-tipo="kpi.sparklineTipo"
            :sparkline-ancho-completo="kpi.sparklineAnchoCompleto"
          />
        </div>
      </q-card>

      <!-- =================================================================== -->
      <!-- 2. AUDITORÍA DIDÁCTICA DE FÓRMULA SLA / PULSO OPERATIVO POR ROL     -->
      <!-- =================================================================== -->

      <!-- 2.A TECNICO: Auditoría Didáctica de tu Fórmula SLA (exacta a Modelo 3, sin cards extra) -->
      <q-card v-if="payloadTecnico" flat bordered class="modern-card q-pa-md q-pa-sm-lg">
        <div class="row items-start justify-between q-col-gutter-sm q-mb-md">
          <div class="col-12 col-lg">
            <div class="row items-center q-gutter-xs">
              <h3 class="sla-audit-title">Auditoría Didáctica de tu Fórmula SLA:</h3>
              <code class="sla-formula-pill">
                Tiempo Neto = Tiempo Total − Pausas Justificadas
              </code>
            </div>
            <p class="text-caption muted q-mt-xs q-mb-none">
              Selecciona cada tramo para auditar cómo se evaluaron tus
              {{ payloadTecnico.kpis.total_asignados }} tickets asignados
            </p>
          </div>

          <div class="col-12 col-lg-auto">
            <div class="row items-center q-gutter-xs tabular-nums" role="tablist">
              <button
                type="button"
                class="sla-tab-pill sla-tab-pill--ok"
                :class="{ 'sla-tab-pill--active': segmentoSlaActivo === 'en_meta' }"
                @click="segmentoSlaActivo = 'en_meta'"
              >
                En Meta ({{ payloadTecnico.desglose_sla.en_meta }})
              </button>
              <button
                type="button"
                class="sla-tab-pill sla-tab-pill--warn"
                :class="{ 'sla-tab-pill--active': segmentoSlaActivo === 'pausados' }"
                @click="segmentoSlaActivo = 'pausados'"
              >
                Pausados ({{ payloadTecnico.desglose_sla.pausados_descontados.tickets_con_pausa }})
              </button>
              <button
                type="button"
                class="sla-tab-pill sla-tab-pill--bad"
                :class="{ 'sla-tab-pill--active': segmentoSlaActivo === 'fuera_meta' }"
                @click="segmentoSlaActivo = 'fuera_meta'"
              >
                Fuera ({{ payloadTecnico.desglose_sla.fuera_de_meta }})
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="segmentosSlaTecnico.total > 0"
          class="sla-bar-track q-mb-md tabular-nums"
          role="group"
          aria-label="Segmentos de cumplimiento SLA"
        >
          <button
            v-if="payloadTecnico.desglose_sla.en_meta > 0"
            type="button"
            class="sla-bar-seg sla-bar-seg--ok"
            :class="{ 'sla-bar-seg--dim': segmentoSlaActivo !== 'en_meta' }"
            :style="{ flexGrow: Math.max(1, segmentosSlaTecnico.pesoEnMeta) }"
            @click="segmentoSlaActivo = 'en_meta'"
          >
            {{ payloadTecnico.desglose_sla.en_meta }} ({{ segmentosSlaTecnico.pctMeta }}%)
          </button>
          <button
            v-if="payloadTecnico.desglose_sla.pausados_descontados.tickets_con_pausa > 0"
            type="button"
            class="sla-bar-seg sla-bar-seg--warn"
            :class="{ 'sla-bar-seg--dim': segmentoSlaActivo !== 'pausados' }"
            :style="{
              flexGrow: Math.max(
                1,
                payloadTecnico.desglose_sla.pausados_descontados.tickets_con_pausa,
              ),
            }"
            @click="segmentoSlaActivo = 'pausados'"
          >
            {{ payloadTecnico.desglose_sla.pausados_descontados.tickets_con_pausa }}
          </button>
          <button
            v-if="payloadTecnico.desglose_sla.fuera_de_meta > 0"
            type="button"
            class="sla-bar-seg sla-bar-seg--bad"
            :class="{ 'sla-bar-seg--dim': segmentoSlaActivo !== 'fuera_meta' }"
            :style="{ flexGrow: Math.max(1, payloadTecnico.desglose_sla.fuera_de_meta) }"
            @click="segmentoSlaActivo = 'fuera_meta'"
          >
            {{ payloadTecnico.desglose_sla.fuera_de_meta }}
          </button>
        </div>

        <div
          class="pulse-detail-box q-pa-sm text-body2 row items-center no-wrap q-gutter-x-sm"
          :class="`pulse-detail-box--${segmentoSlaActivo}`"
        >
          <q-icon :name="iconoSegmentoSlaTecnico" size="18px" class="shrink-0" />
          <span>
            <strong>{{ detalleSegmentoSlaTecnico.encabezado }}</strong>
            {{ detalleSegmentoSlaTecnico.cuerpo }}
          </span>
        </div>
      </q-card>

      <!-- 2.B MESA_TECNICA: Embudo de Derivación Nivel 1 -> Sub-Gerencias N2 -->
      <q-card v-else-if="payloadMesa" flat bordered class="modern-card q-pa-md q-pa-sm-lg">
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
              <div class="text-h6 text-weight-bold text-ink q-mt-xs">{{ sg.total }} derivados</div>
              <span class="text-caption muted">
                {{ sg.directos_catalogo }} catálogo · {{ sg.transferidos_desde_n1 }} transf. N1
              </span>
            </div>
          </div>
        </div>
      </q-card>

      <!-- 2.C GERENTE_AREA: Control de Jurisdicción y Paquete de Sub-Gerencia -->
      <q-card v-else-if="payloadGerente" flat bordered class="modern-card q-pa-md q-pa-sm-lg">
        <div class="row items-center justify-between q-col-gutter-sm">
          <div class="col-12 col-md">
            <h3 class="section-title">
              Control de Jurisdicción y Paquete Oficial de Sub-Gerencia ({{
                payloadGerente.kpis.codigo_sub_gerencia
              }})
            </h3>
            <p class="text-caption muted q-mt-xs q-mb-none">
              Todos los tickets de {{ payloadGerente.kpis.codigo_sub_gerencia }} fueron atendidos
              por especialistas adscritos · Tiempo detenido acumulado:
              {{ formatearMinutos(payloadGerente.kpis.total_pausa_minutos) }} · Suplencias N1:
              {{ payloadGerente.kpis.suplencias_recibidas }}
            </p>
          </div>
          <div class="col-12 col-md-auto">
            <q-btn
              unelevated
              no-caps
              color="primary"
              icon-right="arrow_forward"
              label="Exportar Paquete de Sub-Gerencia"
              @click="abrirVistaPreviaPdf"
            />
          </div>
        </div>
      </q-card>

      <!-- 2.D GLOBAL (DIRECTOR / ADMINISTRADOR): Hitos de Evolución Mensual -->
      <q-card v-else-if="payloadGlobal" flat bordered class="modern-card q-pa-md q-pa-sm-lg">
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
      <!-- 3. MEDIDORES HORIZONTALES (5 COLS) + 2 GRÁFICOS CHART.JS (7 COLS)   -->
      <!-- =================================================================== -->
      <div class="row q-col-gutter-md">
        <!-- Medidores Horizontales con Línea de Meta Institucional -->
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
              <div v-for="med in bloqueMedidores.items" :key="med.id" class="bullet-meter">
                <div class="row items-baseline justify-between q-gutter-xs q-mb-xs">
                  <div class="min-w-0 col row items-baseline no-wrap q-gutter-x-xs">
                    <span class="text-body2 text-weight-bold text-ink ellipsis">
                      {{ med.etiqueta }}
                    </span>
                    <span class="text-caption muted shrink-0">({{ med.auxiliar }})</span>
                  </div>
                  <span
                    class="bullet-meter__val text-weight-bold shrink-0"
                    :class="`bullet-meter__val--${med.tonoChip}`"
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
                    :title="`Meta SLA: ${med.metaPct}%`"
                  />
                </div>
              </div>
            </div>
          </q-card>
        </div>

        <!-- Panel de Gráficos Auditados (Chart.js PNG 2x) -->
        <div class="col-12 col-lg-7">
          <div class="row q-col-gutter-md full-height">
            <!-- Gráfico 1 -->
            <div class="col-12 col-sm-6">
              <q-card flat bordered class="modern-card q-pa-md full-height column">
                <div class="q-mb-sm">
                  <h3 class="section-title">{{ titulosGraficos.g1Titulo }}</h3>
                  <p class="text-caption muted q-ma-none">{{ titulosGraficos.g1Sub }}</p>
                </div>

                <div class="col column justify-center">
                  <InformesChartCanvas
                    v-if="chart1Config"
                    ref="chart1Ref"
                    :config="chart1Config"
                    :height="230"
                    :center-total="centroGrafico1.total"
                    :center-caption="centroGrafico1.caption"
                    :aria-label="titulosGraficos.g1Titulo"
                  />
                  <div v-else class="empty-box q-pa-lg text-center">
                    <span class="text-caption muted">Sin datos suficientes en el período</span>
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

                <div class="col column justify-center">
                  <InformesChartCanvas
                    v-if="chart2Config"
                    ref="chart2Ref"
                    :config="chart2Config"
                    :height="230"
                    :center-total="centroGrafico2.total"
                    :center-caption="centroGrafico2.caption"
                    :aria-label="titulosGraficos.g2Titulo"
                  />
                  <div v-else class="empty-box q-pa-lg text-center">
                    <span class="text-caption muted">Sin datos suficientes en el período</span>
                  </div>
                </div>
              </q-card>
            </div>

            <!-- Gráfico 3 (Ancho completo): exclusivo GLOBAL Top Departamentos Solicitantes -->
            <div v-if="payloadGlobal && chart3Config" class="col-12">
              <q-card flat bordered class="modern-card q-pa-md">
                <div class="q-mb-sm">
                  <h3 class="section-title">
                    Top Unidades y Departamentos Solicitantes con Mayor Incidencia
                  </h3>
                  <p class="text-caption muted q-ma-none">
                    Focalización de recursos para renovación de estaciones y respaldo eléctrico
                  </p>
                </div>
                <InformesChartCanvas
                  ref="chart3Ref"
                  :config="chart3Config"
                  :height="210"
                  aria-label="Top Unidades y Departamentos Solicitantes con Mayor Incidencia"
                />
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
                  placeholder="Buscar folio, sede o sistema..."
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
            <div v-for="nodo in nodosTimelinePaginados" :key="nodo.key" class="timeline-node">
              <span class="timeline-node__dot" :class="`timeline-node__dot--${nodo.semaforo}`" />
              <div class="timeline-node__card q-pa-md">
                <div class="row items-center justify-between q-col-gutter-xs q-mb-xs">
                  <div class="col-12 col-sm row items-center q-gutter-xs">
                    <span class="folio-pill">{{ nodo.codigo }}</span>
                    <span class="text-body2 text-weight-bold text-ink">
                      {{ nodo.titulo }}
                    </span>
                    <span v-if="nodo.servicio" class="text-caption muted">
                      · {{ nodo.servicio }}
                    </span>
                  </div>

                  <div class="col-12 col-sm-auto row items-center q-gutter-xs">
                    <span v-if="nodo.fechaTexto" class="text-caption muted">
                      {{ nodo.fechaTexto }}
                    </span>
                    <PrioridadBadge v-if="nodo.prioridad" :prioridad="nodo.prioridad" compacto />
                    <span class="chip" :class="nodo.semaforo">
                      {{ nodo.etiquetaSemaforo }}
                    </span>
                  </div>
                </div>

                <p class="text-body2 text-ink q-my-xs">{{ nodo.descripcion }}</p>

                <div
                  class="timeline-node__footer row items-center justify-between q-col-gutter-xs q-pt-xs q-mt-xs"
                >
                  <div class="col-12 col-sm-auto row items-center q-gutter-sm text-caption muted">
                    <span>
                      {{ nodo.metricaPrimariaLabel }}:
                      <strong class="text-ink">{{ nodo.metricaPrimariaValor }}</strong>
                    </span>
                    <span v-if="nodo.pausaDescontadaTexto" class="text-warning text-weight-bold">
                      (Pausa descontada: −{{ nodo.pausaDescontadaTexto }})
                    </span>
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
                      {{ nodo.estadoCorto }}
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
            <template #body-cell-fechaTexto="props">
              <q-td :props="props">
                <span class="text-caption muted tabular-nums">{{
                  props.row.fechaTexto || '—'
                }}</span>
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
            <template #body-cell-servicio="props">
              <q-td :props="props" class="celda-wrap">
                <span class="text-caption text-ink">{{ props.row.servicio || '—' }}</span>
              </q-td>
            </template>
            <template #body-cell-descripcion="props">
              <q-td :props="props" class="celda-wrap">
                <span class="text-body2 text-ink">{{ props.row.descripcion }}</span>
              </q-td>
            </template>
            <template #body-cell-metricaPrimariaValor="props">
              <q-td :props="props">
                <span class="tabular-nums text-weight-medium text-ink">
                  {{ props.row.metricaPrimariaValor }}
                </span>
              </q-td>
            </template>
            <template #body-cell-semaforo="props">
              <q-td :props="props">
                <span class="chip" :class="props.row.semaforo">
                  {{ props.row.etiquetaSemaforo }}
                </span>
              </q-td>
            </template>
          </q-table>
        </div>
      </q-card>

      <!-- =================================================================== -->
      <!-- 5. ANEXO TÉCNICO AUTOMATIZADO / MATRIZ COMPLEMENTARIA SEGÚN ROL     -->
      <!-- =================================================================== -->

      <!-- 5.A TECNICO: Libro de Hallazgos de Infraestructura, Seriales y Repuestos Requeridos -->
      <q-card v-if="payloadTecnico" flat bordered class="modern-card overflow-hidden">
        <div class="section-header q-pa-md row items-center justify-between q-gutter-xs">
          <div>
            <span class="section-kicker section-kicker--warn">Anexo Técnico Automatizado</span>
            <h3 class="section-title">
              Libro de Hallazgos de Infraestructura, Seriales y Repuestos Requeridos
            </h3>
            <p class="text-caption muted q-ma-none">
              Generado sin llenado manual a partir de tickets <code>En Espera</code> y
              <code>No Resuelto</code>
            </p>
          </div>
          <span class="soft-badge soft-badge--amber tabular-nums">
            Priorización de Compras TI ({{ payloadTecnico.hallazgos_repuestos.length }})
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
                {{
                  props.row.motivo_pausa
                    ? `Motivo pausa: ${props.row.motivo_pausa}`
                    : 'Dictamen técnico con causa raíz'
                }}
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
              <span
                class="chip tabular-nums"
                :class="
                  claseSemaforoPct(props.row.pct_sla_resolucion, props.row.asignados_principal)
                "
              >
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
            <h3 class="section-title">Top Oficinas Postales Solicitantes y Cumplimiento SLA</h3>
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
              <span
                class="chip tabular-nums"
                :class="claseSemaforoPct(props.row.pct_sla_resolucion, props.row.total)"
              >
                {{ props.row.pct_sla_resolucion }}%
              </span>
            </q-td>
          </template>
        </q-table>
      </q-card>
    </div>

    <!-- ===================================================================== -->
    <!-- MODAL DE VISTA PREVIA / IMPRESIÓN PDF INSTITUCIONAL (BLOQUE 3)        -->
    <!-- ===================================================================== -->
    <InformesPdfPreviewDialog
      v-if="informe"
      v-model="modalPdfAbierto"
      :titulo-documento="encabezadoVista.titulo"
      :etiqueta-mes-largo="etiquetaMesLargo"
      :rango-mes-corto="rangoMesCorto"
      :codigo-documento="codigoDocumentoPdf"
      :zona-horaria="informe.meta.zona_horaria"
      :generado-en="informe.meta.generado_en"
      :alcance-sesion="etiquetaAlcanceSesion"
      :responsable-nombre="authStore.usuario?.nombre ?? 'Responsable TI'"
      :rol-sesion="informe.meta.rol_sesion"
      :kicker="narrativaActual.kicker"
      :titulo-expediente="narrativaActual.titulo"
      :parrafos-narrativa="narrativaTextoPlano"
      :kpis="kpisParaPdf"
      :graficos="graficosCapturadosPdf"
      :titulo-trazabilidad="encabezadoTrazabilidad.titulo"
      :filas-trazabilidad="nodosTimelineFiltrados"
      :anexo="anexoParaPdf"
    />
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
import type { ChartConfiguration } from 'chart.js';
import KpiSlaCard, {
  evaluarSemaforoConformidad,
  evaluarSemaforoPausa,
  evaluarSemaforoReapertura,
  evaluarSemaforoSla,
  evaluarSemaforoSuplencias,
  peorEstadoSemaforo,
} from '@/components/analytics/KpiSlaCard.vue';
import PrioridadBadge from '@/components/common/PrioridadBadge.vue';
import SelectorMesCalendario from '@/components/common/SelectorMesCalendario.vue';
import InformesChartCanvas from '@/components/informes/InformesChartCanvas.vue';
import InformesPdfPreviewDialog from '@/components/informes/InformesPdfPreviewDialog.vue';
import type {
  ConfigGraficoInforme,
  EstadoSemaforoInforme,
  InformesChartCanvasExpose,
  PdfAnexoTabla,
  PdfGraficoItem,
  PdfKpiItem,
} from '@/components/informes/informesTypes';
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
const comparativaWordAbierta = ref(false);
const limiteTimelineVisible = ref(15);
const modalPdfAbierto = ref(false);

const chart1Ref = ref<InformesChartCanvasExpose | null>(null);
const chart2Ref = ref<InformesChartCanvasExpose | null>(null);
const chart3Ref = ref<InformesChartCanvasExpose | null>(null);
const graficosCapturadosPdf = ref<PdfGraficoItem[]>([]);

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
      titulo: 'Expediente Narrativo y Cronológico de Gestión Tecnológica',
      subtitulo:
        'Auditoría individual desde bitácora: cumplimiento SLA neto, pausas descontadas, dependencias atendidas y hallazgos.',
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

function abreviarOficina(nombreOficina: string): string {
  const limpio = nombreOficina.trim();
  if (/centro postal caracas/i.test(limpio)) return 'CPC';
  return limpio.length > 18 ? `${limpio.slice(0, 16)}…` : limpio;
}

function claseEstado(estado: EstadoTicket): string {
  return ESTADO_CLASS[estado] ?? 'neutral';
}

function claseSemaforoPct(
  pct: number,
  muestra: number,
  meta = 90,
): 'ok' | 'warn' | 'bad' | 'neutral' {
  if (muestra <= 0) return 'neutral';
  if (pct >= meta) return 'ok';
  if (pct >= meta - 15) return 'warn';
  return 'bad';
}

function claseTextoSla(pct: number, muestra: number): string {
  if (muestra <= 0) return 'muted';
  if (pct >= 90) return 'text-positive';
  if (pct >= 75) return 'text-warning';
  return 'text-negative';
}

function tonoPillSla(pct: number): 'ok' | 'warn' | 'bad' {
  if (pct >= 90) return 'ok';
  if (pct >= 75) return 'warn';
  return 'bad';
}

// ============================================================================
// 1. NARRATIVA RESALTADA CON PILLS + 4 TARJETAS KpiSlaCard CON SPARKLINES
// ============================================================================

interface SegmentoNarrativa {
  texto: string;
  tono?: 'teal' | 'ok' | 'warn' | 'bad';
}

const narrativaActual = computed<{
  kicker: string;
  titulo: string;
  segmentos: SegmentoNarrativa[][];
}>(() => {
  const periodo = etiquetaMesLargo.value;

  if (payloadTecnico.value) {
    const k = payloadTecnico.value.kpis;
    const d = payloadTecnico.value.desglose_sla;
    const nombre = authStore.usuario?.nombre ?? 'el especialista en sesión';
    const codArea = informe.value?.meta.filtros_aplicados.codigo_sub_gerencia ?? 'TI';

    const segP2: SegmentoNarrativa[] = [
      { texto: 'El motor de auditoría protegió automáticamente el indicador del técnico en ' },
      {
        texto: `${d.pausados_descontados.tickets_con_pausa} tickets con pausa justificada`,
        tono: 'warn',
      },
      {
        texto: ` (${formatearMinutos(d.pausados_descontados.total_minutos_descontados)} descontados del reloj SLA)`,
      },
    ];
    if (k.participaciones_apoyo > 0) {
      segP2.push({
        texto: ` y registró ${formatearMinutos(k.minutos_efectivos_apoyo)} adicionales en ${k.participaciones_apoyo} colaboraciones de apoyo.`,
      });
    } else {
      segP2.push({ texto: '.' });
    }

    return {
      kicker: `Expediente Individual Auditado · Alcance RBAC: ${codArea}`,
      titulo: `Síntesis de Gestión Operativa — ${nombre}`,
      segmentos: [
        [
          {
            texto: `En el corte ${periodo}, el especialista ${nombre} atendió un total auditado de `,
          },
          { texto: `${k.total_asignados} solicitudes`, tono: 'teal' },
          {
            texto: ` (${k.resueltos_cerrados} cerradas, ${k.en_atencion_activos} activas y ${k.en_espera} en espera), registrando una efectividad neta de `,
          },
          {
            texto: `${k.pct_sla_resolucion}% en SLA de Resolución`,
            tono: tonoPillSla(k.pct_sla_resolucion),
          },
          {
            texto: ` con un promedio neto de ${formatearMinutos(k.promedio_efectivo_minutos)} por caso.`,
          },
        ],
        segP2,
      ],
    };
  }

  if (payloadMesa.value) {
    const k = payloadMesa.value.kpis;
    return {
      kicker: 'Expediente de Triaje y Gobernanza · Nivel 1 (TI-MT)',
      titulo: 'Auditoría de Recepción Global, Resolución FCR y Control de Calidad',
      segmentos: [
        [
          { texto: `En ${periodo}, Mesa Técnica recibió ` },
          { texto: `${k.total_ingresados_periodo} solicitudes`, tono: 'teal' },
          {
            texto: ` y contuvo en Nivel 1 un total de ${k.resueltos_fcr_n1} sobre ${k.alcance_n1_ti_mt} casos TI-MT (`,
          },
          { texto: `${k.pct_fcr_sobre_n1}% FCR Nivel 1`, tono: tonoPillSla(k.pct_fcr_sobre_n1) },
          {
            texto: ` · ${k.pct_fcr_global}% global), con promedio de triaje de ${formatearMinutos(k.promedio_triaje_asignacion_minutos)}.`,
          },
        ],
        [
          { texto: `En gobernanza operativa se auditaron ${k.suplencias_ejecutadas} suplencias, ` },
          {
            texto: `${k.reaperturas} reaperturas (${k.tasa_reapertura_pct}%)`,
            tono: k.tasa_reapertura_pct > 5 ? 'bad' : 'ok',
          },
          {
            texto: `, ${k.cierres_confirmados} cierres confirmados (${k.pct_conformidad_usuario}% conformidad) y ${k.cierres_administrativos} cierres administrativos.`,
          },
        ],
      ],
    };
  }

  if (payloadGerente.value) {
    const k = payloadGerente.value.kpis;
    return {
      kicker: `Expediente de Supervisión Departamental · ${k.codigo_sub_gerencia}`,
      titulo: `Balance Auditado de Equipo y Cuellos de Botella — ${k.sub_gerencia}`,
      segmentos: [
        [
          {
            texto: `Durante ${periodo}, la unidad ${k.sub_gerencia} (${k.codigo_sub_gerencia}) procesó `,
          },
          { texto: `${k.evaluables} solicitudes evaluables`, tono: 'teal' },
          {
            texto: ` (${k.resueltos_cerrados} cerradas, ${k.activos} activas y ${k.en_espera} en espera), alcanzando `,
          },
          {
            texto: `${k.pct_sla_asignacion}% en SLA Asignación`,
            tono: tonoPillSla(k.pct_sla_asignacion),
          },
          { texto: ' y ' },
          {
            texto: `${k.pct_sla_resolucion}% en SLA Resolución`,
            tono: tonoPillSla(k.pct_sla_resolucion),
          },
          { texto: '.' },
        ],
        [
          {
            texto: `El tiempo efectivo promedio se ubicó en ${formatearMinutos(k.promedio_efectivo_minutos)}, acumulando `,
          },
          { texto: `${formatearMinutos(k.total_pausa_minutos)} en pausa tipificada`, tono: 'warn' },
          {
            texto: `, ${k.suplencias_recibidas} suplencias desde Nivel 1 y ${k.reaperturas} reaperturas.`,
          },
        ],
      ],
    };
  }

  const k = payloadGlobal.value?.kpis;
  return {
    kicker: 'Expediente Maestro Institucional · Dirección General TIC',
    titulo: 'Memoria y Cuenta Auditada de Gestión Tecnológica y SLAs — IPOSTEL',
    segmentos: [
      [
        { texto: `En el corte ${periodo}, la Dirección TIC consolidó ` },
        { texto: `${k?.evaluables ?? 0} tickets evaluables`, tono: 'teal' },
        {
          texto: ` (${k?.resueltos_cerrados ?? 0} terminales, ${k?.activos ?? 0} activos y ${k?.en_espera ?? 0} en espera), logrando `,
        },
        {
          texto: `${k?.pct_sla_asignacion ?? 0}% en SLA Asignación`,
          tono: tonoPillSla(k?.pct_sla_asignacion ?? 0),
        },
        { texto: ' y ' },
        {
          texto: `${k?.pct_sla_resolucion ?? 0}% en SLA Resolución`,
          tono: tonoPillSla(k?.pct_sla_resolucion ?? 0),
        },
        { texto: '.' },
      ],
      [
        { texto: `La contención Nivel 1 alcanzó ${k?.pct_fcr_n1 ?? 0}%, con ` },
        {
          texto: `${k?.pct_conformidad_usuario ?? 0}% de conformidad usuaria`,
          tono: tonoPillSla(k?.pct_conformidad_usuario ?? 0),
        },
        {
          texto: `, ${k?.tasa_reapertura_pct ?? 0}% de reapertura y ${k?.total_suplencias ?? 0} suplencias.`,
        },
      ],
    ],
  };
});

const narrativaTextoPlano = computed(() =>
  narrativaActual.value.segmentos.map((p) => p.map((s) => s.texto).join('')),
);

const seriesDiariasTecnico = computed(() => {
  const bitacora = (payloadTecnico.value?.bitacora_tickets ?? []).filter(
    (t) => t.rol_participacion === 'PRINCIPAL' && t.estado !== 'Cancelado',
  );
  const mapa = new Map<
    string,
    { total: number; enMeta: number; evaluadosSla: number; pausaMin: number; resueltos: number }
  >();

  for (const t of bitacora) {
    const dia = (t.fecha_creacion ?? '').slice(0, 10);
    if (!dia) continue;
    const actual = mapa.get(dia) ?? {
      total: 0,
      enMeta: 0,
      evaluadosSla: 0,
      pausaMin: 0,
      resueltos: 0,
    };
    actual.total += 1;
    actual.pausaMin += Math.max(0, t.tiempo_pausa_minutos);
    if (t.cumple_sla_resolucion !== null) {
      actual.evaluadosSla += 1;
      if (t.cumple_sla_resolucion) actual.enMeta += 1;
    }
    if (t.estado === 'Cerrado' || t.estado === 'Resuelto - Por Verificar') {
      actual.resueltos += 1;
    }
    mapa.set(dia, actual);
  }

  const dias = Array.from(mapa.entries()).sort(([a], [b]) => a.localeCompare(b));
  return {
    volumen: dias.map(([, v]) => v.total),
    slaResolucion: dias.map(([, v]) =>
      v.evaluadosSla > 0 ? Math.round((v.enMeta * 1000) / v.evaluadosSla) / 10 : null,
    ),
    pausa: dias.map(([, v]) => v.pausaMin),
    resueltos: dias.map(([, v]) => v.resueltos),
  };
});

const seriesDiariasGerente = computed(() => {
  const detalle = (payloadGerente.value?.detalle_equipo ?? []).filter(
    (t) => t.estado !== 'Cancelado',
  );
  const mapa = new Map<
    string,
    {
      total: number;
      asigOk: number;
      asigEval: number;
      resOk: number;
      resEval: number;
      pausaMin: number;
    }
  >();

  for (const t of detalle) {
    const dia = (t.fecha_creacion ?? '').slice(0, 10);
    if (!dia) continue;
    const actual = mapa.get(dia) ?? {
      total: 0,
      asigOk: 0,
      asigEval: 0,
      resOk: 0,
      resEval: 0,
      pausaMin: 0,
    };
    actual.total += 1;
    actual.pausaMin += Math.max(0, t.tiempo_pausa_minutos);
    if (t.cumple_sla_asignacion !== null) {
      actual.asigEval += 1;
      if (t.cumple_sla_asignacion) actual.asigOk += 1;
    }
    if (t.cumple_sla_resolucion !== null) {
      actual.resEval += 1;
      if (t.cumple_sla_resolucion) actual.resOk += 1;
    }
    mapa.set(dia, actual);
  }

  const dias = Array.from(mapa.entries()).sort(([a], [b]) => a.localeCompare(b));
  return {
    volumen: dias.map(([, v]) => v.total),
    slaAsig: dias.map(([, v]) =>
      v.asigEval > 0 ? Math.round((v.asigOk * 1000) / v.asigEval) / 10 : null,
    ),
    slaRes: dias.map(([, v]) =>
      v.resEval > 0 ? Math.round((v.resOk * 1000) / v.resEval) / 10 : null,
    ),
    pausa: dias.map(([, v]) => v.pausaMin),
  };
});

interface TarjetaKpiSlaConfig {
  titulo: string;
  valor: string;
  valorSufijo: string;
  valorCompacto: boolean;
  subtitulo: string;
  estado: EstadoSemaforoInforme;
  estadoValor: EstadoSemaforoInforme;
  pildora: string;
  pildoraDestacada: boolean;
  serie: Array<number | null>;
  sparklineTipo: 'area' | 'step';
  sparklineAnchoCompleto: boolean;
}

function crearTarjetaKpi(
  cfg: Partial<TarjetaKpiSlaConfig> &
    Pick<TarjetaKpiSlaConfig, 'titulo' | 'valor' | 'estado' | 'serie'>,
): TarjetaKpiSlaConfig {
  return {
    titulo: cfg.titulo,
    valor: cfg.valor,
    valorSufijo: cfg.valorSufijo ?? '',
    valorCompacto: cfg.valorCompacto ?? false,
    subtitulo: cfg.subtitulo ?? '',
    estado: cfg.estado,
    estadoValor: cfg.estadoValor ?? cfg.estado,
    pildora: cfg.pildora ?? '',
    pildoraDestacada: cfg.pildoraDestacada ?? false,
    serie: cfg.serie,
    sparklineTipo: cfg.sparklineTipo ?? 'area',
    sparklineAnchoCompleto: cfg.sparklineAnchoCompleto ?? false,
  };
}

const tarjetasKpiSla = computed<TarjetaKpiSlaConfig[]>(() => {
  if (payloadTecnico.value) {
    const k = payloadTecnico.value.kpis;
    const nombreCorto = authStore.usuario?.nombre ?? 'Especialista';
    const promedioPausa = k.total_asignados > 0 ? k.total_pausa_minutos / k.total_asignados : 0;
    const tasaReapertura =
      k.total_asignados > 0 ? Math.round((k.reaperturas * 1000) / k.total_asignados) / 10 : 0;

    return [
      crearTarjetaKpi({
        titulo: 'Alcance del Corte',
        valor: `${nombreCorto} · ${k.total_asignados}`,
        valorCompacto: true,
        subtitulo: `Evaluables · ${rangoMesCorto.value}`,
        estado: 'neutral',
        serie: seriesDiariasTecnico.value.volumen,
      }),
      crearTarjetaKpi({
        titulo: 'SLA Resolución Neta',
        valor: `${k.pct_sla_resolucion}%`,
        subtitulo: `Prom. efectivo: ${formatearMinutos(k.promedio_efectivo_minutos)}`,
        pildora: 'Meta ≥ 90%',
        estado: evaluarSemaforoSla(k.pct_sla_resolucion, k.total_asignados),
        serie: seriesDiariasTecnico.value.slaResolucion,
      }),
      crearTarjetaKpi({
        titulo: 'Pausa Promedio',
        valor: formatearMinutos(promedioPausa),
        subtitulo: `Total desc.: ${formatearMinutos(k.total_pausa_minutos)} · ${k.en_espera} en espera`,
        estado: evaluarSemaforoPausa(promedioPausa, k.promedio_efectivo_minutos, k.total_asignados),
        serie: seriesDiariasTecnico.value.pausa,
        sparklineTipo: 'step',
        sparklineAnchoCompleto: true,
      }),
      crearTarjetaKpi({
        titulo: 'Resueltos y Apoyo',
        valor: `${k.resueltos_cerrados}/${k.total_asignados}`,
        valorSufijo: 'cerrados',
        subtitulo: `Apoyos: ${k.participaciones_apoyo} (${formatearMinutos(k.minutos_efectivos_apoyo)})`,
        pildora:
          k.reaperturas === 0 ? '0 reaperturas' : `${k.reaperturas} reap. (${tasaReapertura}%)`,
        estado: evaluarSemaforoReapertura(tasaReapertura, k.total_asignados),
        serie: seriesDiariasTecnico.value.resueltos,
      }),
    ];
  }

  if (payloadMesa.value) {
    const k = payloadMesa.value.kpis;
    const curva = payloadMesa.value.curva_diaria;
    const tieneCierres = k.cierres_confirmados + k.cierres_administrativos > 0;
    const estConf = evaluarSemaforoConformidad(
      k.pct_conformidad_usuario,
      k.total_ingresados_periodo,
      tieneCierres,
    );
    const estReap = evaluarSemaforoReapertura(k.tasa_reapertura_pct, k.total_ingresados_periodo);
    const estSupl = evaluarSemaforoSuplencias(k.suplencias_ejecutadas, k.total_ingresados_periodo);

    return [
      crearTarjetaKpi({
        titulo: 'Alcance del Corte',
        valor: `TI-MT · ${k.total_ingresados_periodo}`,
        valorCompacto: true,
        subtitulo: `Alcance N1: ${k.alcance_n1_ti_mt} · ${rangoMesCorto.value}`,
        estado: 'neutral',
        serie: curva.map((d) => d.ingresados),
      }),
      crearTarjetaKpi({
        titulo: 'Resolución FCR N1',
        valor: `${k.pct_fcr_sobre_n1}%`,
        subtitulo: `${k.resueltos_fcr_n1} directos N1 · ${k.pct_fcr_global}% global`,
        pildora: 'Meta ≥ 85%',
        estado: evaluarSemaforoSla(k.pct_fcr_sobre_n1, k.alcance_n1_ti_mt),
        serie: curva.map((d) => d.fcr_n1),
      }),
      crearTarjetaKpi({
        titulo: 'SLA Triaje / Asignación',
        valor: `${k.pct_sla_asignacion_n1}%`,
        subtitulo: `Prom. despacho: ${formatearMinutos(k.promedio_triaje_asignacion_minutos)}`,
        pildora: 'Meta ≥ 90%',
        estado: evaluarSemaforoSla(k.pct_sla_asignacion_n1, k.total_ingresados_periodo),
        serie: curva.map((d) => d.derivados),
      }),
      crearTarjetaKpi({
        titulo: 'Gobernanza y Cierres',
        valor: `${k.pct_conformidad_usuario}%`,
        valorSufijo: 'conformidad',
        pildora: `Reap.: ${k.tasa_reapertura_pct}% · Supl.: ${k.suplencias_ejecutadas}`,
        pildoraDestacada: true,
        estado: peorEstadoSemaforo(estConf, estReap, estSupl),
        estadoValor: estConf,
        serie: curva.map((d) => d.cierres_confirmados),
      }),
    ];
  }

  if (payloadGerente.value) {
    const k = payloadGerente.value.kpis;
    const promedioPausa = k.evaluables > 0 ? k.total_pausa_minutos / k.evaluables : 0;

    return [
      crearTarjetaKpi({
        titulo: 'Alcance del Corte',
        valor: `${k.codigo_sub_gerencia} · ${k.evaluables}`,
        valorCompacto: true,
        subtitulo: `${k.resueltos_cerrados} res. · ${k.activos} act. · ${rangoMesCorto.value}`,
        estado: 'neutral',
        serie: seriesDiariasGerente.value.volumen,
      }),
      crearTarjetaKpi({
        titulo: 'SLA Asignación Área',
        valor: `${k.pct_sla_asignacion}%`,
        subtitulo: `Prom. ${formatearMinutos(k.promedio_asignacion_minutos)}`,
        pildora: 'Meta ≥ 90%',
        estado: evaluarSemaforoSla(k.pct_sla_asignacion, k.evaluables),
        serie: seriesDiariasGerente.value.slaAsig,
      }),
      crearTarjetaKpi({
        titulo: 'SLA Resolución Área',
        valor: `${k.pct_sla_resolucion}%`,
        subtitulo: `Prom. efectivo: ${formatearMinutos(k.promedio_efectivo_minutos)}`,
        pildora: 'Meta ≥ 90%',
        estado: evaluarSemaforoSla(k.pct_sla_resolucion, k.evaluables),
        serie: seriesDiariasGerente.value.slaRes,
      }),
      crearTarjetaKpi({
        titulo: 'Pausa Promedio',
        valor: formatearMinutos(promedioPausa),
        subtitulo: `Total: ${formatearMinutos(k.total_pausa_minutos)} · ${k.suplencias_recibidas} supl.`,
        estado: evaluarSemaforoPausa(promedioPausa, k.promedio_efectivo_minutos, k.evaluables),
        serie: seriesDiariasGerente.value.pausa,
        sparklineTipo: 'step',
        sparklineAnchoCompleto: true,
      }),
    ];
  }

  const k = payloadGlobal.value?.kpis;
  const evol = payloadGlobal.value?.evolucion_mensual ?? [];
  const evaluables = k?.evaluables ?? 0;
  const estConf = evaluarSemaforoConformidad(k?.pct_conformidad_usuario ?? 0, evaluables, true);
  const estReap = evaluarSemaforoReapertura(k?.tasa_reapertura_pct ?? 0, evaluables);
  const estSupl = evaluarSemaforoSuplencias(k?.total_suplencias ?? 0, evaluables);

  return [
    crearTarjetaKpi({
      titulo: 'Alcance del Corte',
      valor: `Global TI · ${evaluables}`,
      valorCompacto: true,
      subtitulo: `${k?.resueltos_cerrados ?? 0} res. · ${rangoMesCorto.value}`,
      estado: 'neutral',
      serie: evol.map((m) => m.evaluables),
    }),
    crearTarjetaKpi({
      titulo: 'SLA Asignación Global',
      valor: `${k?.pct_sla_asignacion ?? 0}%`,
      subtitulo: `Prom. ${formatearMinutos(k?.promedio_asignacion_minutos ?? 0)}`,
      pildora: 'Meta ≥ 90%',
      estado: evaluarSemaforoSla(k?.pct_sla_asignacion ?? 0, evaluables),
      serie: evol.map((m) => m.pct_sla_asignacion),
    }),
    crearTarjetaKpi({
      titulo: 'SLA Resolución Global',
      valor: `${k?.pct_sla_resolucion ?? 0}%`,
      subtitulo: `Prom. efectivo: ${formatearMinutos(k?.promedio_efectivo_minutos ?? 0)}`,
      pildora: 'Meta ≥ 90%',
      estado: evaluarSemaforoSla(k?.pct_sla_resolucion ?? 0, evaluables),
      serie: evol.map((m) => m.pct_sla_resolucion),
    }),
    crearTarjetaKpi({
      titulo: 'Gobernanza y Calidad',
      valor: `${k?.pct_conformidad_usuario ?? 0}%`,
      valorSufijo: 'conformidad',
      pildora: `Reap.: ${k?.tasa_reapertura_pct ?? 0}% · Supl.: ${k?.total_suplencias ?? 0}`,
      pildoraDestacada: true,
      estado: peorEstadoSemaforo(estConf, estReap, estSupl),
      estadoValor: estConf,
      serie: evol.map((m) => m.resueltos_cerrados),
    }),
  ];
});

const kpisParaPdf = computed<PdfKpiItem[]>(() =>
  tarjetasKpiSla.value.map((k) => ({
    titulo: k.titulo,
    valor: k.valorSufijo ? `${k.valor} ${k.valorSufijo}` : k.valor,
    subtitulo: k.subtitulo,
    ...(k.pildora ? { pildora: k.pildora } : {}),
    estado: k.estado,
  })),
);

// ============================================================================
// 2. AUDITORÍA DIDÁCTICA DE FÓRMULA SLA (TECNICO)
// ============================================================================

const segmentosSlaTecnico = computed(() => {
  const d = payloadTecnico.value?.desglose_sla;
  const total = payloadTecnico.value?.kpis.total_asignados ?? 0;
  if (!d || total <= 0) {
    return { total: 0, pesoEnMeta: 0, pctMeta: 0, pctPausados: 0, pctFuera: 0 };
  }
  const pctMeta = Math.round((d.en_meta * 1000) / total) / 10;
  const pctPausados = Math.round((d.pausados_descontados.tickets_con_pausa * 1000) / total) / 10;
  const pctFuera = Math.round((d.fuera_de_meta * 1000) / total) / 10;
  const pesoEnMeta = Math.max(
    1,
    d.en_meta - Math.min(d.en_meta, d.pausados_descontados.tickets_con_pausa),
  );
  return { total, pesoEnMeta, pctMeta, pctPausados, pctFuera };
});

const iconoSegmentoSlaTecnico = computed(() => {
  if (segmentoSlaActivo.value === 'pausados') return 'pause_circle_outline';
  if (segmentoSlaActivo.value === 'fuera_meta') return 'warning_amber';
  return 'check_circle_outline';
});

const detalleSegmentoSlaTecnico = computed<{ encabezado: string; cuerpo: string }>(() => {
  const d = payloadTecnico.value?.desglose_sla;
  if (!d) return { encabezado: '', cuerpo: '' };
  const codArea = informe.value?.meta.filtros_aplicados.codigo_sub_gerencia ?? 'TI';

  if (segmentoSlaActivo.value === 'pausados') {
    const activos = d.pausados_descontados.por_motivo
      .filter((m) => m.tickets > 0 || m.minutos > 0)
      .map((m) => `${m.tickets} por ${m.motivo} (${formatearMinutos(m.minutos)})`);
    return {
      encabezado: `⏸ ${d.pausados_descontados.tickets_con_pausa} Tickets con Reloj Pausado (${segmentosSlaTecnico.value.pctPausados}%):`,
      cuerpo:
        activos.length > 0
          ? `${activos.join(' · ')}. Descontados íntegramente de la fórmula SLA (${formatearMinutos(d.pausados_descontados.total_minutos_descontados)}).`
          : 'No se registraron minutos de pausa en los tickets principales del período.',
    };
  }

  if (segmentoSlaActivo.value === 'fuera_meta') {
    return {
      encabezado: `⚠ ${d.fuera_de_meta} Tickets Excedidos (${segmentosSlaTecnico.value.pctFuera}%):`,
      cuerpo:
        'Superaron la ventana neta de resolución (tiempo efectivo en estado En Progreso mayor a la meta de su prioridad SLA).',
    };
  }

  return {
    encabezado: `✓ ${d.en_meta} Tickets Cumplidos en Meta (${segmentosSlaTecnico.value.pctMeta}%):`,
    cuerpo: `Tiempo neto dentro del parámetro oficial de ${codArea}.`,
  };
});

// ============================================================================
// 3. MEDIDORES HORIZONTALES SLA + CONFIGURACIONES CHART.JS POR ROL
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
    const grupos = new Map<
      string,
      { etiqueta: string; total: number; evaluados: number; enMeta: number }
    >();

    for (const t of payloadTecnico.value.bitacora_tickets) {
      if (t.rol_participacion !== 'PRINCIPAL' || t.estado === 'Cancelado') continue;
      const sedeCorta = abreviarOficina(t.oficina_solicitante);
      const clave = `${sedeCorta} · ${t.departamento_solicitante}`;
      const actual = grupos.get(clave) ?? {
        etiqueta: clave,
        total: 0,
        evaluados: 0,
        enMeta: 0,
      };
      actual.total += 1;
      if (t.cumple_sla_resolucion !== null) {
        actual.evaluados += 1;
        if (t.cumple_sla_resolucion) actual.enMeta += 1;
      }
      grupos.set(clave, actual);
    }

    const topSedes = Array.from(grupos.entries())
      .sort(([, a], [, b]) => b.total - a.total)
      .slice(0, 5);

    return {
      titulo: 'Cumplimiento SLA por Sede / Departamento Atendido',
      subtitulo: `Efectividad neta del especialista en sus ${topSedes.length} principales dependencias`,
      etiquetaMeta: 'Línea Negra = Meta 90%',
      items: topSedes.map(([clave, g]) => {
        const base = g.evaluados > 0 ? g.evaluados : g.total;
        const pct = base > 0 ? Math.round((g.enMeta * 1000) / base) / 10 : 0;
        return {
          id: `sla-dep-${clave}`,
          etiqueta: g.etiqueta,
          auxiliar: `${g.total} tickets`,
          valorTexto: `${pct}%`,
          porcentajeBarra: pct,
          metaPct: 90,
          tonoChip: claseSemaforoPct(pct, base, 90),
        };
      }),
    };
  }

  if (payloadMesa.value) {
    const k = payloadMesa.value.kpis;
    const estabilidad = Math.max(0, Math.round((100 - k.tasa_reapertura_pct) * 100) / 100);
    return {
      titulo: 'Indicadores de Eficiencia Nivel 1 (TI-MT)',
      subtitulo: 'Cumplimiento frente a estándares operativos de Mesa Técnica',
      etiquetaMeta: 'Línea Negra = Meta 90%',
      items: [
        {
          id: 'mt-fcr',
          etiqueta: 'Contención FCR sobre Alcance N1',
          auxiliar: `${k.resueltos_fcr_n1}/${k.alcance_n1_ti_mt} cerrados`,
          valorTexto: `${k.pct_fcr_sobre_n1}%`,
          porcentajeBarra: k.pct_fcr_sobre_n1,
          metaPct: 85,
          tonoChip: claseSemaforoPct(k.pct_fcr_sobre_n1, k.alcance_n1_ti_mt, 85),
        },
        {
          id: 'mt-asig',
          etiqueta: 'SLA Triaje y Derivación',
          auxiliar: `Prom. ${formatearMinutos(k.promedio_triaje_asignacion_minutos)}`,
          valorTexto: `${k.pct_sla_asignacion_n1}%`,
          porcentajeBarra: k.pct_sla_asignacion_n1,
          metaPct: 90,
          tonoChip: claseSemaforoPct(k.pct_sla_asignacion_n1, k.total_ingresados_periodo, 90),
        },
        {
          id: 'mt-conf',
          etiqueta: 'Conformidad Usuaria en Cierres',
          auxiliar: `${k.cierres_confirmados} confirmados`,
          valorTexto: `${k.pct_conformidad_usuario}%`,
          porcentajeBarra: k.pct_conformidad_usuario,
          metaPct: 90,
          tonoChip: claseSemaforoPct(k.pct_conformidad_usuario, k.cierres_confirmados, 90),
        },
        {
          id: 'mt-calidad',
          etiqueta: 'Estabilidad sin Reapertura',
          auxiliar: `${k.reaperturas} reaperturas`,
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
      subtitulo: 'Efectividad individual de resolución neta frente a meta institucional',
      etiquetaMeta: 'Línea Negra = Meta 90%',
      items: lista.map((t) => ({
        id: `tec-${t.tecnico_id}`,
        etiqueta: t.tecnico,
        auxiliar: `${t.resueltos_cerrados}/${t.asignados_principal} cerr.`,
        valorTexto: `${t.pct_sla_resolucion}%`,
        porcentajeBarra: t.pct_sla_resolucion,
        metaPct: 90,
        tonoChip: claseSemaforoPct(t.pct_sla_resolucion, t.asignados_principal, 90),
      })),
    };
  }

  const oficinas = payloadGlobal.value?.top_oficinas_departamentos.top_oficinas.slice(0, 7) ?? [];
  return {
    titulo: 'Salud SLA en Top 7 Sedes y Oficinas Postales',
    subtitulo: 'Identificación inmediata de oficinas con rezago por déficit de hardware o energía',
    etiquetaMeta: 'Línea Negra = Meta 90%',
    items: oficinas.map((o) => ({
      id: `ofi-${o.oficina_id}`,
      etiqueta: `${o.codigo_oficina} · ${o.oficina}`,
      auxiliar: `${o.total} inc.`,
      valorTexto: `${o.pct_sla_resolucion}%`,
      porcentajeBarra: o.pct_sla_resolucion,
      metaPct: 90,
      tonoChip: claseSemaforoPct(o.pct_sla_resolucion, o.total, 90),
    })),
  };
});

const COLOR_POR_ESTADO: Record<string, string> = {
  Cerrado: '#0F766E',
  'Resuelto - Por Verificar': '#14B8A6',
  'En Progreso': '#0284C7',
  Asignado: '#3B82F6',
  'En Espera': '#F59E0B',
  'No Resuelto': '#F97316',
  Reabierto: '#F43F5E',
  Abierto: '#8B5CF6',
  Cancelado: '#94A3B8',
};

const PALETA_PAUSAS = ['#0F766E', '#0284C7', '#F59E0B', '#F43F5E', '#8B5CF6'];

const totalEstadosTecnico = computed(() =>
  (payloadTecnico.value?.graficos.por_estado ?? []).reduce((acc, e) => acc + e.cantidad, 0),
);

const titulosGraficos = computed(() => {
  if (payloadTecnico.value) {
    const tot = totalEstadosTecnico.value;
    const evals = payloadTecnico.value.kpis.total_asignados;
    return {
      g1Titulo: 'Distribución por Estado',
      g1Sub:
        tot !== evals
          ? `${tot} en bitácora · ${evals} evaluables`
          : 'Cierres confirmados, admin., pausas y activos',
      g2Titulo: 'Volumen por Dependencia',
      g2Sub: 'Top oficinas atendidas por el técnico',
    };
  }
  if (payloadMesa.value) {
    return {
      g1Titulo: 'Embudo de Derivación',
      g1Sub: 'TI-MT vs. Sub-Gerencias N2',
      g2Titulo: 'Curva Diaria de Recepción',
      g2Sub: 'FCR Nivel 1 vs. Derivados por jornada',
    };
  }
  if (payloadGerente.value) {
    return {
      g1Titulo: 'Carga por Especialista',
      g1Sub: 'Cerrados vs. Activos en bandeja',
      g2Titulo: 'Motivos de Pausa SLA',
      g2Sub: 'Cuellos de botella del área',
    };
  }
  return {
    g1Titulo: 'Evolución Mensual (6 Meses)',
    g1Sub: 'Volumen vs. % SLA Resolución',
    g2Titulo: 'Benchmarking Áreas TI',
    g2Sub: 'Asignación vs. Resolución (%)',
  };
});

const centroGrafico1 = computed(() => {
  if (payloadTecnico.value && totalEstadosTecnico.value > 0) {
    return { total: `${totalEstadosTecnico.value}`, caption: 'tickets' };
  }
  return { total: '', caption: '' };
});

const centroGrafico2 = computed(() => {
  if (payloadGerente.value) {
    const tot = payloadGerente.value.motivos_pausa.reduce((a, m) => a + m.minutos_totales, 0);
    if (tot > 0) {
      return { total: formatearMinutos(tot), caption: 'en pausa' };
    }
  }
  return { total: '', caption: '' };
});

const chart1Config = computed<ConfigGraficoInforme | null>(() => {
  if (payloadTecnico.value) {
    const items = payloadTecnico.value.graficos.por_estado.filter((e) => e.cantidad > 0);
    if (items.length === 0) return null;

    const cfg: ChartConfiguration<'doughnut', number[], string> = {
      type: 'doughnut',
      data: {
        labels: items.map((e) => `${e.estado} (${e.cantidad})`),
        datasets: [
          {
            data: items.map((e) => e.cantidad),
            backgroundColor: items.map((e) => COLOR_POR_ESTADO[e.estado] ?? '#0F766E'),
            borderColor: '#FFFFFF',
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 9,
              boxHeight: 9,
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 10,
              font: { family: 'Inter, sans-serif', size: 10.5 },
              color: '#475569',
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const val = Number(ctx.raw ?? 0);
                const pct =
                  totalEstadosTecnico.value > 0
                    ? Math.round((val * 1000) / totalEstadosTecnico.value) / 10
                    : 0;
                return ` ${val} tickets (${pct}%)`;
              },
            },
          },
        },
      },
    };
    return cfg;
  }

  if (payloadMesa.value) {
    const emb = payloadMesa.value.embudo_derivacion;
    const datos = [
      { codigo: 'TI-MT', valor: emb.resueltos_directo_n1 + emb.en_cola_n1 },
      ...emb.derivados_por_sub_gerencia.slice(0, 4).map((d) => ({
        codigo: d.codigo,
        valor: d.total,
      })),
    ];
    if (datos.every((d) => d.valor === 0)) return null;

    const cfg: ChartConfiguration<'bar', number[], string> = {
      type: 'bar',
      data: {
        labels: datos.map((d) => d.codigo),
        datasets: [
          {
            label: 'Tickets',
            data: datos.map((d) => d.valor),
            backgroundColor: datos.map((_, idx) => (idx === 0 ? '#10B981' : '#0F766E')),
            borderRadius: 6,
            maxBarThickness: 42,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#475569', font: { size: 11 } } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#64748B', font: { size: 11 } },
            grid: { color: '#F1F5F9' },
          },
        },
      },
    };
    return cfg;
  }

  if (payloadGerente.value) {
    const lista = payloadGerente.value.comparativa_tecnicos.slice(0, 6);
    if (lista.length === 0) return null;

    const cfg: ChartConfiguration<'bar', number[], string> = {
      type: 'bar',
      data: {
        labels: lista.map((t) => (t.tecnico.split(' ')[0] ?? t.tecnico).slice(0, 12)),
        datasets: [
          {
            label: 'Cerrados',
            data: lista.map((t) => t.resueltos_cerrados),
            backgroundColor: '#0F766E',
            borderRadius: 6,
          },
          {
            label: 'Activos',
            data: lista.map((t) => t.activos + t.en_espera),
            backgroundColor: '#F59E0B',
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              boxWidth: 9,
              font: { family: 'Inter, sans-serif', size: 10.5 },
              color: '#475569',
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#475569', font: { size: 11 } } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#64748B', font: { size: 11 } },
            grid: { color: '#F1F5F9' },
          },
        },
      },
    };
    return cfg;
  }

  if (payloadGlobal.value) {
    const lista = payloadGlobal.value.evolucion_mensual;
    if (lista.length === 0) return null;

    const cfg: ChartConfiguration<'bar' | 'line', number[], string> = {
      type: 'bar',
      data: {
        labels: lista.map((m) => formatearPeriodoCorto(m.periodo).split(' ')[0] ?? m.periodo),
        datasets: [
          {
            type: 'bar',
            label: 'Tickets',
            data: lista.map((m) => m.total),
            backgroundColor: '#0F766E',
            borderRadius: 6,
            yAxisID: 'y',
          },
          {
            type: 'line',
            label: '% SLA',
            data: lista.map((m) => Math.round(m.pct_sla_resolucion)),
            borderColor: '#F43F5E',
            backgroundColor: '#F43F5E',
            borderWidth: 2,
            pointRadius: 3.5,
            tension: 0.25,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              boxWidth: 9,
              font: { family: 'Inter, sans-serif', size: 10.5 },
              color: '#475569',
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#475569', font: { size: 11 } } },
          y: {
            beginAtZero: true,
            position: 'left',
            ticks: { precision: 0, color: '#64748B', font: { size: 10 } },
            grid: { color: '#F1F5F9' },
          },
          y1: {
            beginAtZero: true,
            max: 100,
            position: 'right',
            ticks: { color: '#F43F5E', font: { size: 10 }, callback: (v) => `${v}%` },
            grid: { drawOnChartArea: false },
          },
        },
      },
    };
    return cfg;
  }

  return null;
});

const chart2Config = computed<ConfigGraficoInforme | null>(() => {
  if (payloadTecnico.value) {
    const lista = payloadTecnico.value.graficos.top_departamentos.slice(0, 5);
    if (lista.length === 0) return null;

    const conteoNombres = new Map<string, number>();
    for (const d of lista) {
      conteoNombres.set(d.departamento, (conteoNombres.get(d.departamento) ?? 0) + 1);
    }

    const etiquetas = lista.map((d) => {
      const repetido = (conteoNombres.get(d.departamento) ?? 0) > 1;
      const base = repetido ? `${abreviarOficina(d.oficina)} · ${d.departamento}` : d.departamento;
      return base.length > 26 ? `${base.slice(0, 24)}…` : base;
    });

    const cfg: ChartConfiguration<'bar', number[], string> = {
      type: 'bar',
      data: {
        labels: etiquetas,
        datasets: [
          {
            label: 'Tickets',
            data: lista.map((d) => d.cantidad),
            backgroundColor: '#0F766E',
            borderRadius: 6,
            maxBarThickness: 28,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#64748B', font: { size: 11 } },
            grid: { color: '#F1F5F9' },
          },
          y: {
            grid: { display: false },
            ticks: { color: '#334155', font: { family: 'Inter, sans-serif', size: 11 } },
          },
        },
      },
    };
    return cfg;
  }

  if (payloadMesa.value) {
    const serie = payloadMesa.value.curva_diaria;
    if (serie.length === 0) return null;

    const cfg: ChartConfiguration<'bar', number[], string> = {
      type: 'bar',
      data: {
        labels: serie.map((d) => d.fecha.slice(8, 10)),
        datasets: [
          {
            label: 'FCR Nivel 1',
            data: serie.map((d) => d.fcr_n1),
            backgroundColor: '#0F766E',
            borderRadius: 5,
          },
          {
            label: 'Derivados N2',
            data: serie.map((d) => d.derivados),
            backgroundColor: '#F43F5E',
            borderRadius: 5,
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              boxWidth: 9,
              font: { family: 'Inter, sans-serif', size: 10.5 },
              color: '#475569',
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            ticks: { color: '#64748B', font: { size: 10 } },
          },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: { precision: 0, color: '#64748B', font: { size: 10 } },
            grid: { color: '#F1F5F9' },
          },
        },
      },
    };
    return cfg;
  }

  if (payloadGerente.value) {
    const items = payloadGerente.value.motivos_pausa.filter((m) => m.minutos_totales > 0);
    if (items.length === 0) return null;

    const cfg: ChartConfiguration<'doughnut', number[], string> = {
      type: 'doughnut',
      data: {
        labels: items.map((m) => `${m.motivo} (${m.pct_minutos}%)`),
        datasets: [
          {
            data: items.map((m) => Math.round(m.minutos_totales)),
            backgroundColor: items.map(
              (_, idx) => PALETA_PAUSAS[idx % PALETA_PAUSAS.length] ?? '#0F766E',
            ),
            borderColor: '#FFFFFF',
            borderWidth: 2,
          },
        ],
      },
      options: {
        cutout: '60%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 9,
              font: { family: 'Inter, sans-serif', size: 10.5 },
              color: '#475569',
            },
          },
        },
      },
    };
    return cfg;
  }

  if (payloadGlobal.value) {
    const lista = payloadGlobal.value.benchmarking_areas;
    if (lista.length === 0) return null;

    const cfg: ChartConfiguration<'bar', number[], string> = {
      type: 'bar',
      data: {
        labels: lista.map((b) => `${b.codigo} (${b.total})`),
        datasets: [
          {
            label: 'Asignación',
            data: lista.map((b) => Math.round(b.pct_sla_asignacion)),
            backgroundColor: '#14B8A6',
            borderRadius: 5,
          },
          {
            label: 'Resolución',
            data: lista.map((b) => Math.round(b.pct_sla_resolucion)),
            backgroundColor: '#0F766E',
            borderRadius: 5,
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              boxWidth: 9,
              font: { family: 'Inter, sans-serif', size: 10.5 },
              color: '#475569',
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#475569', font: { size: 11 } } },
          y: {
            beginAtZero: true,
            max: 100,
            ticks: { color: '#64748B', font: { size: 10 }, callback: (v) => `${v}%` },
            grid: { color: '#F1F5F9' },
          },
        },
      },
    };
    return cfg;
  }

  return null;
});

const chart3Config = computed<ConfigGraficoInforme | null>(() => {
  const lista = (payloadGlobal.value?.top_oficinas_departamentos.top_departamentos ?? []).slice(
    0,
    7,
  );
  if (lista.length === 0) return null;

  const cfg: ChartConfiguration<'bar', number[], string> = {
    type: 'bar',
    data: {
      labels: lista.map((d) => `${abreviarOficina(d.oficina)} · ${d.departamento}`),
      datasets: [
        {
          label: 'Incidencias',
          data: lista.map((d) => d.total),
          backgroundColor: '#0F766E',
          borderRadius: 6,
          maxBarThickness: 24,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { precision: 0, color: '#64748B', font: { size: 11 } },
          grid: { color: '#F1F5F9' },
        },
        y: {
          grid: { display: false },
          ticks: { color: '#334155', font: { family: 'Inter, sans-serif', size: 11 } },
        },
      },
    },
  };
  return cfg;
});

// ============================================================================
// 4. NODOS UNIFICADOS PARA LÍNEA DE TIEMPO Y TABLA FORMAL
// ============================================================================

interface NodoTrazabilidad {
  key: string;
  codigo: string;
  titulo: string;
  subtitulo: string;
  servicio: string;
  descripcion: string;
  prioridad?: string;
  metricaPrimariaLabel: string;
  metricaPrimariaValor: string;
  metricaSecundaria: string;
  pausaDescontadaTexto: string;
  fechaTexto: string;
  barraLabel: string;
  pctBarra: number;
  estadoCorto: string;
  semaforo: 'ok' | 'warn' | 'bad' | 'info';
  etiquetaSemaforo: string;
}

const encabezadoTrazabilidad = computed(() => {
  const nombre = authStore.usuario?.nombre ?? '';
  if (payloadTecnico.value) {
    return {
      titulo: `Línea de Tiempo Cronológica de Intervenciones${nombre ? ` — ${nombre}` : ''}`,
      subtitulo: 'Cada nodo muestra consumo de ventana SLA neta, pausas descontadas y conformidad',
    };
  }
  if (payloadMesa.value) {
    return {
      titulo: 'Cronología de Eventos de Triaje, Suplencias y Control de Calidad',
      subtitulo: 'Trazabilidad de actuaciones de Mesa Técnica Nivel 1',
    };
  }
  if (payloadGerente.value) {
    return {
      titulo: `Intervenciones Recientes Auditadas en ${payloadGerente.value.kpis.codigo_sub_gerencia}`,
      subtitulo: 'Consolidado cronológico de los especialistas del área',
    };
  }
  return {
    titulo: 'Auditoría Consolidada de Sub-Gerencias e Intervenciones Destacadas',
    subtitulo: 'Trazabilidad transversal TI-MT · TI-SOP · TI-RED',
  };
});

const ETIQUETA_CONTROL_MESA: Record<string, string> = {
  POR_VERIFICAR: 'Por Verificar',
  ABIERTO_N1: 'Abierto N1',
  REABIERTO: 'Reabierto',
  SUPLENCIA: 'Suplencia',
  CIERRE_ADMINISTRATIVO: 'Admin.',
};

const nodosTimelineBase = computed<NodoTrazabilidad[]>(() => {
  if (payloadTecnico.value) {
    return payloadTecnico.value.bitacora_tickets.map((t) => {
      const metaMin = Math.max(1, t.meta_resolucion_minutos);
      const pctVentana = Math.min(100, (t.tiempo_efectivo_minutos * 100) / metaMin);
      const semaforo: 'ok' | 'warn' | 'bad' =
        t.estado === 'En Espera' ? 'warn' : t.cumple_sla_resolucion === false ? 'bad' : 'ok';
      const etiquetaSemaforo =
        t.estado === 'En Espera'
          ? 'PAUSA'
          : t.cumple_sla_resolucion === false
            ? 'EXCEDIDO'
            : 'CUMPLE';
      const estadoCorto =
        t.estado === 'Cerrado'
          ? 'Confirmado'
          : t.estado === 'Resuelto - Por Verificar'
            ? 'Por Verificar'
            : t.estado;

      return {
        key: `tec-${t.rol_participacion}-${t.id}`,
        codigo: t.folio,
        titulo: `${abreviarOficina(t.oficina_solicitante)} · ${t.departamento_solicitante}`,
        subtitulo:
          t.rol_participacion === 'APOYO' ? 'Colaboración de Apoyo' : 'Responsable Principal',
        servicio: t.catalogo_incidencia,
        descripcion: `${t.catalogo_incidencia}${t.ultimo_motivo_pausa ? ` · Pausa registrada: ${t.ultimo_motivo_pausa}.` : '.'}`,
        prioridad: t.prioridad,
        metricaPrimariaLabel: 'Tiempo Neto',
        metricaPrimariaValor: formatearMinutos(t.tiempo_efectivo_minutos),
        metricaSecundaria:
          t.tiempo_pausa_minutos > 0
            ? `Pausa desc.: ${formatearMinutos(t.tiempo_pausa_minutos)}`
            : `Meta: ${formatearMinutos(t.meta_resolucion_minutos)}`,
        pausaDescontadaTexto:
          t.tiempo_pausa_minutos > 0 ? formatearMinutos(t.tiempo_pausa_minutos) : '',
        fechaTexto: formatearFechaHoraCorta(t.fecha_creacion),
        barraLabel: 'Ventana SLA',
        pctBarra: pctVentana,
        estadoCorto,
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
      const etiquetaCorto = ETIQUETA_CONTROL_MESA[b.categoria_control] ?? b.categoria_control;
      return {
        key: `mt-${b.id}`,
        codigo: b.folio,
        titulo: `${b.departamento_solicitante} · ${b.solicitante}`,
        subtitulo: `${b.codigo_sub_gerencia} (${b.tecnico ?? 'Sin técnico asignado'})`,
        servicio: etiquetaCorto,
        descripcion: `${etiquetaCorto}${b.cantidad_reaperturas > 0 ? ` · ${b.cantidad_reaperturas} reapertura(s)` : ''}${b.tuvo_suplencia ? ' · Suplencia N1 registrada' : ''}`,
        prioridad: b.prioridad,
        metricaPrimariaLabel: 'En estado actual',
        metricaPrimariaValor: formatearMinutos(b.minutos_en_estado_actual),
        metricaSecundaria: b.tipo_cierre ? `Cierre: ${b.tipo_cierre}` : '',
        pausaDescontadaTexto: '',
        fechaTexto: formatearFechaHoraCorta(b.fecha_creacion),
        barraLabel: 'Ventana SLA',
        pctBarra:
          b.categoria_control === 'POR_VERIFICAR'
            ? 85
            : b.categoria_control === 'REABIERTO'
              ? 100
              : 55,
        estadoCorto: etiquetaCorto,
        semaforo,
        etiquetaSemaforo: b.categoria_control === 'REABIERTO' ? 'PAUSA' : 'CUMPLE',
      };
    });
  }

  if (payloadGerente.value) {
    return payloadGerente.value.detalle_equipo.map((t) => {
      const semaforo: 'ok' | 'warn' | 'bad' =
        t.estado === 'En Espera' ? 'warn' : t.cumple_sla_resolucion === false ? 'bad' : 'ok';
      return {
        key: `ga-${t.id}`,
        codigo: t.folio,
        titulo: t.tecnico ?? 'Sin especialista asignado',
        subtitulo: `${t.departamento_solicitante}${t.cantidad_apoyos > 0 ? ` · +${t.cantidad_apoyos} apoyo(s)` : ''}`,
        servicio: t.catalogo_incidencia,
        descripcion: `${t.catalogo_incidencia}${t.ultimo_motivo_pausa ? ` · Pausa: ${t.ultimo_motivo_pausa}` : ''}${t.tuvo_suplencia ? ' · Asignado en suplencia N1' : ''}`,
        prioridad: t.prioridad,
        metricaPrimariaLabel: 'Tiempo Neto',
        metricaPrimariaValor: formatearMinutos(t.tiempo_efectivo_minutos),
        metricaSecundaria: `Asig.: ${formatearMinutos(t.tiempo_asignacion_minutos)} · Pausa: ${formatearMinutos(t.tiempo_pausa_minutos)}`,
        pausaDescontadaTexto:
          t.tiempo_pausa_minutos > 0 ? formatearMinutos(t.tiempo_pausa_minutos) : '',
        fechaTexto: formatearFechaHoraCorta(t.fecha_creacion),
        barraLabel: 'Ventana SLA',
        pctBarra:
          t.cumple_sla_resolucion === false ? 100 : t.cumple_sla_asignacion === false ? 75 : 45,
        estadoCorto: t.estado,
        semaforo,
        etiquetaSemaforo:
          t.estado === 'En Espera'
            ? 'PAUSA'
            : t.cumple_sla_resolucion === false
              ? 'EXCEDIDO'
              : 'CUMPLE',
      };
    });
  }

  return (payloadGlobal.value?.resumen_sub_gerencias ?? []).map((sg) => {
    const totalVol = sg.carga_activa + sg.en_espera + sg.resueltos_cerrados + sg.no_resueltos;
    const semaforo: 'ok' | 'warn' | 'bad' | 'info' =
      totalVol === 0
        ? 'info'
        : sg.pct_sla_resolucion >= 90
          ? 'ok'
          : sg.pct_sla_resolucion >= 75
            ? 'warn'
            : 'bad';
    return {
      key: `sg-${sg.sub_gerencia_id}`,
      codigo: sg.codigo,
      titulo: sg.sub_gerencia,
      subtitulo: `${sg.tecnicos_activos} especialistas activos`,
      servicio: 'Consolidado Sub-Gerencia',
      descripcion: `Resueltos/Cerrados: ${sg.resueltos_cerrados} · Carga activa: ${sg.carga_activa} · En espera: ${sg.en_espera} · No resueltos: ${sg.no_resueltos} · Cierres admin.: ${sg.cierres_administrativos}`,
      metricaPrimariaLabel: 'SLA Resolución',
      metricaPrimariaValor: `${sg.pct_sla_resolucion}%`,
      metricaSecundaria: `SLA Asig.: ${sg.pct_sla_asignacion}% · Conformidad: ${sg.pct_conformidad_usuario}%`,
      pausaDescontadaTexto: '',
      fechaTexto: '',
      barraLabel: 'Cumplimiento',
      pctBarra: sg.pct_sla_resolucion,
      estadoCorto: `${sg.pct_sla_resolucion}%`,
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
      n.servicio.toLowerCase().includes(q) ||
      n.descripcion.toLowerCase().includes(q),
  );
});

const nodosTimelinePaginados = computed(() =>
  nodosTimelineFiltrados.value.slice(0, limiteTimelineVisible.value),
);

const columnasTablaTrazabilidad: QTableColumn<NodoTrazabilidad>[] = [
  { name: 'codigo', label: 'Folio', field: 'codigo', align: 'left', sortable: true },
  { name: 'fechaTexto', label: 'Timestamp', field: 'fechaTexto', align: 'left', sortable: true },
  { name: 'titulo', label: 'Sede / Departamento', field: 'titulo', align: 'left', sortable: true },
  { name: 'servicio', label: 'Servicio', field: 'servicio', align: 'left', sortable: true },
  { name: 'descripcion', label: 'Diagnóstico y Solución', field: 'descripcion', align: 'left' },
  {
    name: 'metricaPrimariaValor',
    label: 'Tiempo Neto',
    field: 'metricaPrimariaValor',
    align: 'left',
  },
  { name: 'semaforo', label: 'SLA', field: 'etiquetaSemaforo', align: 'right' },
];

const columnasHallazgosTecnico: QTableColumn<
  InformeGestionTecnicoPayload['hallazgos_repuestos'][number]
>[] = [
  { name: 'folio', label: 'Folio Origen', field: 'folio', align: 'left', sortable: true },
  {
    name: 'departamento_solicitante',
    label: 'Sede / Oficina Postal',
    field: 'departamento_solicitante',
    align: 'left',
    sortable: true,
  },
  {
    name: 'catalogo_incidencia',
    label: 'Componente / Insumo',
    field: 'catalogo_incidencia',
    align: 'left',
  },
  {
    name: 'detalle',
    label: 'Especificación Técnica / Causa Raíz',
    field: 'causa_raiz',
    align: 'left',
  },
  { name: 'estado', label: 'Estado Reloj', field: 'estado', align: 'center' },
  { name: 'prioridad', label: 'Prioridad', field: 'prioridad', align: 'center' },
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

// ============================================================================
// 5. ANEXO Y CAPTURA PNG HD PARA VISTA PREVIA PDF INSTITUCIONAL
// ============================================================================

const anexoParaPdf = computed<PdfAnexoTabla | null>(() => {
  if (payloadTecnico.value) {
    return {
      titulo: 'Anexo de Hallazgos de Infraestructura y Repuestos Requeridos',
      subtitulo: 'Generado automáticamente a partir de tickets En Espera y No Resuelto del corte',
      columnas: [
        'Folio',
        'Dependencia',
        'Diagnóstico / Repuesto o Causa Raíz',
        'Tiempo Detenido',
        'Estado',
        'Prioridad',
      ],
      filas: payloadTecnico.value.hallazgos_repuestos.map((h) => [
        h.folio,
        h.departamento_solicitante,
        h.causa_raiz || h.observacion || h.catalogo_incidencia,
        formatearMinutos(h.tiempo_pausa_minutos),
        h.estado,
        h.prioridad,
      ]),
    };
  }

  if (payloadGerente.value) {
    return {
      titulo: `Anexo Operativo: Comparativa de Especialistas (${payloadGerente.value.kpis.codigo_sub_gerencia})`,
      subtitulo: 'Balance de carga, apoyos y cumplimiento SLA individual',
      columnas: [
        'Especialista',
        'Asignados',
        'Res./Cerr.',
        'Activos',
        'En Espera',
        'Tiempo Efectivo',
        'SLA Resol.',
      ],
      filas: payloadGerente.value.comparativa_tecnicos.map((t) => [
        t.tecnico,
        `${t.asignados_principal}`,
        `${t.resueltos_cerrados}`,
        `${t.activos}`,
        `${t.en_espera}`,
        formatearMinutos(t.minutos_efectivos_totales),
        `${t.pct_sla_resolucion}%`,
      ]),
    };
  }

  if (payloadGlobal.value) {
    return {
      titulo: 'Anexo Territorial: Top Oficinas Postales Solicitantes',
      subtitulo: 'Sedes con mayor volumen de atención y nivel de cumplimiento SLA',
      columnas: ['Código', 'Oficina Postal', 'Tickets', 'Resueltos / Cerrados', 'SLA Resolución'],
      filas: payloadGlobal.value.top_oficinas_departamentos.top_oficinas.map((o) => [
        o.codigo_oficina,
        o.oficina,
        `${o.total}`,
        `${o.resueltos_cerrados}`,
        `${o.pct_sla_resolucion}%`,
      ]),
    };
  }

  return null;
});

const codigoDocumentoPdf = computed(() => {
  const rol = informe.value?.meta.vista ?? 'TI';
  return `DOC-DTIC-${rol}-${periodoSeleccionadoClave.value}`;
});

function abrirVistaPreviaPdf(): void {
  const capturas: PdfGraficoItem[] = [];

  const img1 = chart1Ref.value?.toPng() ?? '';
  if (img1) {
    capturas.push({
      titulo: titulosGraficos.value.g1Titulo,
      subtitulo: titulosGraficos.value.g1Sub,
      imgSrc: img1,
    });
  }

  const img2 = chart2Ref.value?.toPng() ?? '';
  if (img2) {
    capturas.push({
      titulo: titulosGraficos.value.g2Titulo,
      subtitulo: titulosGraficos.value.g2Sub,
      imgSrc: img2,
    });
  }

  if (payloadGlobal.value) {
    const img3 = chart3Ref.value?.toPng() ?? '';
    if (img3) {
      capturas.push({
        titulo: 'Top Unidades y Departamentos Solicitantes',
        subtitulo: 'Focalización de recursos para renovación tecnológica y energía',
        imgSrc: img3,
      });
    }
  }

  graficosCapturadosPdf.value = capturas;
  modalPdfAbierto.value = true;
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

// Franja superior unificada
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

// Hoja de Narrativa Ejecutiva (Modelo 3 adaptado a tema claro y oscuro)
.narrative-sheet {
  background: linear-gradient(
    180deg,
    var(--surface-card) 0%,
    color-mix(in srgb, var(--brand-primary) 5%, var(--surface-card)) 100%
  ) !important;
  border-color: var(--border-strong) !important;
  border-left: 5px solid var(--brand-primary) !important;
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

.docx-compare-btn {
  background: var(--surface-card);
  border-radius: var(--radius-sm);
}

.docx-diff-box {
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  font-size: 0.78rem;
  line-height: 1.5;

  &--before {
    background: var(--danger-soft);
    border-color: color-mix(in srgb, var(--danger) 30%, transparent);
  }

  &--after {
    background: var(--success-soft);
    border-color: color-mix(in srgb, var(--success) 30%, transparent);
  }

  &__title {
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;

    &--before {
      color: var(--danger);
    }

    &--after {
      color: var(--success);
    }
  }
}

.docx-diff-list {
  color: var(--text-secondary);

  code {
    background: var(--surface-card);
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 0.72rem;
  }
}

.section-kicker {
  display: block;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--brand-ink);

  &--warn {
    color: var(--danger);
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
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  line-height: 1.65;
}

.narrative-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  margin: 0 2px;
  border-radius: 6px;
  font-weight: 700;
  font-size: 0.82rem;

  &--teal {
    background: var(--brand-primary-soft);
    color: var(--brand-ink);
  }

  &--ok {
    background: var(--success-soft);
    color: var(--success);
  }

  &--warn {
    background: var(--warning-soft);
    color: var(--warning);
  }

  &--bad {
    background: var(--danger-soft);
    color: var(--danger);
  }
}

.informes-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 1199px) {
  .informes-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 599px) {
  .informes-kpi-grid {
    grid-template-columns: 1fr;
  }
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

// Auditoría Didáctica de Fórmula SLA (TECNICO)
.sla-audit-title {
  font-size: 0.96rem;
  font-weight: 700;
  margin: 0;
  color: var(--text-primary);
}

.sla-formula-pill {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 6px;
  background: var(--surface-subtle);
  border: 1px solid var(--border-subtle);
  color: var(--brand-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.76rem;
  font-weight: 600;
}

.sla-tab-pill {
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  padding: 4px 10px;
  font-size: 0.74rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color var(--transition-ui),
    opacity var(--transition-ui);

  &--ok {
    background: var(--success-soft);
    color: var(--success);
  }

  &--warn {
    background: var(--warning-soft);
    color: var(--warning);
  }

  &--bad {
    background: var(--danger-soft);
    color: var(--danger);
  }

  &--active {
    border-color: currentColor;
  }
}

.sla-bar-track {
  display: flex;
  width: 100%;
  height: 32px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: var(--surface-subtle);
}

.sla-bar-seg {
  border: none;
  padding: 0 10px;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: opacity var(--transition-ui);

  &--ok {
    background: #10b981;
    color: #ffffff;
  }

  &--warn {
    background: #fbbf24;
    color: #0f172a;
  }

  &--bad {
    background: #f43f5e;
    color: #ffffff;
  }

  &--dim {
    opacity: 0.84;

    &:hover {
      opacity: 1;
    }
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

// Medidores horizontales con línea negra de meta (Bullet Meter)
.bullet-meter {
  &__val {
    font-size: 0.82rem;

    &--ok {
      color: var(--success);
    }
    &--warn {
      color: var(--brand-ink);
    }
    &--bad {
      color: var(--danger);
    }
    &--info {
      color: var(--brand-ink);
    }
    &--neutral {
      color: var(--text-muted);
    }
  }

  &__track {
    position: relative;
    height: 10px;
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
      background: #10b981;
    }
    &--warn {
      background: #0f766e;
    }
    &--bad {
      background: #f43f5e;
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

.hbar-track {
  height: 8px;
  border-radius: var(--radius-pill);
  background: var(--surface-subtle);
  overflow: hidden;
}

.hbar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--brand-primary);

  &--ok {
    background: #10b981;
  }
  &--warn {
    background: #fbbf24;
  }
  &--bad {
    background: #f43f5e;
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
      background: #10b981;
    }
    &--warn {
      background: #fbbf24;
    }
    &--bad {
      background: #f43f5e;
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
}
</style>
