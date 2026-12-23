import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { Notify } from 'quasar';
import type { ErrorApiBackend, PayloadUsuarioBackend, RespuestaApi } from '@/models/auth';

export interface ConfiguracionPeticionExtendida extends InternalAxiosRequestConfig {
  _retry?: boolean;
  /** Cuando es true, un fallo de refresh no fuerza redirección (usado en la hidratación inicial silenciosa). */
  _omitirRedireccionAuth?: boolean;
}

interface PeticionEncolada {
  resolve: () => void;
  reject: (motivo?: unknown) => void;
}

interface CallbacksSesionAuth {
  alRenovarSesion: (payload: PayloadUsuarioBackend) => void;
  alExpirarSesion: (forzarRedireccion: boolean) => void;
}

let callbacksAuth: CallbacksSesionAuth | null = null;

/**
 * Conecta el Store de Autenticación con el interceptor HTTP sin crear dependencias circulares.
 */
export function registrarCallbacksSesionAuth(callbacks: CallbacksSesionAuth): void {
  callbacksAuth = callbacks;
}

function resolverBaseUrlApi(): string {
  const rawApiUrl: unknown = import.meta.env.VITE_API_URL;
  const apiUrl = typeof rawApiUrl === 'string' ? rawApiUrl.trim() : '';

  if (import.meta.env.PROD) {
    if (!apiUrl) {
      throw new Error(
        '[HelpDesk TI] Configuración inválida en producción: debes definir VITE_API_URL en .env.production.',
      );
    }
    return apiUrl;
  }

  if (import.meta.env.DEV) {
    return apiUrl || 'http://localhost:5200/api';
  }

  if (!apiUrl) {
    throw new Error(
      '[HelpDesk TI] Configuración inválida: debes definir la variable VITE_API_URL.',
    );
  }

  return apiUrl;
}

export const api = axios.create({
  baseURL: resolverBaseUrlApi(),
  timeout: 10000,
  // Envía y recibe automáticamente las cookies HttpOnly (`access_token` y `refresh_token`)
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Estado del proceso de Silent Refresh y cola de peticiones concurrentes
let isRefreshing = false;
let cierreSesionEnCurso = false;
let colaPeticionesPendientes: PeticionEncolada[] = [];
// 🛡️ [SEC-AUD-16] Deduplicación de notificaciones HTTP 429 globales (ventana de 4s)
let ultimaNotificacion429Ms = 0;

function notificarLimitePeticiones(error: AxiosError<ErrorApiBackend>): void {
  const ahora = Date.now();
  if (ahora - ultimaNotificacion429Ms < 4000) return;
  ultimaNotificacion429Ms = ahora;

  const segundosDetalle = error.response?.data?.details?.retry_after_segundos;
  const headerRetry = Number(error.response?.headers?.['retry-after']);
  const segundos =
    typeof segundosDetalle === 'number' && segundosDetalle > 0
      ? segundosDetalle
      : Number.isFinite(headerRetry) && headerRetry > 0
        ? Math.ceil(headerRetry)
        : null;

  const mensajeApi = error.response?.data?.message?.trim();
  const sufijoTiempo = segundos
    ? segundos >= 60
      ? ` Intenta nuevamente en ${Math.ceil(segundos / 60)} min.`
      : ` Intenta nuevamente en ${segundos}s.`
    : ' Intenta nuevamente en unos instantes.';

  Notify.create({
    type: 'warning',
    position: 'top-right',
    timeout: 4500,
    message: mensajeApi || `Has realizado demasiadas solicitudes.${sufijoTiempo}`,
  });
}

/**
 * Marca si hay un cierre de sesión voluntario en curso para suprimir intentos de Silent Refresh
 * ante respuestas `401` de peticiones previas que sigan en vuelo.
 */
export function establecerCierreSesionEnCurso(activo: boolean): void {
  cierreSesionEnCurso = activo;
  if (activo && colaPeticionesPendientes.length > 0) {
    procesarColaPendiente(new Error('Sesión cerrada por el usuario.'));
  }
}

function procesarColaPendiente(error: unknown): void {
  const copiaCola = [...colaPeticionesPendientes];
  colaPeticionesPendientes = [];

  for (const promesa of copiaCola) {
    if (error) {
      promesa.reject(error);
    } else {
      promesa.resolve();
    }
  }
}

/**
 * Determina si una URL corresponde a un endpoint de autenticación que NO debe disparar Silent Refresh
 * (evita bucles infinitos cuando el usuario falla su contraseña en `/auth/login` o cuando falla `/auth/refresh`).
 */
function esRutaExcluidaDeRefresh(url?: string): boolean {
  if (!url) return false;
  const normalizada = url.toLowerCase();
  return (
    normalizada.includes('/auth/login') ||
    normalizada.includes('/auth/refresh') ||
    normalizada.includes('/auth/logout')
  );
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ErrorApiBackend>) => {
    const peticionOriginal = error.config as ConfiguracionPeticionExtendida | undefined;
    const status = error.response?.status;
    const codigoError = error.response?.data?.code;

    // 🛡️ [SEC-AUD-16] Manejo global de HTTP 429 (omite /auth/login que posee su propio banner contador)
    if (status === 429 && !peticionOriginal?.url?.toLowerCase().includes('/auth/login')) {
      notificarLimitePeticiones(error);
      return Promise.reject(error);
    }

    if (
      !peticionOriginal ||
      status !== 401 ||
      cierreSesionEnCurso ||
      esRutaExcluidaDeRefresh(peticionOriginal.url)
    ) {
      return Promise.reject(error);
    }

    // Si la sesión fue explícitamente revocada o ya se reintentó tras un refresh, cerramos sesión local
    if (codigoError === 'SESSION_REVOKED' || peticionOriginal._retry) {
      callbacksAuth?.alExpirarSesion(!peticionOriginal._omitirRedireccionAuth);
      return Promise.reject(error);
    }

    // Si ya hay una renovación silenciosa en curso, encolamos esta petición hasta que termine
    if (isRefreshing) {
      return new Promise<void>((resolve, reject) => {
        colaPeticionesPendientes.push({ resolve, reject });
      }).then(() => {
        peticionOriginal._retry = true;
        return api(peticionOriginal);
      });
    }

    peticionOriginal._retry = true;
    isRefreshing = true;

    try {
      const { data: respuestaRefresh } =
        await api.post<RespuestaApi<PayloadUsuarioBackend>>('/auth/refresh');

      if (respuestaRefresh?.data) {
        callbacksAuth?.alRenovarSesion(respuestaRefresh.data);
      }

      procesarColaPendiente(null);
      return await api(peticionOriginal);
    } catch (refreshError: unknown) {
      const errorRechazo =
        refreshError instanceof Error ? refreshError : new Error('La sesión ha expirado.');
      procesarColaPendiente(errorRechazo);
      callbacksAuth?.alExpirarSesion(!peticionOriginal._omitirRedireccionAuth);
      return Promise.reject(errorRechazo);
    } finally {
      isRefreshing = false;
    }
  },
);
