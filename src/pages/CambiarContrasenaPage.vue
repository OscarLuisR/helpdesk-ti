<template>
  <q-page class="login">
    <LoginBrandPanel class="login-brand-panel" />

    <div class="login-right">
      <div class="login-card">
        <div class="security-badge q-mb-sm">
          <q-icon name="lock_reset" size="16px" />
          <span>Primer inicio de sesión</span>
        </div>

        <h1>Actualiza tu contraseña</h1>
        <p class="sub">
          <span>Hola</span><span v-if="nombreMostrado">, <strong>{{ nombreMostrado }}</strong></span><span>.</span>
          Por seguridad, debes reemplazar tu contraseña temporal antes de ingresar al sistema.
        </p>

        <q-banner v-if="errorCambio" dense rounded class="login-error q-mb-md" role="alert">
          <template #avatar>
            <q-icon name="error_outline" color="negative" size="20px" />
          </template>
          <span>{{ errorCambio }}</span>
        </q-banner>

        <q-form @submit.prevent="alEnviarCambio">
          <div class="field-group">
            <label class="field-label" for="campo-nueva-contrasena">Nueva contraseña</label>
            <q-input
              v-model="nuevaContrasena"
              for="campo-nueva-contrasena"
              :type="mostrarNueva ? 'text' : 'password'"
              placeholder="Mínimo 8 caracteres, incluye letras y números"
              outlined
              dense
              maxlength="72"
              autocomplete="new-password"
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              :disable="guardando"
              lazy-rules
              hide-bottom-space
              :rules="[validarNuevaContrasena]"
              class="clean-input"
              @update:model-value="limpiarError"
            >
              <template #append>
                <q-icon
                  :name="mostrarNueva ? 'visibility_off' : 'visibility'"
                  aria-label="Mostrar u ocultar nueva contraseña"
                  size="18px"
                  color="grey-6"
                  class="cursor-pointer"
                  @click="mostrarNueva = !mostrarNueva"
                />
              </template>
            </q-input>
          </div>

          <div class="field-group">
            <label class="field-label" for="campo-confirmar-contrasena">
              Confirmar nueva contraseña
            </label>
            <q-input
              v-model="confirmarContrasena"
              for="campo-confirmar-contrasena"
              :type="mostrarConfirmacion ? 'text' : 'password'"
              placeholder="Repite tu nueva contraseña"
              outlined
              dense
              maxlength="72"
              autocomplete="new-password"
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              :disable="guardando"
              lazy-rules
              hide-bottom-space
              :rules="[validarConfirmacionContrasena]"
              class="clean-input"
              @update:model-value="limpiarError"
            >
              <template #append>
                <q-icon
                  :name="mostrarConfirmacion ? 'visibility_off' : 'visibility'"
                  aria-label="Mostrar u ocultar confirmación de contraseña"
                  size="18px"
                  color="grey-6"
                  class="cursor-pointer"
                  @click="mostrarConfirmacion = !mostrarConfirmacion"
                />
              </template>
            </q-input>
          </div>

          <q-btn
            type="submit"
            label="Guardar nueva contraseña"
            color="primary"
            unelevated
            no-caps
            :loading="guardando"
            :disable="guardando"
            class="full-width btn-signin q-mt-sm"
          >
            <template #loading>
              <q-spinner-oval size="18px" class="q-mr-sm" />
              <span>Actualizando...</span>
            </template>
          </q-btn>

          <q-btn
            type="button"
            flat
            no-caps
            color="secondary"
            label="Cancelar y volver al inicio de sesión"
            :disable="guardando"
            class="full-width btn-cancel q-mt-xs"
            @click="alCancelar"
          />
        </q-form>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import axios from 'axios';
import { Notify } from 'quasar';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import LoginBrandPanel from '@/components/auth/LoginBrandPanel.vue';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';

// 🛡️ [SEC-AUD-15] Política de contraseña alineada con backend (>= 8 caracteres, al menos 1 letra y 1 número; sin literal '123456')
const LONGITUD_MIN_CONTRASENA = 8;
const PATRON_TIENE_LETRA = /[A-Za-zÁÉÍÓÚáéíóúÑñ]/;
const PATRON_TIENE_NUMERO = /\d/;

interface RespuestaApiError {
  message?: string;
}

const authStore = useAuthStore();
const router = useRouter();

const nuevaContrasena = ref('');
const confirmarContrasena = ref('');
const mostrarNueva = ref(false);
const mostrarConfirmacion = ref(false);
const guardando = ref(false);
const errorCambio = ref<string | null>(null);

const nombreMostrado = computed(() => authStore.usuario?.nombre ?? '');

function limpiarError(): void {
  errorCambio.value = null;
}

function validarNuevaContrasena(valor: string): true | string {
  const actual = valor ?? '';
  if (!actual || actual.trim().length === 0) {
    return 'Ingresa tu nueva contraseña';
  }
  if (actual.length < LONGITUD_MIN_CONTRASENA || actual.trim().length < LONGITUD_MIN_CONTRASENA) {
    return `La nueva contraseña debe tener al menos ${LONGITUD_MIN_CONTRASENA} caracteres`;
  }
  if (actual.length > 72) {
    return 'La nueva contraseña debe tener máximo 72 caracteres';
  }
  if (!PATRON_TIENE_LETRA.test(actual) || !PATRON_TIENE_NUMERO.test(actual)) {
    return 'La nueva contraseña debe incluir al menos una letra y un número';
  }
  return true;
}

function validarConfirmacionContrasena(valor: string): true | string {
  if (!valor) {
    return 'Confirma tu nueva contraseña';
  }
  if (valor !== nuevaContrasena.value) {
    return 'Las contraseñas no coinciden';
  }
  return true;
}

function extraerMensajeError(err: unknown): string {
  if (axios.isAxiosError<RespuestaApiError>(err)) {
    const msg = err.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) {
      return msg.trim();
    }
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  return 'No fue posible actualizar la contraseña. Intenta nuevamente.';
}

async function alEnviarCambio(): Promise<void> {
  if (guardando.value) return;

  mostrarNueva.value = false;
  mostrarConfirmacion.value = false;
  errorCambio.value = null;

  const validacionNueva = validarNuevaContrasena(nuevaContrasena.value);
  if (validacionNueva !== true) {
    errorCambio.value = validacionNueva;
    return;
  }

  const validacionConfirmacion = validarConfirmacionContrasena(confirmarContrasena.value);
  if (validacionConfirmacion !== true) {
    errorCambio.value = validacionConfirmacion;
    return;
  }

  guardando.value = true;
  try {
    await api.patch('/auth/change-password', {
      password_nuevo: nuevaContrasena.value,
      confirmar_password: confirmarContrasena.value,
    });

    await authStore.cerrarSesion();

    Notify.create({
      type: 'positive',
      message: 'Contraseña actualizada con éxito. Inicia sesión con tu nueva clave.',
      position: 'top',
      timeout: 4500,
    });

    await router.replace('/');
  } catch (err: unknown) {
    errorCambio.value = extraerMensajeError(err);
    nuevaContrasena.value = '';
    confirmarContrasena.value = '';
  } finally {
    guardando.value = false;
  }
}

async function alCancelar(): Promise<void> {
  if (guardando.value) return;
  await authStore.cerrarSesion();
  await router.replace('/');
}
</script>

<style scoped lang="scss">
.login {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 100vh;
}
.login-right {
  display: grid;
  place-items: center;
  padding: 24px;
  background-color: var(--surface-bg);
  background-image: radial-gradient(var(--border-subtle) 1px, transparent 1px);
  background-size: 18px 18px;
}
.login-card {
  width: 100%;
  max-width: 416px;
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 36px 34px;
  box-shadow: none;
  h1 {
    font-size: 1.7rem;
    font-weight: 700;
    color: var(--text-primary);
    margin: 0 0 6px;
    letter-spacing: -0.025em;
  }
  .sub {
    color: var(--text-muted);
    margin: 0 0 24px;
    font-size: 0.88rem;
    line-height: 1.45;
  }
}
.security-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  background: var(--brand-primary-soft);
  border: 1px solid var(--border-strong);
  color: var(--brand-ink);
  font-size: 0.76rem;
  font-weight: 600;
}
.field-group {
  margin-bottom: 18px;
}
.field-label {
  display: block;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 6px;
}
.clean-input :deep(.q-field__control) {
  height: 42px;
  border-radius: var(--radius-sm);
  background: var(--surface-card);
}
.btn-signin {
  height: 42px;
  border-radius: var(--radius-sm);
  font-weight: 600;
  font-size: 0.9rem;
}
.btn-cancel {
  height: 38px;
  border-radius: var(--radius-sm);
  font-weight: 500;
  font-size: 0.84rem;
}
.login-error {
  background: var(--danger-soft);
  border: 1px solid rgba(185, 28, 28, 0.25);
  color: var(--danger);
  font-size: 0.84rem;
}
@media (max-width: 900px) {
  .login {
    grid-template-columns: 1fr;
  }
  .login-brand-panel {
    display: none;
  }
}
</style>
