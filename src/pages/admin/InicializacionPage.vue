<!-- Vista exclusiva ADMINISTRADOR: Inicialización idempotente de catálogos base (Fase 2) -->
<template>
  <q-page class="q-pa-md q-pa-sm-lg admin-page">
    <!-- Encabezado -->
    <div class="row items-end justify-between q-col-gutter-sm q-mb-lg">
      <div class="col-12 col-sm">
        <span class="page-eyebrow">
          <q-icon name="storage" size="14px" />
          Administración · Base de Datos
        </span>
        <div class="row items-center q-gutter-sm">
          <h1 class="page-title">Inicialización de Catálogos Base</h1>
          <span v-if="estado" class="soft-badge" :class="claseBadgeGlobal">
            <span class="soft-badge__dot" />
            {{ textoBadgeGlobal }}
          </span>
          <span v-else-if="cargando" class="soft-badge soft-badge--neutral">
            <span class="soft-badge__dot" />
            Consultando estado...
          </span>
          <span v-else-if="errorCarga" class="soft-badge soft-badge--bad">
            <span class="soft-badge__dot" />
            Sin conexión
          </span>
        </div>
        <p class="page-subtitle">
          Monitoreo de registros mínimos en tablas maestras y ejecución controlada de la Fase 2.
        </p>
      </div>

      <div class="col-12 col-sm-auto">
        <q-btn
          outline
          unelevated
          no-caps
          dense
          color="secondary"
          icon="refresh"
          label="Actualizar"
          class="btn-toolbar"
          :class="{ 'full-width': $q.screen.xs }"
          :loading="cargando"
          :disable="ejecutando"
          @click="recargarEstado"
        />
      </div>
    </div>

    <!-- Error de red o servidor -->
    <q-banner v-if="errorCarga" dense rounded class="form-error q-mb-lg" role="alert">
      <template #avatar>
        <q-icon name="error_outline" color="negative" size="20px" />
      </template>
      <div class="row items-center justify-between q-col-gutter-sm">
        <div class="col-12 col-sm">
          <div class="text-weight-bold">No se pudo obtener el estado de inicialización</div>
          <div>{{ errorCarga }}</div>
        </div>
        <div class="col-12 col-sm-auto">
          <q-btn
            outline
            unelevated
            no-caps
            dense
            color="negative"
            icon="refresh"
            label="Reintentar"
            class="q-px-sm"
            :loading="cargando"
            :disable="ejecutando"
            @click="recargarEstado"
          />
        </div>
      </div>
    </q-banner>

    <!-- Estado de carga inicial (skeletons) -->
    <template v-if="cargando && !estado">
      <q-card flat bordered class="modern-card q-pa-md q-mb-lg">
        <div class="row items-center justify-between q-col-gutter-md">
          <div class="col-12 col-md-8">
            <q-skeleton type="text" width="38%" height="22px" class="q-mb-xs" />
            <q-skeleton type="text" width="88%" />
            <q-skeleton type="text" width="66%" />
          </div>
          <div class="col-12 col-md-auto">
            <q-skeleton type="QBtn" width="190px" height="36px" />
          </div>
        </div>
      </q-card>

      <div class="row q-col-gutter-md">
        <div
          v-for="item in DEFINICION_TABLAS"
          :key="item.clave"
          class="col-12 col-sm-6 col-md-4 col-lg-3"
        >
          <q-card flat bordered class="modern-card catalog-card q-pa-md full-height">
            <div class="row items-center justify-between q-mb-md">
              <q-skeleton type="rect" width="34px" height="34px" />
              <q-skeleton type="QChip" width="76px" height="22px" />
            </div>
            <q-skeleton type="text" width="70%" height="20px" class="q-mb-xs" />
            <q-skeleton type="text" width="52%" class="q-mb-md" />
            <q-skeleton type="text" width="44%" height="30px" class="q-mb-sm" />
            <q-skeleton type="rect" width="100%" height="6px" />
          </q-card>
        </div>
      </div>
    </template>

    <!-- Contenido principal -->
    <template v-else-if="estado">
      <!-- Banner de acción (Fase 2) -->
      <q-card flat bordered class="modern-card action-banner q-mb-lg">
        <div class="row items-center justify-between q-col-gutter-md q-pa-md">
          <div class="col-12 col-md">
            <div class="row items-start no-wrap q-gutter-x-md">
              <div
                class="banner-icon-box shrink-0"
                :class="estado.pendiente ? 'banner-icon-box--warn' : 'banner-icon-box--ok'"
              >
                <q-icon
                  :name="estado.pendiente ? 'pending_actions' : 'verified_user'"
                  size="22px"
                />
              </div>
              <div class="min-w-0">
                <div class="row items-center q-gutter-x-sm q-mb-xs">
                  <span class="text-subtitle2 text-weight-bold text-ink">
                    {{
                      estado.pendiente
                        ? 'Fase 2 pendiente: carga inicial de catálogos operativos'
                        : 'Fase 2 verificada: catálogos base inicializados'
                    }}
                  </span>
                </div>
                <p class="banner-description q-ma-none">
                  Ejecuta la carga idempotente de las 7 tablas base bajo bloqueo transaccional
                  <code class="inline-code">pg_advisory_lock</code>. Inserta únicamente registros
                  faltantes sin sobrescribir configuraciones personalizadas ni duplicar datos
                  existentes.
                </p>
                <div class="row items-center q-gutter-x-md q-gutter-y-xs q-mt-sm">
                  <span class="text-caption muted tabular-nums">
                    Tablas completas:
                    <strong class="text-ink">{{ resumenTablas.completas }} / {{ DEFINICION_TABLAS.length }}</strong>
                  </span>
                  <span class="text-caption muted tabular-nums">
                    Registros cargados:
                    <strong class="text-ink">{{ resumenTablas.totalActual.toLocaleString('es-VE') }}</strong>
                    de {{ resumenTablas.totalEsperado.toLocaleString('es-VE') }} mínimos
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div v-if="esAdmin" class="col-12 col-md-auto">
            <q-btn
              v-if="estado.pendiente"
              color="primary"
              unelevated
              no-caps
              dense
              icon="play_arrow"
              label="Ejecutar carga inicial"
              class="btn-accion-principal"
              :class="{ 'full-width': $q.screen.lt.md }"
              :loading="ejecutando"
              :disable="cargando || ejecutando"
              @click="solicitarConfirmacionEjecucion"
            />
            <q-btn
              v-else
              outline
              unelevated
              no-caps
              dense
              color="secondary"
              icon="sync"
              label="Verificar / Re-ejecutar carga"
              class="btn-accion-secundaria"
              :class="{ 'full-width': $q.screen.lt.md }"
              :loading="ejecutando"
              :disable="cargando || ejecutando"
              @click="solicitarConfirmacionEjecucion"
            />
          </div>
        </div>
      </q-card>

      <!-- Grid responsivo de 7 tarjetas -->
      <div class="row q-col-gutter-md">
        <div
          v-for="tarjeta in tarjetasTablas"
          :key="tarjeta.clave"
          class="col-12 col-sm-6 col-md-4 col-lg-3"
        >
          <q-card flat bordered class="modern-card catalog-card q-pa-md full-height column justify-between">
            <div>
              <div class="row items-center justify-between no-wrap q-gutter-x-sm q-mb-md">
                <div class="table-icon-box" :class="`table-icon-box--${tarjeta.estadoVisual}`">
                  <q-icon :name="tarjeta.icono" size="18px" />
                </div>
                <span class="soft-badge shrink-0" :class="tarjeta.claseBadge">
                  <span class="soft-badge__dot" />
                  {{ tarjeta.etiquetaEstado }}
                </span>
              </div>

              <div class="text-subtitle2 text-weight-bold text-ink card-table-title">
                {{ tarjeta.nombre }}
              </div>
              <div class="text-caption muted card-table-desc">
                {{ tarjeta.descripcion }}
              </div>
              <div class="q-mt-xs">
                <code class="table-key-tag">{{ tarjeta.clave }}</code>
              </div>
            </div>

            <div class="card-metrics q-pt-md q-mt-md">
              <div class="row items-baseline justify-between no-wrap q-gutter-x-sm q-mb-xs">
                <div class="row items-baseline q-gutter-x-xs min-w-0">
                  <span class="metric-value tabular-nums">
                    {{ tarjeta.actual.toLocaleString('es-VE') }}
                  </span>
                  <span class="text-caption muted tabular-nums">
                    / {{ tarjeta.esperado.toLocaleString('es-VE') }} mín.
                  </span>
                </div>
                <span class="text-caption text-weight-bold tabular-nums" :class="tarjeta.clasePorcentaje">
                  {{ tarjeta.porcentaje }}%
                </span>
              </div>

              <q-linear-progress
                rounded
                size="6px"
                :value="tarjeta.progreso"
                :color="tarjeta.colorProgreso"
                class="catalog-progress"
                :aria-label="`Progreso de ${tarjeta.nombre}: ${tarjeta.porcentaje}%`"
              />
            </div>
          </q-card>
        </div>
      </div>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import {
  ejecutarInicializacion,
  obtenerEstadoInicializacion,
  type ClaveTablaInicializacion,
  type EstadoInicializacion,
} from '@/services/inicializacion.service';
import { useAuthStore } from '@/stores/authStore';

interface DefinicionTabla {
  clave: ClaveTablaInicializacion;
  nombre: string;
  descripcion: string;
  icono: string;
}

type EstadoTarjetaVisual = 'completo' | 'base' | 'pendiente';

interface TarjetaTabla extends DefinicionTabla {
  actual: number;
  esperado: number;
  progreso: number;
  porcentaje: number;
  estadoVisual: EstadoTarjetaVisual;
  etiquetaEstado: string;
  claseBadge: string;
  colorProgreso: string;
  clasePorcentaje: string;
}

const DEFINICION_TABLAS: readonly DefinicionTabla[] = [
  {
    clave: 'roles',
    nombre: 'Roles',
    descripcion: 'Perfiles de acceso y autorización RBAC',
    icono: 'admin_panel_settings',
  },
  {
    clave: 'oficinas',
    nombre: 'Oficinas Postales',
    descripcion: 'Red nacional de sedes, COP y OPT',
    icono: 'local_post_office',
  },
  {
    clave: 'tipo_departamentos',
    nombre: 'Tipos de Departamento',
    descripcion: 'Clasificación estructural TI y usuaria',
    icono: 'account_tree',
  },
  {
    clave: 'departamentos',
    nombre: 'Departamentos',
    descripcion: 'Gerencia TI y sub-gerencias operativas',
    icono: 'apartment',
  },
  {
    clave: 'prioridades',
    nombre: 'Prioridades (SLA)',
    descripcion: 'Niveles de atención y tiempos meta',
    icono: 'timer',
  },
  {
    clave: 'catalogo_incidencias',
    nombre: 'Catálogo de Incidencias',
    descripcion: 'Tipificación operativa de casos TI',
    icono: 'category',
  },
  {
    clave: 'configuraciones_generales',
    nombre: 'Configuraciones Generales',
    descripcion: 'Parámetros globales y políticas',
    icono: 'tune',
  },
];

const $q = useQuasar();
const authStore = useAuthStore();

// Defensa en profundidad: ejecución exclusiva para ADMINISTRADOR
const esAdmin = computed(() => authStore.role === 'ADMINISTRADOR');

const estado = ref<EstadoInicializacion | null>(null);
const cargando = ref(false);
const ejecutando = ref(false);
const errorCarga = ref<string | null>(null);

const claseBadgeGlobal = computed(() =>
  estado.value?.pendiente ? 'soft-badge--warn' : 'soft-badge--ok',
);

const textoBadgeGlobal = computed(() =>
  estado.value?.pendiente ? 'Pendiente de carga' : 'Catálogos inicializados',
);

const tarjetasTablas = computed<TarjetaTabla[]>(() => {
  const actualEstado = estado.value;
  if (!actualEstado) return [];

  return DEFINICION_TABLAS.map((def): TarjetaTabla => {
    const actual = actualEstado.conteos[def.clave];
    const esperado = actualEstado.esperados[def.clave];
    const progreso = esperado > 0 ? Math.min(1, Math.max(0, actual / esperado)) : 1;
    const porcentaje = Math.round(progreso * 100);

    let estadoVisual: EstadoTarjetaVisual;
    let etiquetaEstado: string;
    let claseBadge: string;
    let colorProgreso: string;
    let clasePorcentaje: string;

    if (actual >= esperado) {
      estadoVisual = 'completo';
      etiquetaEstado = 'Completo';
      claseBadge = 'soft-badge--ok';
      colorProgreso = 'positive';
      clasePorcentaje = 'pct--ok';
    } else if (actual > 0) {
      estadoVisual = 'base';
      etiquetaEstado = 'Base';
      claseBadge = 'soft-badge--info';
      colorProgreso = 'info';
      clasePorcentaje = 'pct--info';
    } else {
      estadoVisual = 'pendiente';
      etiquetaEstado = 'Pendiente';
      claseBadge = 'soft-badge--warn';
      colorProgreso = 'warning';
      clasePorcentaje = 'pct--warn';
    }

    return {
      ...def,
      actual,
      esperado,
      progreso,
      porcentaje,
      estadoVisual,
      etiquetaEstado,
      claseBadge,
      colorProgreso,
      clasePorcentaje,
    };
  });
});

const resumenTablas = computed(() => {
  const lista = tarjetasTablas.value;
  return {
    completas: lista.filter((t) => t.estadoVisual === 'completo').length,
    totalActual: lista.reduce((acc, t) => acc + t.actual, 0),
    totalEsperado: lista.reduce((acc, t) => acc + t.esperado, 0),
  };
});

async function cargarEstado(notificarError = false): Promise<void> {
  if (cargando.value) return;
  cargando.value = true;
  errorCarga.value = null;

  try {
    estado.value = await obtenerEstadoInicializacion();
  } catch (err: unknown) {
    const mensaje =
      err instanceof Error ? err.message : 'No fue posible consultar el estado de inicialización.';
    errorCarga.value = mensaje;
    if (notificarError) {
      $q.notify({
        type: 'negative',
        position: 'top-right',
        message: mensaje,
      });
    }
  } finally {
    cargando.value = false;
  }
}

function recargarEstado(): void {
  void cargarEstado(true);
}

function solicitarConfirmacionEjecucion(): void {
  if (ejecutando.value || cargando.value || !esAdmin.value || !estado.value) return;

  const esPendiente = estado.value.pendiente;
  $q.dialog({
    title: esPendiente
      ? 'Confirmar carga inicial de catálogos'
      : 'Confirmar verificación de catálogos',
    message: esPendiente
      ? 'Se ejecutará la inicialización idempotente de los catálogos base (Fase 2) bajo bloqueo pg_advisory_lock. Esta operación insertará los registros faltantes sin sobrescribir configuraciones ni duplicar datos existentes. ¿Deseas continuar?'
      : 'Todos los catálogos ya cumplen el mínimo esperado. Re-ejecutar la Fase 2 verificará de forma idempotente (bajo pg_advisory_lock) si existe algún registro faltante sin modificar configuraciones vigentes. ¿Deseas continuar?',
    persistent: true,
    class: 'modern-card',
    cancel: {
      label: 'Cancelar',
      flat: true,
      noCaps: true,
      dense: true,
      color: 'secondary',
    },
    ok: {
      label: esPendiente ? 'Ejecutar carga inicial' : 'Verificar / Re-ejecutar',
      color: 'primary',
      unelevated: true,
      noCaps: true,
      dense: true,
    },
  }).onOk(() => {
    void procesarEjecucionInicializacion();
  });
}

async function procesarEjecucionInicializacion(): Promise<void> {
  if (ejecutando.value || !esAdmin.value) return;
  ejecutando.value = true;
  errorCarga.value = null;

  try {
    const resultado = await ejecutarInicializacion();
    estado.value = resultado.estado;

    $q.notify({
      type: 'positive',
      position: 'top-right',
      message: resultado.mensaje,
    });

    // Refresca los contadores desde el endpoint de estado al finalizar
    await cargarEstado(false);
  } catch (err: unknown) {
    const mensaje =
      err instanceof Error
        ? err.message
        : 'No fue posible ejecutar la carga inicial de catálogos.';
    $q.notify({
      type: 'negative',
      position: 'top-right',
      message: mensaje,
    });
  } finally {
    ejecutando.value = false;
  }
}

onMounted(() => {
  void cargarEstado(false);
});
</script>

<style scoped lang="scss">
.admin-page {
  max-width: 1400px;
  margin: 0 auto;
}

.btn-toolbar {
  padding: 6px 14px;
}

.btn-accion-principal,
.btn-accion-secundaria {
  padding: 8px 16px;
}

.shrink-0 {
  flex-shrink: 0;
}

.min-w-0 {
  min-width: 0;
}

.action-banner {
  border-color: var(--border-subtle);
}

.banner-icon-box {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  border: 1px solid var(--border-subtle);

  &--ok {
    background: var(--success-soft);
    color: var(--success);
  }

  &--warn {
    background: var(--warning-soft);
    color: var(--warning);
  }
}

.banner-description {
  font-size: 0.84rem;
  line-height: 1.5;
  color: var(--text-muted);
}

.inline-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.78rem;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--surface-subtle);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
}

.catalog-card {
  transition: border-color var(--transition-ui);

  &:hover {
    border-color: var(--border-strong);
  }
}

.table-icon-box {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  border: 1px solid var(--border-subtle);

  &--completo {
    background: var(--success-soft);
    color: var(--success);
  }

  &--base {
    background: var(--info-soft);
    color: var(--info);
  }

  &--pendiente {
    background: var(--warning-soft);
    color: var(--warning);
  }
}

.card-table-title {
  line-height: 1.3;
}

.card-table-desc {
  line-height: 1.4;
  margin-top: 2px;
}

.table-key-tag {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.7rem;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--surface-subtle);
  color: var(--text-muted);
}

.card-metrics {
  border-top: 1px solid var(--border-subtle);
}

.metric-value {
  font-size: 1.55rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.1;
  color: var(--text-primary);
}

.pct--ok {
  color: var(--success);
}

.pct--info {
  color: var(--info);
}

.pct--warn {
  color: var(--warning);
}

.catalog-progress {
  :deep(.q-linear-progress__track) {
    background: var(--surface-subtle);
    opacity: 1;
  }
}
</style>
