<!-- 🛡️ [FASE 2.3 / 3.3 - TICKETS] Modal de detalle, transiciones RBAC, transferencia de área, pausas tipificadas y bitácora -->
<template>
  <q-dialog
    :model-value="modelValue"
    persistent
    @update:model-value="(val) => emit('update:modelValue', val)"
  >
    <q-card class="detalle-dialog-card">
      <q-card-section class="row items-center justify-between dialog-header q-pa-md">
        <div class="row items-center q-gutter-sm min-w-0 col">
          <span class="text-subtitle1 text-weight-bold text-dark">
            {{ ticketActual?.folio ?? 'Detalle de Ticket' }}
          </span>
          <PrioridadBadge v-if="ticketActual" :prioridad="ticketActual.prioridad" />
          <span v-if="ticketActual" class="chip" :class="ESTADO_CLASS[ticketActual.estado]">
            <span class="chip__dot" />
            {{ ticketActual.estado }}
          </span>
          <span
            v-if="ticketActual?.tipo_cierre"
            class="chip"
            :class="ticketActual.tipo_cierre === 'Administrativo' ? 'warn' : 'ok'"
          >
            Cierre {{ ticketActual.tipo_cierre }}
          </span>
        </div>
        <q-btn flat round dense icon="close" color="grey-7" @click="cerrarDialogo" />
      </q-card-section>

      <!-- 🛡️ [FASE 2.4 - TICKETS] Pestañas de Resumen/Acciones, Comentarios, Adjuntos y Bitácora -->
      <q-tabs
        v-if="ticketActual"
        v-model="tabActiva"
        dense
        align="left"
        active-color="primary"
        indicator-color="primary"
        class="tabs-barra q-px-md"
        no-caps
        mobile-arrows
      >
        <q-tab name="resumen" icon="info" label="Resumen y Acciones" />
        <q-tab name="comentarios" icon="chat" label="Comentarios" />
        <q-tab name="adjuntos" icon="attach_file" label="Adjuntos" />
        <q-tab name="bitacora" icon="history" label="Bitácora" />
      </q-tabs>

      <q-card-section v-if="ticketActual" class="q-pa-md scroll detalle-body">
        <q-tab-panels v-model="tabActiva" animated>
          <q-tab-panel name="resumen" class="q-pa-none">
            <!-- Aviso sobrio cuando el técnico autenticado participa como Apoyo -->
            <q-banner
              v-if="esTecnicoApoyo"
              dense
              rounded
              class="banner-suplencia-ok text-caption q-pa-sm q-mb-md"
            >
              <template #avatar>
                <q-icon name="groups" color="primary" size="20px" />
              </template>
              <span>
                <strong>Participando como Técnico de Apoyo:</strong> Puedes consultar el ticket,
                escribir comentarios y subir adjuntos{{
                  apoyoPropioActivo ? '' : ' (participación finalizada: solo consulta)'
                }}. Los cambios de estado y la resolución corresponden exclusivamente al Técnico
                Principal (<strong>{{ ticketActual.tecnico ?? 'Sin asignar' }}</strong
                >).
              </span>
            </q-banner>

            <!-- Ficha resumen -->
            <div class="row q-col-gutter-md q-mb-md">
              <div class="col-12 col-sm-6">
                <div class="info-box q-pa-sm">
                  <div class="text-caption muted text-uppercase text-weight-medium">
                    Solicitante
                  </div>
                  <div class="text-weight-bold text-dark q-mt-xs">
                    {{ ticketActual.solicitante }}
                  </div>
                  <div class="text-caption muted">
                    {{ ticketActual.departamento_solicitante
                    }}{{
                      ticketActual.oficina_solicitante
                        ? ` (${ticketActual.oficina_solicitante})`
                        : ''
                    }}
                    ·
                    {{ ticketActual.solicitante_telefono }}
                  </div>
                </div>
              </div>

              <div class="col-12 col-sm-6">
                <div class="info-box q-pa-sm">
                  <div class="text-caption muted text-uppercase text-weight-medium">
                    Área TI y SLA
                  </div>
                  <div class="text-weight-bold text-dark q-mt-xs">
                    {{ ticketActual.departamento }} ({{ ticketActual.codigo_departamento }})
                  </div>
                  <div class="text-caption muted">
                    Asignación máx: {{ ticketActual.tiempo_max_asignacion_minutos }} min · Meta
                    resolución: {{ ticketActual.tiempo_meta_resolucion_horas }} h
                  </div>
                </div>
              </div>

              <div class="col-12 col-sm-6">
                <div class="info-box q-pa-sm">
                  <div class="row items-center justify-between no-wrap q-gutter-x-xs">
                    <div class="text-caption muted text-uppercase text-weight-medium">
                      Incidencia del Catálogo
                    </div>
                    <q-btn
                      v-if="puedeReclasificarAlcance"
                      flat
                      dense
                      no-caps
                      size="sm"
                      color="secondary"
                      icon="tune"
                      label="Ajustar alcance"
                      @click="abrirPanelAlcance"
                    />
                  </div>
                  <div class="text-weight-medium text-dark q-mt-xs">
                    {{ ticketActual.catalogo_incidencia }}
                  </div>
                  <div v-if="ticketActual.tuvo_cambio_alcance" class="text-caption muted q-mt-xs">
                    Alcance reclasificado (detalle en Bitácora)
                  </div>
                </div>
              </div>

              <div class="col-12 col-sm-6">
                <div class="info-box q-pa-sm">
                  <div class="row items-center justify-between no-wrap q-gutter-x-xs">
                    <div class="text-caption muted text-uppercase text-weight-medium">
                      Técnico Principal
                    </div>
                    <span v-if="esTecnicoApoyo" class="chip info chip-mini">Tu rol: Apoyo</span>
                  </div>
                  <div class="text-weight-medium text-dark q-mt-xs">
                    {{ ticketActual.tecnico ?? 'Sin asignar' }}
                  </div>
                  <div class="text-caption muted">
                    Creado por: {{ ticketActual.usuario_creador }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Panel colapsable: Cambio de Alcance en Sitio (solo Gerente / Mesa / Admin) -->
            <div
              v-if="mostrarPanelAlcance && puedeReclasificarAlcance"
              class="acciones-panel q-pa-md q-mb-md"
            >
              <div class="row items-center justify-between q-mb-sm">
                <span class="text-caption text-weight-bold text-uppercase text-primary">
                  Ajustar Alcance / Categoría (Misma Sub-Gerencia TI)
                </span>
                <q-btn
                  flat
                  dense
                  no-caps
                  size="sm"
                  color="grey-7"
                  label="Cancelar"
                  @click="cerrarPanelAlcance"
                />
              </div>

              <div v-if="errorAlcance" class="form-error q-pa-sm rounded-borders q-mb-sm">
                {{ errorAlcance }}
              </div>

              <div class="row q-col-gutter-sm q-mb-sm">
                <div class="col-12 col-sm-8">
                  <q-select
                    v-model="formAlcance.id_catalogo_nuevo"
                    :options="opcionesCatalogoMismaArea"
                    option-value="id"
                    :option-label="(c) => `${c.nombre} (${c.prioridad})`"
                    emit-value
                    map-options
                    outlined
                    dense
                    label="Nueva categoría del catálogo *"
                    :loading="cargandoCatalogo"
                    hint="Solo categorías activas de la misma sub-gerencia TI"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model.number="formAlcance.cantidad_equipos_afectados"
                    type="number"
                    min="1"
                    max="10000"
                    outlined
                    dense
                    label="Equipos afectados (opcional)"
                  />
                </div>
              </div>

              <q-input
                v-model="formAlcance.motivo"
                outlined
                dense
                type="textarea"
                rows="2"
                maxlength="500"
                label="Motivo / justificación obligatoria * (mín. 10 caracteres)"
                class="q-mb-sm"
              />

              <div class="row items-center justify-between q-gutter-xs">
                <span class="text-caption muted">
                  Recalcula prioridad y meta de resolución; conserva evaluación de asignación
                  original.
                </span>
                <q-btn
                  unelevated
                  no-caps
                  dense
                  color="primary"
                  label="Confirmar reclasificación"
                  :loading="ticketStore.guardando"
                  @click="ejecutarCambioAlcance"
                />
              </div>
            </div>

            <!-- Bloque sobrio de Técnicos de Apoyo (visible solo cuando hay Principal asignado o historial) -->
            <div
              v-if="ticketActual.id_tecnico !== null || apoyos.length > 0"
              class="info-box q-pa-sm q-mb-md"
            >
              <div class="row items-center justify-between q-gutter-x-sm q-mb-xs">
                <div class="row items-center q-gutter-x-xs">
                  <span class="text-caption muted text-uppercase text-weight-medium">
                    Técnicos de Apoyo
                  </span>
                  <q-spinner v-if="cargandoApoyos" color="primary" size="14px" />
                </div>
                <q-btn
                  v-if="puedeAgregarApoyo"
                  outline
                  dense
                  no-caps
                  size="sm"
                  color="secondary"
                  icon="group_add"
                  :label="mostrarFormApoyo ? 'Ocultar' : 'Sumar apoyo'"
                  @click="toggleFormApoyo"
                />
              </div>

              <div v-if="errorApoyo" class="form-error q-pa-sm rounded-borders q-mb-xs">
                {{ errorApoyo }}
              </div>

              <!-- Formulario inline para sumar apoyo -->
              <div
                v-if="mostrarFormApoyo && puedeAgregarApoyo"
                class="apoyo-form-box q-pa-sm q-mb-sm"
              >
                <div class="row q-col-gutter-sm q-mb-sm">
                  <div class="col-12 col-sm-6">
                    <q-select
                      v-model="formApoyo.id_tecnico"
                      :options="opcionesTecnicosApoyo"
                      option-value="id"
                      option-label="nombre_completo"
                      emit-value
                      map-options
                      outlined
                      dense
                      label="Técnico de la misma sub-gerencia *"
                      :loading="cargandoTecnicos"
                    />
                  </div>
                  <div class="col-12 col-sm-6">
                    <q-input
                      v-model="formApoyo.nota"
                      outlined
                      dense
                      maxlength="300"
                      label="Nota opcional para bitácora"
                    />
                  </div>
                </div>
                <div class="row justify-end q-gutter-xs">
                  <q-btn
                    flat
                    dense
                    no-caps
                    color="grey-7"
                    label="Cancelar"
                    @click="mostrarFormApoyo = false"
                  />
                  <q-btn
                    unelevated
                    dense
                    no-caps
                    color="primary"
                    label="Incorporar apoyo"
                    :loading="ticketStore.guardando"
                    @click="ejecutarAgregarApoyo"
                  />
                </div>
              </div>

              <div v-if="!cargandoApoyos && apoyos.length === 0" class="text-caption muted">
                Sin técnicos de apoyo registrados en este ticket.
              </div>

              <div v-else class="q-gutter-y-xs">
                <div
                  v-for="apoyo in apoyos"
                  :key="apoyo.id"
                  class="apoyo-row q-pa-xs row items-center justify-between q-gutter-xs"
                  :class="{ 'apoyo-row--fin': !apoyo.activo }"
                >
                  <div>
                    <div class="row items-center q-gutter-xs">
                      <span class="text-body2 text-weight-medium text-dark">{{
                        apoyo.tecnico
                      }}</span>
                      <span
                        class="chip chip-mini"
                        :class="apoyo.activo ? 'estado-asignado' : 'estado-cerrado'"
                      >
                        {{ apoyo.activo ? 'Activo' : 'Finalizado' }}
                      </span>
                    </div>
                    <div class="text-caption muted tabular-nums">
                      Inicio: {{ formatearFecha(apoyo.fecha_inicio_apoyo) }}
                      <template v-if="apoyo.fecha_fin_apoyo">
                        · Fin: {{ formatearFecha(apoyo.fecha_fin_apoyo) }}
                      </template>
                      · Efectivo: {{ formatearMinutosNetos(apoyo.minutos_efectivos) }}
                      <template v-if="apoyo.minutos_pausa > 0">
                        ({{ formatearMinutosNetos(apoyo.minutos_pausa) }} pausa desc.)
                      </template>
                    </div>
                  </div>
                  <div v-if="apoyo.activo && puedeFinalizarApoyo">
                    <q-btn
                      outline
                      dense
                      no-caps
                      size="sm"
                      color="negative"
                      label="Finalizar apoyo"
                      :loading="finalizandoApoyoId === apoyo.id_tecnico"
                      @click="ejecutarFinalizarApoyo(apoyo)"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div class="info-box q-pa-sm q-mb-md">
              <div class="text-caption muted text-uppercase text-weight-medium q-mb-xs">
                Descripción de la Incidencia
              </div>
              <div class="text-body2 text-dark whitespace-preline">
                {{ ticketActual.descripcion_incidencia }}
              </div>
            </div>

            <div
              v-if="ticketActual.solucion_aplicada || ticketActual.causa_raiz"
              class="info-box q-pa-sm q-mb-md"
            >
              <div class="text-caption muted text-uppercase text-weight-medium q-mb-xs">
                Diagnóstico y Solución Técnica
              </div>
              <div v-if="ticketActual.causa_raiz" class="text-body2 text-dark q-mb-xs">
                <strong>Causa raíz:</strong> {{ ticketActual.causa_raiz }}
              </div>
              <div v-if="ticketActual.solucion_aplicada" class="text-body2 text-dark">
                <strong>Solución aplicada:</strong> {{ ticketActual.solucion_aplicada }}
              </div>
            </div>

            <!-- Panel de acciones según rol y estado -->
            <div v-if="tieneAccionesDisponibles" class="acciones-panel q-pa-md q-mb-md">
              <div class="text-caption text-weight-bold text-uppercase text-primary q-mb-sm">
                Acciones del Ciclo de Vida
              </div>

              <div v-if="errorAccion" class="form-error q-pa-sm rounded-borders q-mb-sm">
                {{ errorAccion }}
              </div>

              <!-- Selección de acción cuando hay múltiples -->
              <div class="row q-gutter-sm q-mb-sm">
                <q-btn
                  v-if="puedeAsignar"
                  :outline="accionActiva !== 'Asignado'"
                  :unelevated="accionActiva === 'Asignado'"
                  color="primary"
                  no-caps
                  dense
                  icon="person_add"
                  :label="ticketActual.id_tecnico ? 'Reasignar Técnico' : 'Asignar Técnico'"
                  @click="seleccionarAccion('Asignado')"
                />
                <q-btn
                  v-if="puedeTransferir"
                  :outline="accionActiva !== 'TRANSFERIR'"
                  :unelevated="accionActiva === 'TRANSFERIR'"
                  color="secondary"
                  no-caps
                  dense
                  icon="swap_horiz"
                  label="Transferir de Área TI"
                  @click="seleccionarAccion('TRANSFERIR')"
                />
                <q-btn
                  v-if="puedeIniciar"
                  :unelevated="accionActiva === 'En Progreso'"
                  :outline="accionActiva !== 'En Progreso'"
                  color="primary"
                  no-caps
                  dense
                  icon="play_arrow"
                  :label="
                    ticketActual.estado === 'En Espera' ? 'Reanudar Atención' : 'Iniciar Atención'
                  "
                  @click="seleccionarAccion('En Progreso')"
                />
                <q-btn
                  v-if="puedePausar"
                  :unelevated="accionActiva === 'En Espera'"
                  :outline="accionActiva !== 'En Espera'"
                  color="warning"
                  no-caps
                  dense
                  icon="pause"
                  label="Pausar (En Espera)"
                  @click="seleccionarAccion('En Espera')"
                />
                <q-btn
                  v-if="puedeResolver"
                  :unelevated="accionActiva === 'Resuelto - Por Verificar'"
                  :outline="accionActiva !== 'Resuelto - Por Verificar'"
                  color="positive"
                  no-caps
                  dense
                  icon="check_circle"
                  :label="esTicketMesaTecnica ? 'Resolver en Nivel 1' : 'Marcar Resuelto'"
                  @click="seleccionarAccion('Resuelto - Por Verificar')"
                />
                <q-btn
                  v-if="puedeCerrar"
                  :unelevated="accionActiva === 'Cerrado'"
                  :outline="accionActiva !== 'Cerrado'"
                  color="positive"
                  no-caps
                  dense
                  icon="verified"
                  label="Verificar y Cerrar"
                  @click="seleccionarAccion('Cerrado')"
                />
                <q-btn
                  v-if="puedeReabrir"
                  :unelevated="accionActiva === 'Reabierto'"
                  :outline="accionActiva !== 'Reabierto'"
                  color="negative"
                  no-caps
                  dense
                  icon="replay"
                  label="Reabrir Ticket"
                  @click="seleccionarAccion('Reabierto')"
                />
                <q-btn
                  v-if="puedeCerrarNoResuelto"
                  :unelevated="accionActiva === 'No Resuelto'"
                  :outline="accionActiva !== 'No Resuelto'"
                  color="warning"
                  no-caps
                  dense
                  icon="highlight_off"
                  label="Cerrar como No Resuelto"
                  @click="seleccionarAccion('No Resuelto')"
                />
                <q-btn
                  v-if="puedeCancelar"
                  :unelevated="accionActiva === 'Cancelado'"
                  :outline="accionActiva !== 'Cancelado'"
                  color="negative"
                  no-caps
                  dense
                  icon="cancel"
                  label="Cancelar Ticket"
                  @click="seleccionarAccion('Cancelado')"
                />
              </div>

              <!-- Formulario dinámico según la acción seleccionada -->
              <div v-if="accionActiva" class="q-mt-sm q-gutter-y-sm">
                <!-- 🛡️ [FASE 3.3 - TICKETS] Aviso y candado visual de Asignación en Suplencia para MESA_TECNICA -->
                <q-banner
                  v-if="accionActiva === 'Asignado' && esAsignacionSuplenciaMesa"
                  dense
                  rounded
                  class="text-caption q-pa-sm"
                  :class="slaAsignacionVencido ? 'banner-suplencia-ok' : 'banner-suplencia-warn'"
                >
                  <template #avatar>
                    <q-icon
                      :name="slaAsignacionVencido ? 'gpp_good' : 'warning_amber'"
                      :color="slaAsignacionVencido ? 'primary' : 'warning'"
                      size="20px"
                    />
                  </template>
                  <span v-if="slaAsignacionVencido">
                    <strong>Asignación en Suplencia (SLA vencido):</strong> Este ticket superó la
                    meta de {{ ticketActual.tiempo_max_asignacion_minutos }} min. La intervención de
                    Mesa Técnica quedará registrada en bitácora.
                  </span>
                  <span v-else>
                    <strong>Suplencia anticipada:</strong> El SLA de asignación aún está vigente
                    (meta: {{ ticketActual.tiempo_max_asignacion_minutos }} min). Para asignar por
                    ausencia del Gerente de Área, debes indicar el motivo obligatorio en el
                    comentario.
                  </span>
                </q-banner>

                <q-select
                  v-if="accionActiva === 'Asignado'"
                  v-model="form.id_tecnico"
                  :options="opcionesTecnicos"
                  option-value="id"
                  option-label="nombre_completo"
                  emit-value
                  map-options
                  outlined
                  dense
                  :label="
                    esTicketMesaTecnica ? 'Responsable de Mesa Técnica *' : 'Técnico especialista *'
                  "
                  :loading="cargandoTecnicos"
                  :hint="
                    opcionesTecnicos.length
                      ? esTicketMesaTecnica
                        ? 'Personal activo de Mesa Técnica (TI-MT)'
                        : 'Solo técnicos activos del área responsable'
                      : esTicketMesaTecnica
                        ? 'No hay operadores activos en Mesa Técnica'
                        : 'No hay técnicos activos en esta área'
                  "
                />

                <!-- 🛡️ [FASE 3.3 - TICKETS] Selector de Sub-Gerencia TI destino para Transferencia -->
                <q-select
                  v-if="accionActiva === 'TRANSFERIR'"
                  v-model="form.id_departamento_nuevo"
                  :options="opcionesAreasTiDestino"
                  option-value="id"
                  :option-label="(d) => `${d.nombre} (${d.codigo})`"
                  emit-value
                  map-options
                  outlined
                  dense
                  label="Sub-Gerencia TI destino *"
                  :loading="departmentsStore.cargando"
                  hint="El ticket pasará a estado Abierto y sin técnico en la bandeja del área destino"
                />

                <!-- 🛡️ [FASE 3.3 - TICKETS] Selector tipificado obligatorio de pausa -->
                <q-select
                  v-if="accionActiva === 'En Espera'"
                  v-model="form.motivo_pausa"
                  :options="opcionesMotivosPausa"
                  outlined
                  dense
                  label="Motivo tipificado de pausa *"
                  hint="Selecciona la causa externa que detiene el reloj SLA; agrega detalle opcional abajo"
                />

                <template v-if="accionActiva === 'Resuelto - Por Verificar'">
                  <q-input
                    v-model="form.causa_raiz"
                    outlined
                    dense
                    type="textarea"
                    rows="2"
                    maxlength="2000"
                    label="Causa raíz *"
                    placeholder="Ej. Servicio detenido, conector RJ-45 dañado o permiso faltante en sistema"
                  />
                  <q-input
                    v-model="form.solucion_aplicada"
                    outlined
                    dense
                    type="textarea"
                    rows="3"
                    maxlength="2000"
                    label="Solución aplicada *"
                    placeholder="Describe los pasos técnicos ejecutados para resolver la incidencia"
                  />
                  <q-checkbox
                    v-if="esTicketMesaTecnica && esOperadorN1"
                    v-model="form.cerrar_inmediato"
                    dense
                    color="positive"
                    label="Usuario confirmó conformidad en llamada (cerrar ticket inmediatamente)"
                  />
                </template>

                <q-input
                  v-if="accionActiva === 'No Resuelto'"
                  v-model="form.causa_raiz"
                  outlined
                  dense
                  type="textarea"
                  rows="2"
                  maxlength="2000"
                  label="Causa raíz / Dictamen técnico *"
                  placeholder="Ej. Equipo irreparable, sin repuesto o rechazado por política"
                />

                <!-- 🛡️ [FASE 3.3 - TICKETS] Tipo de Cierre: Confirmado vs Administrativo -->
                <template v-if="accionActiva === 'Cerrado' && ticketActual.estado !== 'Abierto'">
                  <q-option-group
                    v-model="form.tipo_cierre"
                    inline
                    dense
                    color="primary"
                    :options="[
                      { label: 'Confirmado con usuario', value: 'Confirmado' },
                      {
                        label: 'Cierre administrativo (usuario ilocalizable)',
                        value: 'Administrativo',
                      },
                    ]"
                  />
                  <q-checkbox
                    v-if="form.tipo_cierre === 'Confirmado'"
                    v-model="form.conformidad_usuario"
                    dense
                    color="primary"
                    label="El usuario solicitante confirma conformidad con la solución"
                  />
                  <div v-else class="text-caption text-warning">
                    El cierre administrativo fija conformidad en <strong>No</strong> y exige
                    documentar los intentos de contacto en el comentario.
                  </div>
                </template>

                <q-input
                  v-model="form.comentario"
                  outlined
                  dense
                  type="textarea"
                  rows="2"
                  maxlength="1000"
                  :label="etiquetaComentarioAccion"
                />

                <div class="row justify-end q-gutter-sm q-mt-xs">
                  <q-btn
                    flat
                    no-caps
                    color="grey-7"
                    label="Cancelar"
                    @click="accionActiva = null"
                  />
                  <q-btn
                    unelevated
                    no-caps
                    :color="colorBotonConfirmar"
                    :loading="ticketStore.guardando"
                    :label="etiquetaBotonConfirmar"
                    @click="ejecutarAccion"
                  />
                </div>
              </div>
            </div>

            <!-- Bitácora cronológica -->
          </q-tab-panel>

          <q-tab-panel name="comentarios" class="q-pa-none">
            <TicketComentariosAdjuntos
              :ticket-id="ticketActual.id"
              :ticket-estado="ticketActual.estado"
              seccion="comentarios"
            />
          </q-tab-panel>

          <q-tab-panel name="adjuntos" class="q-pa-none">
            <TicketComentariosAdjuntos
              :ticket-id="ticketActual.id"
              :ticket-estado="ticketActual.estado"
              seccion="adjuntos"
            />
          </q-tab-panel>

          <q-tab-panel name="bitacora" class="q-pa-none">
            <div>
              <div class="row items-center justify-between q-mb-sm">
                <span class="text-caption text-weight-bold text-uppercase muted">
                  Bitácora de Auditoría
                </span>
                <q-spinner v-if="cargandoBitacora" color="primary" size="18px" />
              </div>

              <div v-if="!cargandoBitacora && !bitacora.length" class="text-caption muted">
                Sin movimientos registrados en bitácora.
              </div>

              <q-timeline v-else color="primary" layout="dense" class="q-my-none">
                <q-timeline-entry
                  v-for="item in bitacora"
                  :key="item.id"
                  :subtitle="formatearFecha(item.fecha_registro)"
                >
                  <template #title>
                    <div class="row items-center q-gutter-xs">
                      <span class="text-weight-bold text-dark">{{ item.usuario_accion }}</span>
                      <span class="text-caption muted">({{ item.rol_accion }})</span>
                    </div>
                  </template>
                  <div class="row items-center q-gutter-xs text-caption text-dark">
                    <template v-if="item.tipo_evento === 'APOYO_AGREGADO'">
                      <span class="chip info">
                        <q-icon name="group_add" size="13px" />
                        Apoyo incorporado
                      </span>
                    </template>
                    <template v-else-if="item.tipo_evento === 'APOYO_FINALIZADO'">
                      <span class="chip">
                        <q-icon name="person_remove" size="13px" />
                        Apoyo finalizado
                      </span>
                    </template>
                    <template v-else-if="item.tipo_evento === 'CAMBIO_ALCANCE'">
                      <span class="chip warn">
                        <q-icon name="tune" size="13px" />
                        Cambio de alcance
                      </span>
                      <span
                        v-if="item.prioridad_anterior && item.prioridad_nuevo"
                        class="chip info"
                      >
                        {{ item.prioridad_anterior }} → {{ item.prioridad_nuevo }}
                      </span>
                      <span v-if="item.cantidad_equipos_afectados" class="chip">
                        Equipos: {{ item.cantidad_equipos_afectados }}
                      </span>
                    </template>
                    <template v-else>
                      <span v-if="item.estado_anterior" class="muted"
                        >{{ item.estado_anterior }} →
                      </span>
                      <span class="chip" :class="ESTADO_CLASS[item.estado_nuevo]">
                        <span class="chip__dot" />
                        {{ item.estado_nuevo }}
                      </span>
                    </template>
                    <span
                      v-if="item.departamento_anterior && item.departamento_nuevo"
                      class="chip info"
                    >
                      <q-icon name="swap_horiz" size="13px" />
                      {{ item.departamento_anterior }} → {{ item.departamento_nuevo }}
                    </span>
                    <span v-if="item.es_suplencia" class="chip warn"> Suplencia Mesa Técnica </span>
                    <span
                      v-if="item.tipo_cierre"
                      class="chip"
                      :class="item.tipo_cierre === 'Administrativo' ? 'warn' : 'ok'"
                    >
                      Cierre {{ item.tipo_cierre }}
                    </span>
                  </div>
                  <div v-if="item.motivo_pausa" class="text-caption text-warning q-mt-xs">
                    <strong>Motivo de pausa:</strong> {{ item.motivo_pausa }}
                  </div>
                  <div v-if="item.comentario" class="text-caption muted q-mt-xs whitespace-preline">
                    {{ item.comentario }}
                  </div>
                </q-timeline-entry>
              </q-timeline>
            </div>
          </q-tab-panel>
        </q-tab-panels>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import PrioridadBadge from '@/components/common/PrioridadBadge.vue';
import TicketComentariosAdjuntos from '@/components/tickets/TicketComentariosAdjuntos.vue';
import { ESTADO_CLASS } from '@/composables/useTickets';
import {
  MOTIVOS_PAUSA,
  type EstadoTicket,
  type MotivoPausa,
  type PatchTicketEstadoPayload,
  type TecnicoDisponible,
  type Ticket,
  type TicketApoyoDetalle,
  type TicketBitacoraItem,
  type TipoCierre,
} from '@/models/types';
import { useAuthStore } from '@/stores/authStore';
import { useCatalogStore } from '@/stores/useCatalogStore';
import { useDepartmentsStore } from '@/stores/useDepartmentsStore';
import { formatearFechaHora } from '@/utils/formatFecha';
import { ordenarPorTexto } from '@/utils/ordenarOpciones';
import { useTicketStore } from '@/stores/ticketStore';

// 🛡️ [FASE 3 - UI COMBOS] Motivos tipificados de pausa ordenados A-Z por descripción
const opcionesMotivosPausa = ordenarPorTexto(MOTIVOS_PAUSA, (motivo) => motivo);

type AccionDetalle = EstadoTicket | 'TRANSFERIR';

const ESTADOS_TERMINALES_DETALLE: readonly EstadoTicket[] = ['Cerrado', 'No Resuelto', 'Cancelado'];

function normalizarTexto(valor: string | null | undefined): string {
  return (valor ?? '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const props = defineProps<{
  modelValue: boolean;
  ticket: Ticket | null;
  tabInicial?: 'resumen' | 'comentarios' | 'adjuntos' | 'bitacora';
}>();

const emit = defineEmits<{
  'update:modelValue': [val: boolean];
  actualizado: [];
}>();

const $q = useQuasar();
const authStore = useAuthStore();
const catalogStore = useCatalogStore();
const departmentsStore = useDepartmentsStore();
const ticketStore = useTicketStore();

const ticketActual = computed<Ticket | null>(() => {
  if (!props.ticket) return null;
  return ticketStore.tickets.find((t) => t.id === props.ticket?.id) ?? props.ticket;
});

const bitacora = ref<TicketBitacoraItem[]>([]);
const cargandoBitacora = ref(false);
const apoyos = ref<TicketApoyoDetalle[]>([]);
const cargandoApoyos = ref(false);
const mostrarFormApoyo = ref(false);
const errorApoyo = ref<string | null>(null);
const finalizandoApoyoId = ref<number | null>(null);
const formApoyo = reactive<{ id_tecnico: number | null; nota: string }>({
  id_tecnico: null,
  nota: '',
});

const mostrarPanelAlcance = ref(false);
const cargandoCatalogo = ref(false);
const errorAlcance = ref<string | null>(null);
const formAlcance = reactive<{
  id_catalogo_nuevo: number | null;
  cantidad_equipos_afectados: number | null;
  motivo: string;
}>({
  id_catalogo_nuevo: null,
  cantidad_equipos_afectados: null,
  motivo: '',
});

const opcionesTecnicos = ref<TecnicoDisponible[]>([]);
const cargandoTecnicos = ref(false);
const accionActiva = ref<AccionDetalle | null>(null);
const errorAccion = ref<string | null>(null);
const tabActiva = ref<'resumen' | 'comentarios' | 'adjuntos' | 'bitacora'>('resumen');

const form = reactive<{
  id_tecnico: number | null;
  id_departamento_nuevo: number | null;
  motivo_pausa: MotivoPausa | null;
  causa_raiz: string;
  solucion_aplicada: string;
  comentario: string;
  conformidad_usuario: boolean;
  tipo_cierre: TipoCierre;
  cerrar_inmediato: boolean;
}>({
  id_tecnico: null,
  id_departamento_nuevo: null,
  motivo_pausa: null,
  causa_raiz: '',
  solucion_aplicada: '',
  comentario: '',
  conformidad_usuario: true,
  tipo_cierre: 'Confirmado',
  cerrar_inmediato: false,
});

const rol = computed(() => authStore.role);
const idUsuario = computed(() => Number(authStore.usuario?.id ?? 0));

const esTicketMesaTecnica = computed(
  () => props.ticket?.codigo_departamento?.trim().toUpperCase() === 'TI-MT',
);

const esOperadorN1 = computed(() => rol.value === 'MESA_TECNICA' || rol.value === 'ADMINISTRADOR');

const esTecnicoAsignado = computed(
  () =>
    ticketActual.value !== null &&
    Number(ticketActual.value.id_tecnico) === idUsuario.value &&
    (rol.value === 'TECNICO' || (esOperadorN1.value && esTicketMesaTecnica.value)),
);

const esTecnicoApoyo = computed(
  () =>
    ticketActual.value !== null &&
    rol.value === 'TECNICO' &&
    Number(ticketActual.value.id_tecnico) !== idUsuario.value &&
    apoyos.value.some((a) => Number(a.id_tecnico) === idUsuario.value),
);

const apoyoPropioActivo = computed(() =>
  apoyos.value.some((a) => Number(a.id_tecnico) === idUsuario.value && a.activo),
);

const esGerenteDeEstaArea = computed(() => {
  if (rol.value !== 'GERENTE_AREA' || !ticketActual.value) return false;
  const dptoUsuario = authStore.usuario?.id_departamento;
  return dptoUsuario === undefined || dptoUsuario === ticketActual.value.id_departamento;
});

const puedeAgregarApoyo = computed(() => {
  if (!ticketActual.value || !ticketActual.value.id_tecnico) return false;
  if (!['Asignado', 'En Progreso', 'En Espera'].includes(ticketActual.value.estado)) return false;
  return rol.value === 'ADMINISTRADOR' || rol.value === 'MESA_TECNICA' || esGerenteDeEstaArea.value;
});

// Opción B: Técnico Principal + Gerente de Área / Mesa Técnica / Admin
const puedeFinalizarApoyo = computed(() => {
  if (!ticketActual.value) return false;
  return (
    esTecnicoAsignado.value ||
    rol.value === 'ADMINISTRADOR' ||
    rol.value === 'MESA_TECNICA' ||
    esGerenteDeEstaArea.value
  );
});

// Cambio de Alcance en Sitio: nunca TECNICO ni DIRECTOR
const puedeReclasificarAlcance = computed(() => {
  if (!ticketActual.value) return false;
  if (
    !['Abierto', 'Asignado', 'En Progreso', 'En Espera', 'Reabierto'].includes(
      ticketActual.value.estado,
    )
  ) {
    return false;
  }
  return rol.value === 'ADMINISTRADOR' || rol.value === 'MESA_TECNICA' || esGerenteDeEstaArea.value;
});

const opcionesTecnicosApoyo = computed(() => {
  if (!ticketActual.value) return [];
  const activosIds = new Set(apoyos.value.filter((a) => a.activo).map((a) => Number(a.id_tecnico)));
  return opcionesTecnicos.value.filter(
    (t) => Number(t.id) !== Number(ticketActual.value?.id_tecnico) && !activosIds.has(Number(t.id)),
  );
});

const opcionesCatalogoMismaArea = computed(() => {
  if (!ticketActual.value) return [];
  return ordenarPorTexto(
    catalogStore.serviciosActivos.filter(
      (c) =>
        Number(c.id_departamento) === Number(ticketActual.value?.id_departamento) &&
        Number(c.id) !== Number(ticketActual.value?.id_catalogo),
    ),
    (c) => c.nombre,
  );
});

// 🛡️ [FASE 3.3 - TICKETS] Evaluación de asignación en suplencia por Mesa Técnica
const esAsignacionSuplenciaMesa = computed(
  () => rol.value === 'MESA_TECNICA' && props.ticket !== null && !esTicketMesaTecnica.value,
);

const slaAsignacionVencido = computed(() => {
  if (!props.ticket || !props.ticket.activa_suplencia) return false;
  const creacionMs = new Date(props.ticket.fecha_creacion).getTime();
  if (!Number.isFinite(creacionMs)) return false;
  const minutos = Math.floor((Date.now() - creacionMs) / 60000);
  return minutos >= Number(props.ticket.tiempo_max_asignacion_minutos);
});

// 🛡️ [FASE 3 - UI COMBOS] Áreas TI destino ordenadas A-Z por su descripción mostrada
const opcionesAreasTiDestino = computed(() => {
  if (!props.ticket) return [];
  return ordenarPorTexto(
    departmentsStore.departments.filter(
      (d) =>
        d.is_activo &&
        normalizarTexto(d.tipo_departamento) === 'SUB-GERENCIA TI' &&
        d.id !== props.ticket?.id_departamento,
    ),
    (d) => `${d.nombre} (${d.codigo})`,
  );
});

const puedeAsignar = computed(() => {
  if (!props.ticket || esTicketMesaTecnica.value) return false;
  const estadosAsignables: readonly EstadoTicket[] = [
    'Abierto',
    'Asignado',
    'En Espera',
    'Reabierto',
  ];
  if (!estadosAsignables.includes(props.ticket.estado)) return false;

  if (rol.value === 'ADMINISTRADOR' || rol.value === 'MESA_TECNICA') return true;
  if (rol.value === 'GERENTE_AREA') {
    const dptoUsuario = authStore.usuario?.id_departamento;
    return dptoUsuario === undefined || dptoUsuario === props.ticket.id_departamento;
  }
  return false;
});

const puedeTransferir = computed(() => {
  if (!props.ticket) return false;
  if (ESTADOS_TERMINALES_DETALLE.includes(props.ticket.estado)) return false;
  if (rol.value === 'ADMINISTRADOR' || rol.value === 'MESA_TECNICA') return true;
  if (rol.value === 'GERENTE_AREA') {
    const dptoUsuario = authStore.usuario?.id_departamento;
    return dptoUsuario === undefined || dptoUsuario === props.ticket.id_departamento;
  }
  return esTecnicoAsignado.value;
});

const puedeIniciar = computed(() => {
  if (!props.ticket) return false;
  if (esTicketMesaTecnica.value && esOperadorN1.value) {
    return props.ticket.estado === 'En Espera';
  }
  if (!esTecnicoAsignado.value) return false;
  return ['Asignado', 'En Espera', 'Reabierto'].includes(props.ticket.estado);
});

const puedePausar = computed(() => {
  if (!props.ticket) return false;
  if (esTicketMesaTecnica.value && esOperadorN1.value) {
    return ['Abierto', 'En Progreso', 'Reabierto'].includes(props.ticket.estado);
  }
  return props.ticket.estado === 'En Progreso' && esTecnicoAsignado.value;
});

const puedeResolver = computed(() => {
  if (!props.ticket) return false;
  if (esTicketMesaTecnica.value && esOperadorN1.value) {
    return ['Abierto', 'En Espera', 'En Progreso', 'Reabierto'].includes(props.ticket.estado);
  }
  return props.ticket.estado === 'En Progreso' && esTecnicoAsignado.value;
});

const puedeCerrar = computed(
  () => props.ticket?.estado === 'Resuelto - Por Verificar' && rol.value === 'MESA_TECNICA',
);

const puedeReabrir = computed(
  () =>
    (props.ticket?.estado === 'Resuelto - Por Verificar' || props.ticket?.estado === 'Cerrado') &&
    (rol.value === 'MESA_TECNICA' || rol.value === 'ADMINISTRADOR'),
);

const puedeCancelar = computed(() => {
  if (!props.ticket) return false;
  if (!['Abierto', 'Asignado'].includes(props.ticket.estado)) return false;
  return rol.value === 'MESA_TECNICA' || rol.value === 'ADMINISTRADOR';
});

const puedeCerrarNoResuelto = computed(() => {
  if (!props.ticket) return false;
  if (!['En Progreso', 'En Espera'].includes(props.ticket.estado)) return false;
  if (esTecnicoAsignado.value || rol.value === 'MESA_TECNICA' || rol.value === 'ADMINISTRADOR') {
    return true;
  }
  if (rol.value === 'GERENTE_AREA') {
    const dptoUsuario = authStore.usuario?.id_departamento;
    return dptoUsuario === undefined || dptoUsuario === props.ticket.id_departamento;
  }
  return false;
});

const tieneAccionesDisponibles = computed(
  () =>
    puedeAsignar.value ||
    puedeTransferir.value ||
    puedeIniciar.value ||
    puedePausar.value ||
    puedeResolver.value ||
    puedeCerrar.value ||
    puedeReabrir.value ||
    puedeCancelar.value ||
    puedeCerrarNoResuelto.value,
);

const etiquetaComentarioAccion = computed(() => {
  if (accionActiva.value === 'TRANSFERIR') {
    return 'Justificación técnica de la transferencia * (mín. 10 caracteres)';
  }
  if (
    accionActiva.value === 'Asignado' &&
    esAsignacionSuplenciaMesa.value &&
    !slaAsignacionVencido.value
  ) {
    return 'Motivo de suplencia por ausencia del Gerente de Área *';
  }
  if (accionActiva.value === 'En Espera') {
    return 'Detalle adicional de la pausa (opcional)';
  }
  if (
    accionActiva.value === 'Cerrado' &&
    props.ticket?.estado !== 'Abierto' &&
    form.tipo_cierre === 'Administrativo'
  ) {
    return 'Registro de intentos de contacto al usuario (obligatorio) *';
  }
  if (accionActiva.value === 'Reabierto') return 'Motivo de reapertura *';
  if (accionActiva.value === 'Cancelado') return 'Motivo de cancelación *';
  if (accionActiva.value === 'No Resuelto') return 'Observación para bitácora y solicitante *';
  return 'Comentario para bitácora (opcional)';
});

const colorBotonConfirmar = computed(() => {
  if (accionActiva.value === 'Cancelado') return 'negative';
  if (accionActiva.value === 'No Resuelto') return 'warning';
  if (accionActiva.value === 'TRANSFERIR') return 'secondary';
  if (accionActiva.value === 'Cerrado') return 'positive';
  return 'primary';
});

const etiquetaBotonConfirmar = computed(() => {
  if (accionActiva.value === 'TRANSFERIR') return 'Confirmar transferencia';
  if (accionActiva.value === 'Cancelado') return 'Confirmar cancelación';
  if (accionActiva.value === 'No Resuelto') return 'Confirmar cierre sin solución';
  if (accionActiva.value === 'Cerrado' && form.tipo_cierre === 'Administrativo') {
    return 'Confirmar Cierre Administrativo';
  }
  if (
    accionActiva.value === 'Resuelto - Por Verificar' &&
    esTicketMesaTecnica.value &&
    esOperadorN1.value &&
    form.cerrar_inmediato
  ) {
    return 'Resolver y Cerrar';
  }
  return 'Confirmar transición';
});

function resetearFormulario(): void {
  tabActiva.value = props.tabInicial ?? 'resumen';
  accionActiva.value = null;
  errorAccion.value = null;
  mostrarFormApoyo.value = false;
  errorApoyo.value = null;
  formApoyo.id_tecnico = null;
  formApoyo.nota = '';
  mostrarPanelAlcance.value = false;
  errorAlcance.value = null;
  formAlcance.id_catalogo_nuevo = null;
  formAlcance.cantidad_equipos_afectados = null;
  formAlcance.motivo = '';
  form.id_tecnico = null;
  form.id_departamento_nuevo = null;
  form.motivo_pausa = null;
  form.causa_raiz = '';
  form.solucion_aplicada = '';
  form.comentario = '';
  form.conformidad_usuario = true;
  form.tipo_cierre = 'Confirmado';
  form.cerrar_inmediato = false;
}

async function cargarDatosDetalle(): Promise<void> {
  if (!props.ticket || !props.modelValue) return;
  resetearFormulario();

  cargandoBitacora.value = true;
  cargandoApoyos.value = true;
  try {
    const [resBitacora, resApoyos] = await Promise.all([
      ticketStore.cargarBitacora(props.ticket.id),
      ticketStore.cargarApoyosTicket(props.ticket.id),
    ]);
    bitacora.value = resBitacora;
    apoyos.value = resApoyos;
  } catch (err: unknown) {
    bitacora.value = [];
    apoyos.value = [];
    errorAccion.value =
      err instanceof Error ? err.message : 'No fue posible cargar el detalle del ticket.';
  } finally {
    cargandoBitacora.value = false;
    cargandoApoyos.value = false;
  }
}

async function recargarBitacoraYApoyos(): Promise<void> {
  if (!props.ticket) return;
  const [resBitacora, resApoyos] = await Promise.all([
    ticketStore.cargarBitacora(props.ticket.id),
    ticketStore.cargarApoyosTicket(props.ticket.id),
  ]);
  bitacora.value = resBitacora;
  apoyos.value = resApoyos;
}

async function toggleFormApoyo(): Promise<void> {
  mostrarFormApoyo.value = !mostrarFormApoyo.value;
  errorApoyo.value = null;
  if (mostrarFormApoyo.value && ticketActual.value) {
    cargandoTecnicos.value = true;
    try {
      const lista = await ticketStore.cargarTecnicosDisponibles(ticketActual.value.id_departamento);
      opcionesTecnicos.value = ordenarPorTexto(lista, (t) => t.nombre_completo);
    } catch (err: unknown) {
      errorApoyo.value =
        err instanceof Error ? err.message : 'No se pudieron cargar los técnicos del área.';
    } finally {
      cargandoTecnicos.value = false;
    }
  }
}

async function ejecutarAgregarApoyo(): Promise<void> {
  if (!ticketActual.value) return;
  errorApoyo.value = null;
  if (!formApoyo.id_tecnico) {
    errorApoyo.value = 'Debes seleccionar un técnico de la misma sub-gerencia.';
    return;
  }
  try {
    const res = await ticketStore.agregarApoyoTicket(
      ticketActual.value.id,
      {
        id_tecnico: formApoyo.id_tecnico,
        ...(formApoyo.nota.trim() ? { nota: formApoyo.nota.trim() } : {}),
      },
      { omitirRecarga: true },
    );
    formApoyo.id_tecnico = null;
    formApoyo.nota = '';
    mostrarFormApoyo.value = false;
    await recargarBitacoraYApoyos();
    emit('actualizado');
    $q.notify({
      type: 'positive',
      message: `${res.tecnico} incorporado como Apoyo en ${res.folio}.`,
      position: 'top-right',
    });
  } catch (err: unknown) {
    errorApoyo.value =
      err instanceof Error ? err.message : 'No fue posible incorporar el técnico de apoyo.';
  }
}

async function ejecutarFinalizarApoyo(apoyo: TicketApoyoDetalle): Promise<void> {
  if (!ticketActual.value) return;
  errorApoyo.value = null;
  finalizandoApoyoId.value = apoyo.id_tecnico;
  try {
    await ticketStore.finalizarApoyoTicket(
      ticketActual.value.id,
      apoyo.id_tecnico,
      {},
      { omitirRecarga: true },
    );
    await recargarBitacoraYApoyos();
    emit('actualizado');
    $q.notify({
      type: 'positive',
      message: `Participación de apoyo de ${apoyo.tecnico} finalizada.`,
      position: 'top-right',
    });
  } catch (err: unknown) {
    errorApoyo.value =
      err instanceof Error ? err.message : 'No fue posible finalizar la participación de apoyo.';
  } finally {
    finalizandoApoyoId.value = null;
  }
}

async function abrirPanelAlcance(): Promise<void> {
  mostrarPanelAlcance.value = !mostrarPanelAlcance.value;
  errorAlcance.value = null;
  if (mostrarPanelAlcance.value && catalogStore.services.length === 0) {
    cargandoCatalogo.value = true;
    try {
      await catalogStore.cargarCatalogo();
    } catch (err: unknown) {
      errorAlcance.value =
        err instanceof Error ? err.message : 'No se pudo cargar el catálogo de incidencias.';
    } finally {
      cargandoCatalogo.value = false;
    }
  }
}

function cerrarPanelAlcance(): void {
  mostrarPanelAlcance.value = false;
  errorAlcance.value = null;
}

async function ejecutarCambioAlcance(): Promise<void> {
  if (!ticketActual.value) return;
  errorAlcance.value = null;
  if (!formAlcance.id_catalogo_nuevo) {
    errorAlcance.value = 'Debes seleccionar la nueva categoría del catálogo.';
    return;
  }
  if (formAlcance.motivo.trim().length < 10) {
    errorAlcance.value = 'Debes indicar un motivo de al menos 10 caracteres.';
    return;
  }
  try {
    const res = await ticketStore.reclasificarAlcanceTicket(
      ticketActual.value.id,
      {
        id_catalogo_nuevo: formAlcance.id_catalogo_nuevo,
        motivo: formAlcance.motivo.trim(),
        ...(formAlcance.cantidad_equipos_afectados
          ? { cantidad_equipos_afectados: Number(formAlcance.cantidad_equipos_afectados) }
          : {}),
      },
      { omitirRecarga: true },
    );
    mostrarPanelAlcance.value = false;
    formAlcance.id_catalogo_nuevo = null;
    formAlcance.cantidad_equipos_afectados = null;
    formAlcance.motivo = '';
    await recargarBitacoraYApoyos();
    emit('actualizado');
    $q.notify({
      type: 'positive',
      message: `Alcance reclasificado a "${res.catalogo_nuevo}" (${res.prioridad_nuevo}).`,
      position: 'top-right',
    });
  } catch (err: unknown) {
    errorAlcance.value =
      err instanceof Error ? err.message : 'No fue posible reclasificar el alcance del ticket.';
  }
}

function formatearMinutosNetos(min: number): string {
  const total = Math.max(0, Math.round(Number(min ?? 0)));
  if (total < 60) return `${total}m`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

watch(
  () => [props.modelValue, props.ticket?.id] as const,
  ([abierto]) => {
    if (abierto) {
      void cargarDatosDetalle();
    }
  },
);

async function seleccionarAccion(accion: AccionDetalle): Promise<void> {
  accionActiva.value = accion;
  errorAccion.value = null;

  if (accion === 'Asignado' && props.ticket) {
    cargandoTecnicos.value = true;
    try {
      const listaTecnicos = await ticketStore.cargarTecnicosDisponibles(
        props.ticket.id_departamento,
      );
      opcionesTecnicos.value = ordenarPorTexto(listaTecnicos, (t) => t.nombre_completo);
    } catch (err: unknown) {
      errorAccion.value =
        err instanceof Error ? err.message : 'No se pudieron cargar los técnicos.';
    } finally {
      cargandoTecnicos.value = false;
    }
  } else if (accion === 'TRANSFERIR' && departmentsStore.departments.length === 0) {
    try {
      await departmentsStore.cargarDepartamentos();
    } catch (err: unknown) {
      errorAccion.value =
        err instanceof Error ? err.message : 'No se pudieron cargar las áreas TI destino.';
    }
  }
}

async function ejecutarAccion(): Promise<void> {
  if (!props.ticket || !accionActiva.value) return;
  errorAccion.value = null;

  // 🛡️ [FASE 3.3 - TICKETS] Flujo dedicado para Transferencia de Área TI
  if (accionActiva.value === 'TRANSFERIR') {
    if (!form.id_departamento_nuevo) {
      errorAccion.value = 'Debes seleccionar la Sub-Gerencia TI destino.';
      return;
    }
    if (form.comentario.trim().length < 10) {
      errorAccion.value =
        'Debes indicar una justificación técnica de al menos 10 caracteres para transferir el ticket.';
      return;
    }
    try {
      const res = await ticketStore.transferirTicket(
        props.ticket.id,
        {
          id_departamento_nuevo: form.id_departamento_nuevo,
          comentario: form.comentario.trim(),
        },
        { omitirRecarga: true },
      );
      $q.notify({
        type: 'positive',
        message: `Ticket ${res.folio} transferido de ${res.departamento_anterior} a ${res.departamento_nuevo}.`,
        position: 'top-right',
      });
      emit('actualizado');
      emit('update:modelValue', false);
    } catch (err: unknown) {
      errorAccion.value =
        err instanceof Error ? err.message : 'No fue posible transferir el ticket.';
    }
    return;
  }

  const payload: PatchTicketEstadoPayload = {
    estado_nuevo: accionActiva.value,
  };

  if (accionActiva.value === 'Asignado') {
    if (!form.id_tecnico) {
      errorAccion.value = 'Debes seleccionar un técnico especialista.';
      return;
    }
    if (esAsignacionSuplenciaMesa.value && !slaAsignacionVencido.value && !form.comentario.trim()) {
      errorAccion.value =
        'El SLA aún está vigente; indica en el comentario el motivo de suplencia por ausencia del Gerente de Área.';
      return;
    }
    payload.id_tecnico = form.id_tecnico;
  }

  if (accionActiva.value === 'En Espera') {
    if (!form.motivo_pausa) {
      errorAccion.value = 'Debes seleccionar el motivo tipificado de la pausa.';
      return;
    }
    payload.motivo_pausa = form.motivo_pausa;
  }

  if (accionActiva.value === 'Resuelto - Por Verificar') {
    if (!form.causa_raiz.trim()) {
      errorAccion.value = 'Debes documentar la causa raíz para alimentar la Base de Soluciones.';
      return;
    }
    if (!form.solucion_aplicada.trim()) {
      errorAccion.value = 'Debes documentar la solución aplicada.';
      return;
    }
    payload.causa_raiz = form.causa_raiz.trim();
    payload.solucion_aplicada = form.solucion_aplicada.trim();

    // 🛡️ [NIVEL 1 UNIFICADO] Si el usuario confirmó conformidad en llamada, cerramos en 1 sola transacción atómica
    if (esTicketMesaTecnica.value && esOperadorN1.value && form.cerrar_inmediato) {
      payload.estado_nuevo = 'Cerrado';
      payload.tipo_cierre = 'Confirmado';
      payload.conformidad_usuario = true;
    }
  }

  if (accionActiva.value === 'Cerrado') {
    payload.tipo_cierre = form.tipo_cierre;
    if (form.tipo_cierre === 'Administrativo') {
      if (!form.comentario.trim()) {
        errorAccion.value =
          'Debes documentar en el comentario los intentos de contacto para el Cierre Administrativo.';
        return;
      }
      payload.conformidad_usuario = false;
    } else {
      payload.conformidad_usuario = form.conformidad_usuario;
    }
  }

  if (accionActiva.value === 'Reabierto' && !form.comentario.trim()) {
    errorAccion.value = 'Debes indicar el motivo de reapertura.';
    return;
  }

  if (accionActiva.value === 'Cancelado' && !form.comentario.trim()) {
    errorAccion.value = 'Debes indicar el motivo de cancelación.';
    return;
  }

  if (accionActiva.value === 'No Resuelto') {
    if (!form.causa_raiz.trim()) {
      errorAccion.value = 'Debes indicar la causa raíz o dictamen técnico.';
      return;
    }
    if (!form.comentario.trim()) {
      errorAccion.value = 'Debes indicar la observación para bitácora y solicitante.';
      return;
    }
    payload.causa_raiz = form.causa_raiz.trim();
  }

  if (form.comentario.trim()) {
    payload.comentario = form.comentario.trim();
  }

  try {
    const res = await ticketStore.cambiarEstadoTicket(props.ticket.id, payload, {
      omitirRecarga: true,
    });

    const fueCierreDirectoN1 =
      accionActiva.value === 'Resuelto - Por Verificar' &&
      esTicketMesaTecnica.value &&
      esOperadorN1.value &&
      form.cerrar_inmediato;

    $q.notify({
      type: 'positive',
      message: fueCierreDirectoN1
        ? `Ticket ${res.folio} resuelto y cerrado en Nivel 1 con conformidad del usuario.`
        : `Ticket ${res.folio} actualizado a "${res.estado_nuevo}".`,
      position: 'top-right',
    });
    emit('actualizado');
    emit('update:modelValue', false);
  } catch (err: unknown) {
    errorAccion.value =
      err instanceof Error ? err.message : 'No fue posible actualizar el estado del ticket.';
  }
}

function cerrarDialogo(): void {
  emit('update:modelValue', false);
}

function formatearFecha(fecha: string): string {
  return formatearFechaHora(fecha);
}
</script>

<style scoped lang="scss">
.detalle-dialog-card {
  width: 100%;
  max-width: 780px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--surface-card);
  color: var(--text-primary);
  box-shadow: 0 22px 52px rgba(10, 13, 12, 0.22) !important;
  overflow: hidden;
}

.tabs-barra {
  background: var(--surface-card);
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-subtle);

  :deep(.q-tab) {
    color: var(--text-muted);
    transition: color var(--transition-ui);

    &:hover {
      color: var(--text-primary);
    }
  }

  :deep(.q-tab--active) {
    color: var(--brand-ink);
  }
}

.detalle-body {
  overflow-y: auto;

  :deep(.q-tab-panels),
  :deep(.q-tab-panel) {
    background: transparent;
    color: var(--text-primary);
  }
}

.info-box {
  background: var(--surface-bg);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
}

.acciones-panel {
  background: var(--brand-primary-soft);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
}

.banner-suplencia-ok {
  background: var(--info-soft);
  border: 1px solid var(--border-strong);
  color: var(--text-primary);
}

.banner-suplencia-warn {
  background: var(--warning-soft);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
}

.whitespace-preline {
  white-space: pre-line;
}

.chip-mini {
  padding: 1px 7px;
  font-size: 0.68rem;
}

.apoyo-form-box {
  background: var(--surface-card);
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-sm);
}

.apoyo-row {
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);

  &--fin {
    opacity: 0.72;
  }
}

.min-w-0 {
  min-width: 0;
}
</style>
