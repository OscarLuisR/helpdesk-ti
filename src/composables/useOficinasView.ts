import { computed, onMounted, ref, watch } from 'vue';
import { useQuasar, type QTableColumn, type QTableProps } from 'quasar';
import { opcionesCambioEstado, useConfirmacion } from '@/composables/useConfirmacion';
import { useConfiguracionesStore } from '@/stores/useConfiguracionesStore';
import { esOficinaCentral } from '@/stores/useDepartmentsStore';
import {
  useOficinasStore,
  type EstadoOficina,
  type Oficina,
  type OficinaFormPayload,
} from '@/stores/useOficinasStore';

export const COLUMNAS_OFICINAS: QTableColumn<Oficina>[] = [
  {
    name: 'codigo',
    label: 'Código',
    field: 'codigo',
    align: 'left',
    sortable: true,
    style: 'width: 16%;',
    headerStyle: 'width: 16%;',
  },
  {
    name: 'nombre',
    label: 'Oficina Postal',
    field: 'nombre',
    align: 'left',
    sortable: true,
    style: 'width: 54%;',
    headerStyle: 'width: 54%;',
  },
  {
    name: 'estado',
    label: 'Estado',
    field: 'estado',
    align: 'left',
    sortable: true,
    style: 'width: 15%;',
    headerStyle: 'width: 15%;',
  },
  {
    name: 'acciones',
    label: 'Acciones',
    field: 'id',
    align: 'right',
    style: 'width: 15%;',
    headerStyle: 'width: 15%;',
  },
];

export const OPCIONES_FILAS_POR_PAGINA_OFICINAS: number[] = [5, 10, 15, 25, 50];

export const OPCIONES_FILTRO_ESTADO: readonly string[] = ['Todos', 'Activo', 'Inactivo'];

function normalizarTextoBusqueda(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function useOficinasView() {
  const $q = useQuasar();
  const store = useOficinasStore();
  const configuracionesStore = useConfiguracionesStore();
  const {
    confirmacionAbierta,
    confirmacionOpciones,
    solicitarConfirmacion,
    responderConfirmacion,
  } = useConfirmacion();

  const codigoOficinaPrincipal = computed(() => configuracionesStore.codigoOficinaPrincipal);

  function esOficinaPrincipal(oficina: Oficina): boolean {
    return esOficinaCentral(oficina, codigoOficinaPrincipal.value);
  }

  const busqueda = ref('');
  const filtroEstado = ref<string>('Todos');

  const paginacion = ref<NonNullable<QTableProps['pagination']>>({
    sortBy: 'nombre',
    descending: false,
    page: 1,
    rowsPerPage: 10,
  });

  const filasPorPagina = computed({
    get: () => paginacion.value.rowsPerPage ?? 10,
    set: (val: number) => {
      paginacion.value = { ...paginacion.value, rowsPerPage: val, page: 1 };
    },
  });

  const paginaActual = computed({
    get: () => paginacion.value.page ?? 1,
    set: (val: number) => {
      paginacion.value = { ...paginacion.value, page: val };
    },
  });

  const modalAbierto = ref(false);
  const guardando = ref(false);
  const errorFormulario = ref<string | null>(null);
  const oficinaEditando = ref<Oficina | null>(null);

  const cargando = computed(() => store.cargando);

  const oficinasFiltradas = computed(() => {
    const q = normalizarTextoBusqueda(busqueda.value ?? '');
    return store.oficinas.filter((o) => {
      const matchEstado =
        filtroEstado.value === 'Todos' || o.estado === (filtroEstado.value as EstadoOficina);

      const matchBusqueda =
        !q ||
        normalizarTextoBusqueda(o.codigo).includes(q) ||
        normalizarTextoBusqueda(o.nombre).includes(q);

      return matchEstado && matchBusqueda;
    });
  });

  const totalPaginas = computed(() =>
    Math.max(1, Math.ceil(oficinasFiltradas.value.length / filasPorPagina.value)),
  );

  const textoMostrando = computed(() => {
    const total = oficinasFiltradas.value.length;
    if (total === 0) return 'Mostrando 0 de 0 oficinas';
    const inicio = (paginaActual.value - 1) * filasPorPagina.value + 1;
    const fin = Math.min(paginaActual.value * filasPorPagina.value, total);
    return `Mostrando ${inicio}–${fin} de ${total} oficinas`;
  });

  watch([busqueda, filtroEstado], () => {
    paginaActual.value = 1;
  });

  watch(totalPaginas, (nuevoMax) => {
    if (paginaActual.value > nuevoMax) {
      paginaActual.value = nuevoMax;
    }
  });

  onMounted(async () => {
    try {
      await Promise.all([store.cargarOficinas(), configuracionesStore.cargarOperativas()]);
    } catch (err) {
      $q.notify({
        type: 'negative',
        message:
          err instanceof Error ? err.message : 'No fue posible cargar las oficinas postales.',
        timeout: 3000,
      });
    }
  });

  function abrirModalCrear(): void {
    oficinaEditando.value = null;
    errorFormulario.value = null;
    modalAbierto.value = true;
  }

  function abrirModalEditar(oficina: Oficina): void {
    oficinaEditando.value = { ...oficina };
    errorFormulario.value = null;
    modalAbierto.value = true;
  }

  async function guardarOficina(payload: OficinaFormPayload): Promise<boolean> {
    if (guardando.value) return false;
    guardando.value = true;
    errorFormulario.value = null;

    try {
      if (oficinaEditando.value) {
        await store.actualizarOficina(oficinaEditando.value.id, payload);
        $q.notify({
          type: 'positive',
          message: 'Oficina postal actualizada con éxito.',
          timeout: 2500,
        });
      } else {
        await store.agregarOficina(payload);
        $q.notify({
          type: 'positive',
          message: 'Oficina postal creada con éxito.',
          timeout: 2500,
        });
      }
      modalAbierto.value = false;
      return true;
    } catch (err) {
      errorFormulario.value =
        err instanceof Error ? err.message : 'Error inesperado al guardar la oficina postal.';
      return false;
    } finally {
      guardando.value = false;
    }
  }

  async function alternarEstado(oficina: Oficina): Promise<void> {
    if (esOficinaPrincipal(oficina)) {
      $q.notify({
        type: 'warning',
        message: 'La oficina principal no puede ser desactivada.',
        timeout: 2500,
      });
      return;
    }

    const confirmado = await solicitarConfirmacion(
      opcionesCambioEstado('la oficina postal', `${oficina.codigo} — ${oficina.nombre}`, oficina.is_activo),
    );
    if (!confirmado) return;

    try {
      const res = await store.alternarEstado(oficina.id);
      $q.notify({
        type: 'info',
        message: `Oficina ${oficina.codigo} ahora está ${res.estado}.`,
        timeout: 2000,
      });
    } catch (err) {
      $q.notify({
        type: 'negative',
        message: err instanceof Error ? err.message : 'No se pudo cambiar el estado.',
        timeout: 3000,
      });
    }
  }

  return {
    cargando,
    codigoOficinaPrincipal,
    esOficinaPrincipal,
    busqueda,
    filtroEstado,
    paginacion,
    filasPorPagina,
    paginaActual,
    totalPaginas,
    oficinasFiltradas,
    textoMostrando,
    modalAbierto,
    guardando,
    errorFormulario,
    oficinaEditando,
    confirmacionAbierta,
    confirmacionOpciones,
    responderConfirmacion,
    abrirModalCrear,
    abrirModalEditar,
    guardarOficina,
    alternarEstado,
  };
}
