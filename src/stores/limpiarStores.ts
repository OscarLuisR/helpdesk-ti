// 🛡️ [SEC-AUD-04] Limpieza centralizada de todos los stores Pinia no-auth al cerrar sesión o expirar 401
import { useTicketStore } from '@/stores/ticketStore';
import { useCatalogStore } from '@/stores/useCatalogStore';
import { useConfiguracionesStore } from '@/stores/useConfiguracionesStore';
import { useDepartmentsStore } from '@/stores/useDepartmentsStore';
import { useOficinasStore } from '@/stores/useOficinasStore';
import { usePrioridadesStore } from '@/stores/usePrioridadesStore';
import { useRolesStore } from '@/stores/useRolesStore';
import { useTipoDepartamentosStore } from '@/stores/useTipoDepartamentosStore';
import { useUsersStore } from '@/stores/useUsersStore';

/**
 * Restablece a su estado inicial todos los stores de negocio y catálogos en memoria
 * para evitar fuga de datos (PII, tickets o configuraciones) entre usuarios en equipos compartidos.
 */
export function limpiarTodosLosStoresNoAuth(): void {
  const ticketStore = useTicketStore();
  ticketStore.cancelarCargaTicketsEnCurso();
  ticketStore.$reset();
  useUsersStore().$reset();
  useConfiguracionesStore().$reset();
  useDepartmentsStore().$reset();
  useOficinasStore().$reset();
  useCatalogStore().$reset();
  usePrioridadesStore().$reset();
  useRolesStore().$reset();
  useTipoDepartamentosStore().$reset();
}
