import { computed, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRoute, useRouter } from 'vue-router';
import type { RolUsuario } from '@/models/types';
import { useAuthStore } from '@/stores/authStore';

const ETIQUETA_ROL: Record<RolUsuario, string> = {
  MESA_TECNICA: 'Mesa Técnica',
  GERENTE_AREA: 'Gerente de Área',
  TECNICO: 'Técnico',
  DIRECTOR: 'Director',
  ADMINISTRADOR: 'Administrador',
};

export interface MenuItem {
  id: string;
  titulo: string;
  icono: string;
  ruta: string;
  seccion?: string;
}

/**
 * 🛡️ [SEC-AUD-01] Opciones maestras compartidas entre ADMINISTRADOR y MESA_TECNICA.
 * Roles y Configuraciones Generales son exclusivos del rol ADMINISTRADOR.
 */
export const OPCIONES_ADMIN_COMPARTIDAS: readonly MenuItem[] = [
  {
    id: 'admin-oficinas',
    titulo: 'Oficinas Postales',
    icono: 'local_post_office',
    ruta: '/admin/oficinas',
    seccion: 'Administración',
  },
  {
    id: 'admin-tipo-departamentos',
    titulo: 'Tipo Departamentos',
    icono: 'account_tree',
    ruta: '/admin/tipo-departamentos',
  },
  {
    id: 'admin-departamentos',
    titulo: 'Departamentos',
    icono: 'apartment',
    ruta: '/admin/departamentos',
  },
  {
    id: 'admin-usuarios',
    titulo: 'Usuarios',
    icono: 'manage_accounts',
    ruta: '/admin/usuarios',
  },
  {
    id: 'admin-sla',
    titulo: 'Prioridades (SLA)',
    icono: 'timer',
    ruta: '/admin/sla',
  },
  {
    id: 'admin-catalogo',
    titulo: 'Catálogo de Incidencias',
    icono: 'category',
    ruta: '/admin/catalogo',
  },
];

/** Opciones administrativas completas exclusivas para ADMINISTRADOR. */
export const OPCIONES_ADMINISTRATIVAS: readonly MenuItem[] = [
  {
    id: 'admin-roles',
    titulo: 'Roles',
    icono: 'admin_panel_settings',
    ruta: '/admin/roles',
    seccion: 'Administración',
  },
  ...OPCIONES_ADMIN_COMPARTIDAS.map((item): MenuItem => ({
    id: item.id,
    titulo: item.titulo,
    icono: item.icono,
    ruta: item.ruta,
  })),
  {
    id: 'admin-configuraciones',
    titulo: 'Configuraciones',
    icono: 'tune',
    ruta: '/admin/configuraciones',
  },
  {
    id: 'admin-inicializacion',
    titulo: 'Inicialización BD',
    icono: 'storage',
    ruta: '/admin/inicializacion',
  },
];

/** Mapa estricto de opciones del menú lateral según los 5 roles operativos TI del sistema. */
export const MENU_POR_ROL: Record<RolUsuario, readonly MenuItem[]> = {
  MESA_TECNICA: [
    {
      id: 'mesa-dashboard',
      titulo: 'Tablero Principal',
      icono: 'space_dashboard',
      ruta: '/dashboard',
      seccion: 'Operación Mesa',
    },
    {
      id: 'tickets-nuevo',
      titulo: 'Nuevo Ticket',
      icono: 'add_box',
      ruta: '/tickets/nuevo',
    },
    {
      id: 'tickets-recepcion',
      titulo: 'Recepción Global',
      icono: 'inbox',
      ruta: '/tickets/recepcion',
    },
    {
      id: 'mesa-historial',
      titulo: 'Base de Soluciones',
      icono: 'menu_book',
      ruta: '/tecnico/historial',
    },
    // 🛡️ [FASE 3.5 - VISTAS] Acceso directo a Métricas y SLAs e Informes de Gestión para Mesa Técnica
    {
      id: 'mesa-reportes',
      titulo: 'Métricas y SLAs',
      icono: 'monitoring',
      ruta: '/dashboard/reportes',
    },
    {
      id: 'mesa-informes-gestion',
      titulo: 'Informes de Gestión',
      icono: 'description',
      ruta: '/informes-gestion',
    },
    ...OPCIONES_ADMIN_COMPARTIDAS,
  ],

  GERENTE_AREA: [
    {
      id: 'gerencia-metricas',
      titulo: 'Tablero de Área',
      icono: 'space_dashboard',
      ruta: '/gerencia/metricas',
    },
    {
      id: 'gerencia-bandeja',
      titulo: 'Bandeja de Área',
      icono: 'folder_open',
      ruta: '/gerencia/bandeja',
    },
    {
      id: 'gerencia-asignacion',
      titulo: 'Balanceo de Cargas',
      icono: 'balance',
      ruta: '/gerencia/asignacion',
    },
    // 🛡️ [RBAC REPORTES-SLA] Acceso departamental a Métricas y SLAs e Informes de Gestión para Gerente de Área
    {
      id: 'gerencia-reportes',
      titulo: 'Métricas y SLAs',
      icono: 'monitoring',
      ruta: '/dashboard/reportes',
    },
    {
      id: 'gerencia-informes-gestion',
      titulo: 'Informes de Gestión',
      icono: 'description',
      ruta: '/informes-gestion',
    },
  ],

  TECNICO: [
    {
      id: 'tecnico-dashboard',
      titulo: 'Mi Tablero',
      icono: 'space_dashboard',
      ruta: '/dashboard',
    },
    {
      id: 'tecnico-cola',
      titulo: 'Mi Cola de Trabajo',
      icono: 'assignment',
      ruta: '/tecnico/mis-tickets',
    },
    {
      id: 'tecnico-historial',
      titulo: 'Base de Soluciones',
      icono: 'menu_book',
      ruta: '/tecnico/historial',
    },
    {
      id: 'tecnico-informes-gestion',
      titulo: 'Informes de Gestión',
      icono: 'description',
      ruta: '/informes-gestion',
    },
  ],

  DIRECTOR: [
    {
      id: 'dashboard-ejecutivo',
      titulo: 'Tablero Ejecutivo 360',
      icono: 'insert_chart_outlined',
      ruta: '/dashboard/ejecutivo',
    },
    {
      id: 'dashboard-recepcion',
      titulo: 'Recepción Global',
      icono: 'inbox',
      ruta: '/tickets/recepcion',
    },
    {
      id: 'dashboard-reportes',
      titulo: 'Métricas y SLAs',
      icono: 'monitoring',
      ruta: '/dashboard/reportes',
    },
    {
      id: 'director-informes-gestion',
      titulo: 'Informes de Gestión',
      icono: 'description',
      ruta: '/informes-gestion',
    },
  ],

  // 🛡️ [FASE 2.3 / 3 - TICKETS] Administrador inicia en Tablero Principal con acceso a creación, recepción y maestros
  ADMINISTRADOR: [
    {
      id: 'admin-dashboard',
      titulo: 'Tablero Principal',
      icono: 'space_dashboard',
      ruta: '/dashboard',
      seccion: 'Operación Tickets',
    },
    {
      id: 'admin-tickets-nuevo',
      titulo: 'Nuevo Ticket',
      icono: 'add_box',
      ruta: '/tickets/nuevo',
    },
    {
      id: 'admin-tickets-recepcion',
      titulo: 'Recepción Global',
      icono: 'inbox',
      ruta: '/tickets/recepcion',
    },
    // 🛡️ [FASE 3.5 - VISTAS] Acceso directo a Métricas y SLAs e Informes de Gestión para Administrador
    {
      id: 'admin-reportes',
      titulo: 'Métricas y SLAs',
      icono: 'monitoring',
      ruta: '/dashboard/reportes',
    },
    {
      id: 'admin-informes-gestion',
      titulo: 'Informes de Gestión',
      icono: 'description',
      ruta: '/informes-gestion',
    },
    ...OPCIONES_ADMINISTRATIVAS,
  ],
};

export function useNavigation() {
  const authStore = useAuthStore();
  const router = useRouter();
  const route = useRoute();
  const $q = useQuasar();

  const itemsMenu = computed<readonly MenuItem[]>(() => {
    return authStore.role ? (MENU_POR_ROL[authStore.role] ?? []) : [];
  });

  const rutaActiva = ref<string>(route.path);

  watch(
    () => route.path,
    (nuevaRuta) => {
      rutaActiva.value = nuevaRuta;
    },
  );

  function rutaRegistradaEnRouter(ruta: string): boolean {
    const resuelta = router.resolve(ruta);
    return resuelta.matched.some((record) => record.path !== '/:catchAll(.*)*');
  }

  watch(
    () => authStore.role,
    (nuevoRol) => {
      if (!nuevoRol || !authStore.isAuthenticated) return;
      const opciones = MENU_POR_ROL[nuevoRol] ?? [];
      const primeraExistente = opciones.find((op) => rutaRegistradaEnRouter(op.ruta));
      const destino = primeraExistente ?? opciones[0];
      if (!destino) return;

      rutaActiva.value = destino.ruta;
      if (rutaRegistradaEnRouter(destino.ruta) && route.path !== destino.ruta) {
        void router.push(destino.ruta);
      }
    },
  );

  const inicialesUsuario = computed(() => {
    const nombre = authStore.usuario?.nombre ?? 'TI';
    return nombre
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p.charAt(0).toUpperCase())
      .join('');
  });

  const etiquetaRolActual = computed(
    () =>
      authStore.usuario?.rolNombre || (authStore.role ? ETIQUETA_ROL[authStore.role] : '') || '',
  );

  function esRutaActiva(ruta: string): boolean {
    return rutaActiva.value === ruta || route.path === ruta;
  }

  async function irARuta(item: MenuItem): Promise<void> {
    rutaActiva.value = item.ruta;

    if (!rutaRegistradaEnRouter(item.ruta)) {
      $q.notify({
        type: 'info',
        message: `Vista "${item.titulo}" (${item.ruta}) pendiente por construir.`,
        position: 'top-right',
        timeout: 2200,
      });
      return;
    }

    if (route.path !== item.ruta) {
      await router.push(item.ruta);
    }
  }

  return {
    authStore,
    itemsMenu,
    inicialesUsuario,
    etiquetaRolActual,
    esRutaActiva,
    irARuta,
  };
}

