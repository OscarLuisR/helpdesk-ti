<template>
  <q-dialog
    :model-value="abierto"
    persistent
    :maximized="$q.screen.lt.sm"
    transition-show="slide-up"
    transition-hide="slide-down"
    @update:model-value="(val) => emit('update:abierto', val)"
  >
    <q-card flat bordered class="dialog-card" :class="{ 'no-border-radius full-height': $q.screen.lt.sm }">
      <q-card-section class="row items-center justify-between q-pb-sm dialog-header">
        <div>
          <div class="text-subtitle1 text-weight-bold text-ink">
            {{ departamentoEditar ? 'Editar Departamento' : 'Nuevo Departamento' }}
          </div>
          <div class="text-caption muted">
            {{ departamentoEditar ? 'Actualiza los datos del departamento.' : 'Registra un departamento corporativo o área de TI.' }}
          </div>
        </div>
        <q-btn flat round dense icon="close" color="grey-7" :disable="guardando" @click="emit('update:abierto', false)" />
      </q-card-section>

      <q-card-section class="q-pt-md">
        <q-banner v-if="error" dense rounded class="form-error q-mb-md" role="alert">
          <template #avatar><q-icon name="error_outline" color="negative" size="20px" /></template>
          {{ error }}
        </q-banner>

        <q-form ref="formRef" @submit.prevent="alGuardar">
          <div class="row q-col-gutter-md">
            <div class="col-12 col-md-4">
              <q-input
                v-model="codigo"
                label="Código"
                placeholder="Ej. TI-SOP"
                outlined
                dense
                maxlength="25"
                lazy-rules
                :rules="[
                  (v: string) => !!v?.trim() || 'Ingresa el código',
                  (v: string) => (v?.trim().length ?? 0) <= 25 || 'Máximo 25 caracteres',
                ]"
              />
            </div>
            <div class="col-12 col-md-8">
              <q-input
                v-model="nombre"
                label="Nombre del departamento"
                placeholder="Ej. Soporte Técnico"
                outlined
                dense
                maxlength="50"
                lazy-rules
                :rules="[
                  (v: string) => !!v?.trim() || 'Ingresa el nombre',
                  (v: string) => (v?.trim().length ?? 0) <= 50 || 'Máximo 50 caracteres',
                ]"
              />
            </div>

            <div class="col-12 col-md-6">
              <q-select
                v-model="idOficina"
                :options="opcionesOficinasFiltradas"
                option-value="id"
                :option-label="(o: Oficina) => `${o.codigo} — ${o.nombre}`"
                emit-value
                map-options
                use-input
                input-debounce="150"
                label="Oficina postal"
                placeholder="Buscar por código o nombre..."
                outlined
                dense
                options-dense
                lazy-rules
                :rules="[(v: number | null) => (typeof v === 'number' && v > 0) || 'Selecciona la oficina postal']"
                @filter="filtrarOficinas"
              >
                <template #no-option>
                  <q-item>
                    <q-item-section class="text-caption muted">
                      No se encontraron oficinas activas
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </div>

            <div class="col-12 col-md-6">
              <q-select
                v-model="idTipoDepartamento"
                :options="opcionesTiposDepartamento"
                option-value="id"
                option-label="nombre"
                emit-value
                map-options
                label="Tipo de departamento"
                outlined
                dense
                options-dense
                :disable="deshabilitarTipoDepartamento"
                :hint="hintTipoDepartamento"
                lazy-rules
                :rules="[(v: number | null) => (typeof v === 'number' && v > 0) || 'Selecciona el tipo de departamento']"
              />
            </div>

            <div v-if="tipoSeleccionado" class="col-12">
              <div class="tipo-ayuda-box">
                <div class="row items-center q-gutter-x-sm q-mb-xs">
                  <TipoDepartamentoBadge
                    :nombre="tipoSeleccionado.nombre"
                    :id-tipo="tipoSeleccionado.id"
                    compacto
                  />
                  <span class="text-caption muted">Alcance del tipo seleccionado</span>
                </div>
                <div class="text-caption tipo-ayuda-box__texto">
                  {{
                    tipoSeleccionado.descripcion ||
                    'Este tipo aún no tiene descripción registrada.'
                  }}
                </div>
              </div>
            </div>

            <div class="col-12 col-md-6">
              <q-input
                v-model="telefono"
                label="Teléfono"
                placeholder="0412-1234567"
                mask="####-#######"
                outlined
                dense
                lazy-rules
                :rules="[validarTelefono]"
              />
            </div>

            <div class="col-12 col-md-6">
              <q-input
                v-model="responsable"
                label="Responsable (Opcional)"
                placeholder="Ej. Patricia Vega"
                outlined
                dense
                maxlength="100"
              />
            </div>

            <div class="col-12">
              <q-input
                v-model="ubicacion"
                label="Ubicación física / Sede"
                placeholder="Ej. Edificio Principal - Piso 3"
                outlined
                dense
                maxlength="100"
                lazy-rules
                :rules="[
                  (v: string) => !!v?.trim() || 'Ingresa la ubicación',
                  (v: string) => (v?.trim().length ?? 0) <= 100 || 'Máximo 100 caracteres',
                ]"
              />
            </div>

            <div v-if="departamentoEditar" class="col-12">
              <div class="row items-center justify-between toggle-row q-px-md q-py-xs full-height">
                <div>
                  <div class="text-body2 text-weight-medium text-ink">Estado</div>
                  <div class="text-caption muted">{{ activoToggle ? 'Activo' : 'Inactivo' }}</div>
                </div>
                <q-toggle v-model="activoToggle" color="primary" />
              </div>
            </div>

            <div class="col-12 row justify-end q-gutter-x-sm q-pt-sm">
              <q-btn flat no-caps color="secondary" label="Cancelar" :disable="guardando" @click="emit('update:abierto', false)" />
              <q-btn type="submit" unelevated no-caps color="primary" :label="departamentoEditar ? 'Guardar cambios' : 'Crear departamento'" :loading="guardando" :disable="guardando">
                <template #loading><q-spinner-oval size="18px" class="q-mr-sm" /><span>Guardando...</span></template>
              </q-btn>
            </div>
          </div>
        </q-form>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useQuasar, type QForm } from 'quasar';
import TipoDepartamentoBadge from '@/components/common/TipoDepartamentoBadge.vue';
import {
  esOficinaCentral,
  esTipoAreaUsuariaNombre,
  type Department,
  type DepartmentFormPayload,
} from '@/stores/useDepartmentsStore';
import type { Oficina } from '@/stores/useOficinasStore';
import type { TipoDepartamentoItem } from '@/stores/useTipoDepartamentosStore';
import { ordenarPorTexto } from '@/utils/ordenarOpciones';

const PATRON_TELEFONO = /^\d{4}-\d{7}$/;

const $q = useQuasar();
const props = defineProps<{
  abierto: boolean;
  guardando: boolean;
  error: string | null;
  departamentoEditar: Department | null;
  tiposDepartamento: TipoDepartamentoItem[];
  oficinas: Oficina[];
  codigoOficinaPrincipal: string;
}>();

const emit = defineEmits<{
  'update:abierto': [valor: boolean];
  guardar: [payload: DepartmentFormPayload];
}>();

const codigo = ref('');
const nombre = ref('');
const responsable = ref('');
const telefono = ref('');
const ubicacion = ref('');
const idTipoDepartamento = ref<number | null>(null);
const idOficina = ref<number | null>(null);
const filtroOficinaTexto = ref('');
const formRef = ref<QForm | null>(null);
const activoToggle = ref(true);
const hidratandoFormulario = ref(false);

function normalizarTexto(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// 🛡️ [FASE 3 - UI COMBOS] Tipos de departamento ordenados alfabéticamente por nombre
const opcionesTiposDepartamento = computed<TipoDepartamentoItem[]>(() =>
  ordenarPorTexto(props.tiposDepartamento, (t) => t.nombre),
);

const tipoAreaUsuaria = computed<TipoDepartamentoItem | null>(
  () => props.tiposDepartamento.find((t) => esTipoAreaUsuariaNombre(t.nombre)) ?? null,
);

const oficinaSeleccionada = computed<Oficina | null>(() => {
  if (!idOficina.value) return null;
  return props.oficinas.find((o) => o.id === idOficina.value) ?? null;
});

const tipoBloqueadoPorOficina = computed<boolean>(() =>
  Boolean(
    oficinaSeleccionada.value &&
      props.codigoOficinaPrincipal &&
      !esOficinaCentral(oficinaSeleccionada.value, props.codigoOficinaPrincipal),
  ),
);

const deshabilitarTipoDepartamento = computed<boolean>(
  () => !idOficina.value || tipoBloqueadoPorOficina.value,
);

const hintTipoDepartamento = computed<string | undefined>(() => {
  if (!idOficina.value) {
    return 'Selecciona primero una oficina postal.';
  }
  if (tipoBloqueadoPorOficina.value) {
    const sufijo = props.codigoOficinaPrincipal ? ` (${props.codigoOficinaPrincipal})` : '';
    return `Las oficinas distintas a la Oficina Principal${sufijo} solo admiten Área Usuaria.`;
  }
  return undefined;
});

const opcionesOficinasBase = computed<Oficina[]>(() =>
  ordenarPorTexto(
    props.oficinas.filter((o) => o.is_activo || o.id === props.departamentoEditar?.id_oficina),
    (o) => o.nombre,
  ),
);

const opcionesOficinasFiltradas = computed<Oficina[]>(() => {
  const q = normalizarTexto(filtroOficinaTexto.value);
  if (!q) return opcionesOficinasBase.value;
  return opcionesOficinasBase.value.filter(
    (o) => normalizarTexto(o.codigo).includes(q) || normalizarTexto(o.nombre).includes(q),
  );
});

function filtrarOficinas(val: string, update: (fn: () => void) => void): void {
  update(() => {
    filtroOficinaTexto.value = val;
  });
}

const tipoSeleccionado = computed<TipoDepartamentoItem | null>(() => {
  if (!idTipoDepartamento.value) return null;
  return props.tiposDepartamento.find((t) => t.id === idTipoDepartamento.value) ?? null;
});

watch(idOficina, (nuevaId, anteriorId) => {
  if (hidratandoFormulario.value) return;

  if (!nuevaId) {
    idTipoDepartamento.value = null;
    return;
  }

  const oficina = props.oficinas.find((o) => o.id === nuevaId) ?? null;
  if (
    oficina &&
    props.codigoOficinaPrincipal &&
    !esOficinaCentral(oficina, props.codigoOficinaPrincipal)
  ) {
    idTipoDepartamento.value = tipoAreaUsuaria.value?.id ?? null;
    return;
  }

  // Si se cambia desde una oficina no central hacia la oficina principal en creación, habilita y exige selección explícita
  if (!props.departamentoEditar && anteriorId && anteriorId !== nuevaId) {
    const oficinaAnterior = props.oficinas.find((o) => o.id === anteriorId) ?? null;
    if (
      oficinaAnterior &&
      props.codigoOficinaPrincipal &&
      !esOficinaCentral(oficinaAnterior, props.codigoOficinaPrincipal)
    ) {
      idTipoDepartamento.value = null;
    }
  }
});

watch(
  () => props.abierto,
  (abierto) => {
    if (!abierto) return;
    hidratandoFormulario.value = true;
    if (props.departamentoEditar) {
      codigo.value = props.departamentoEditar.codigo;
      nombre.value = props.departamentoEditar.nombre;
      responsable.value = props.departamentoEditar.responsable ?? '';
      telefono.value = props.departamentoEditar.telefono;
      ubicacion.value = props.departamentoEditar.ubicacion ?? '';
      idOficina.value = props.departamentoEditar.id_oficina;
      const ofiActual = props.oficinas.find((o) => o.id === props.departamentoEditar?.id_oficina);
      idTipoDepartamento.value =
        ofiActual &&
        props.codigoOficinaPrincipal &&
        !esOficinaCentral(ofiActual, props.codigoOficinaPrincipal) &&
        tipoAreaUsuaria.value
          ? tipoAreaUsuaria.value.id
          : props.departamentoEditar.id_tipo_departamento;
      activoToggle.value = props.departamentoEditar.is_activo;
    } else {
      codigo.value = '';
      nombre.value = '';
      responsable.value = '';
      telefono.value = '';
      ubicacion.value = '';
      // 🛡️ Sin preselección al crear: obliga a elegir explícitamente oficina y tipo de departamento
      idTipoDepartamento.value = null;
      idOficina.value = null;
      activoToggle.value = true;
    }
    filtroOficinaTexto.value = '';
    void nextTick(() => {
      hidratandoFormulario.value = false;
      formRef.value?.resetValidation();
    });
  },
);

function limpiar(v: string): string {
  return v.replace(/[<>"'`\p{Cc}]/gu, '').trim();
}

function validarTelefono(v: string): true | string {
  const limpio = (v ?? '').trim();
  if (!limpio) return 'Teléfono requerido';
  if (!PATRON_TELEFONO.test(limpio)) {
    return 'Formato requerido: XXXX-XXXXXXX (ej. 0412-1234567)';
  }
  return true;
}

function alGuardar(): void {
  if (!idTipoDepartamento.value || !idOficina.value) return;

  const responsableLimpio = limpiar(responsable.value);
  const payload: DepartmentFormPayload = {
    codigo: limpiar(codigo.value).toUpperCase(),
    nombre: limpiar(nombre.value),
    responsable: responsableLimpio.length > 0 ? responsableLimpio : null,
    telefono: limpiar(telefono.value),
    ubicacion: limpiar(ubicacion.value),
    id_tipo_departamento: idTipoDepartamento.value,
    id_oficina: idOficina.value,
  };

  if (props.departamentoEditar) {
    payload.estado = activoToggle.value ? 'Activo' : 'Inactivo';
  }

  emit('guardar', payload);
}
</script>

<style scoped lang="scss">
.dialog-card {
  width: 100vw;
  max-width: 720px;
}

.tipo-ayuda-box {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  border: 1px solid var(--border-subtle);

  &__texto {
    color: var(--text-secondary);
    line-height: 1.45;
  }
}
</style>
