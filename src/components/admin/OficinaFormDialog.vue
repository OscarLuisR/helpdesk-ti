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
            {{ oficinaEditar ? 'Editar Oficina Postal' : 'Nueva Oficina Postal' }}
          </div>
          <div class="text-caption muted">
            {{
              esEdicionOficinaPrincipal
                ? 'Solo puedes actualizar el nombre de la oficina principal (su código y estado son inmutables).'
                : oficinaEditar
                  ? 'Actualiza el código, nombre o estado de la oficina postal.'
                  : 'Registra una nueva sede, centro postal u oficina postal telegráfica.'
            }}
          </div>
        </div>
        <q-btn
          flat
          round
          dense
          icon="close"
          color="grey-7"
          aria-label="Cerrar diálogo"
          :disable="guardando"
          @click="emit('update:abierto', false)"
        />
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
                placeholder="Ej. CP005"
                outlined
                dense
                maxlength="25"
                :readonly="esEdicionOficinaPrincipal"
                :disable="guardando || esEdicionOficinaPrincipal"
                :hint="
                  esEdicionOficinaPrincipal
                    ? 'El código de la oficina principal es inmutable'
                    : undefined
                "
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
                label="Nombre de la oficina"
                placeholder="Ej. Centro Postal Caracas"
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

            <div v-if="oficinaEditar" class="col-12">
              <div class="row items-center justify-between toggle-row q-px-md q-py-xs full-height">
                <div>
                  <div class="text-body2 text-weight-medium text-ink">Estado</div>
                  <div class="text-caption muted">
                    {{
                      esEdicionOficinaPrincipal
                        ? 'Activo (la oficina principal no puede desactivarse)'
                        : activoToggle
                          ? 'Activo'
                          : 'Inactivo'
                    }}
                  </div>
                </div>
                <q-toggle
                  v-model="activoToggle"
                  color="primary"
                  :disable="guardando || esEdicionOficinaPrincipal"
                />
              </div>
            </div>

            <div class="col-12 row justify-end q-gutter-x-sm q-pt-sm">
              <q-btn
                flat
                no-caps
                color="secondary"
                label="Cancelar"
                :disable="guardando"
                @click="emit('update:abierto', false)"
              />
              <q-btn
                type="submit"
                unelevated
                no-caps
                color="primary"
                :label="oficinaEditar ? 'Guardar cambios' : 'Crear oficina'"
                :loading="guardando"
                :disable="guardando"
              >
                <template #loading>
                  <q-spinner-oval size="18px" class="q-mr-sm" />
                  <span>Guardando...</span>
                </template>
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
import { esOficinaCentral } from '@/stores/useDepartmentsStore';
import type { Oficina, OficinaFormPayload } from '@/stores/useOficinasStore';

const $q = useQuasar();
const props = defineProps<{
  abierto: boolean;
  guardando: boolean;
  error: string | null;
  oficinaEditar: Oficina | null;
  codigoOficinaPrincipal: string;
}>();

const esEdicionOficinaPrincipal = computed<boolean>(() =>
  Boolean(
    props.oficinaEditar && esOficinaCentral(props.oficinaEditar, props.codigoOficinaPrincipal),
  ),
);

const emit = defineEmits<{
  'update:abierto': [valor: boolean];
  guardar: [payload: OficinaFormPayload];
}>();

const codigo = ref('');
const nombre = ref('');
const activoToggle = ref(true);
const formRef = ref<QForm | null>(null);

watch(
  () => props.abierto,
  (abierto) => {
    if (!abierto) return;
    if (props.oficinaEditar) {
      codigo.value = props.oficinaEditar.codigo;
      nombre.value = props.oficinaEditar.nombre;
      activoToggle.value = props.oficinaEditar.is_activo;
    } else {
      codigo.value = '';
      nombre.value = '';
      activoToggle.value = true;
    }
    void nextTick(() => formRef.value?.resetValidation());
  },
);

function limpiar(v: string): string {
  return v.replace(/[<>"'`\p{Cc}]/gu, '').trim();
}

function alGuardar(): void {
  const payload: OficinaFormPayload = {
    codigo:
      esEdicionOficinaPrincipal.value && props.oficinaEditar
        ? props.oficinaEditar.codigo
        : limpiar(codigo.value).toUpperCase(),
    nombre: limpiar(nombre.value),
  };

  if (props.oficinaEditar) {
    payload.estado = esEdicionOficinaPrincipal.value
      ? 'Activo'
      : activoToggle.value
        ? 'Activo'
        : 'Inactivo';
  }

  emit('guardar', payload);
}
</script>

<style scoped lang="scss">
.dialog-card {
  width: 100vw;
  max-width: 600px;
}
</style>
