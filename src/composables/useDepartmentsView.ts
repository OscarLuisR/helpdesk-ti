import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar, type QTableColumn, type QTableProps } from 'quasar';
import { opcionesCambioEstado, useConfirmacion } from '@/composables/useConfirmacion';
import {
  esOficinaCentral,
  esTipoAreaUsuariaNombre,
  esTipoDepartamentoTINombre,
  useDepartmentsStore,
  type Department,
  type DepartmentFormPayload,
  type EstadoDepartamento,
} from '@/stores/useDepartmentsStore';
import { useConfiguracionesStore } from '@/stores/useConfiguracionesStore';
import {
  useTipoDepartamentosStore,
  type TipoDepartamentoItem,
} from '@/stores/useTipoDepartamentosStore';
import { useOficinasStore, type Oficina } from '@/stores/useOficinasStore';
import { ordenarPorTexto } from '@/utils/ordenarOpciones';

// 🛡️ [FASE 3 - UI DEPARTAMENTOS] Anchos fijos (100%) para evitar scroll horizontal en escritorio y laptop 960px
export const COLUMNAS_DEPARTAMENTOS: QTableColumn<Department>[] = [
  {
    name: 'codigo',
    label: 'Código',
    field: 'codigo',
    align: 'left',
    sortable: true,
    style: 'width: 11%;',
    headerStyle: 'width: 11%;',
  },
  {
    name: 'nombre',
    label: 'Departamento / Oficina',
    field: 'nombre',
    align: 'left',
    sortable: true,
    style: 'width: 27%;',
    headerStyle: 'width: 27%;',
  },
  {
    name: 'responsable',
    label: 'Responsable',
    field: (row) => row.responsable ?? 'Sin asignar',
    align: 'left',
    sortable: true,
    style: 'width: 16%;',
    headerStyle: 'width: 16%;',
  },
  {
    name: 'telefono',
    label: 'Teléfono',
    field: 'telefono',
    align: 'left',
    style: 'width: 13%;',
    headerStyle: 'width: 13%;',
  },
  {
    name: 'tipo',
    label: 'Tipo',
    field: 'tipo_departamento',
    align: 'left',
    sortable: true,
    style: 'width: 14%;',
    headerStyle: 'width: 14%;',
  },
  {
    name: 'estado',
    label: 'Estado',
    field: 'estado',
    align: 'left',
    sortable: true,
    style: 'width: 9%;',
    headerStyle: 'width: 9%;',
  },
  {
    name: 'acciones',
    label: 'Acciones',
    field: 'id',
    align: 'right',
    style: 'width: 10%;',
    headerStyle: 'width: 10%;',
  },
];

export const OPCIONES_FILAS_POR_PAGINA_DEPARTAMENTOS: number[] = [3, 5, 10, 15, 20];

export const OPCIONES_FILTRO_ESTADO: readonly string[] = ['Todos', 'Activo', 'Inactivo'];

export interface OpcionFiltroTipo {
  valor: number | 'TODOS';
  etiqueta: string;
}

export interface OpcionFiltroOficina {
  valor: number | 'TODAS';
  etiqueta: string;
}

function normalizarTextoFiltro(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function useDepartmentsView() {
  const $q = useQuasar();
  const route = useRoute();
  const router = useRouter();
  const store = useDepartmentsStore();
  const tipoDepartamentosStore = useTipoDepartamentosStore();
  const oficinasStore = useOficinasStore();
  const configuracionesStore = useConfiguracionesStore();
  const {
    confirmacionAbierta,
    confirmacionOpciones,
    solicitarConfirmacion,
    responderConfirmacion,
  } = useConfirmacion();

  const busqueda = ref('');
  const filtroTipo = ref<number | 'TODOS'>('TODOS');
  const filtroOficina = ref<number | 'TODAS'>('TODAS');
  const textoFiltroOficina = ref('');
  const filtroEstado = ref<string>('Todos');
  const codigoOficinaQueryPendiente = ref<string | null>(null);
  const tipoForzadoPorOficina = ref(false);
  const oficinaForzadaPorTipo = ref(false);

  const codigoOficinaPrincipal = computed(() => configuracionesStore.codigoOficinaPrincipal);

  const oficinaCentral = computed<Oficina | null>(
    () =>
      oficinasStore.oficinas.find((o) => esOficinaCentral(o, codigoOficinaPrincipal.value)) ?? null,
  );

  const tipoAreaUsuaria = computed<TipoDepartamentoItem | null>(
    () => tipoDepartamentosStore.tiposDepartamento.find((t) => esTipoAreaUsuariaNombre(t.nombre)) ?? null,
  );

  const oficinaFiltroSeleccionada = computed<Oficina | null>(() => {
    if (filtroOficina.value === 'TODAS') return null;
    return oficinasStore.oficinas.find((o) => o.id === filtroOficina.value) ?? null;
  });

  // Regla sede principal: oficinas distintas a la oficina principal configurada solo admiten Área Usuaria
  const tipoFiltroBloqueadoPorOficina = computed<boolean>(() =>
    Boolean(
      oficinaFiltroSeleccionada.value &&
        codigoOficinaPrincipal.value &&
        !esOficinaCentral(oficinaFiltroSeleccionada.value, codigoOficinaPrincipal.value),
    ),
  );

  // Regla CP005 inversa: Gerencia TI y Sub-Gerencia TI pertenecen exclusivamente a CP005
  const oficinaFiltroBloqueadaPorTipo = computed<boolean>(() => {
    if (filtroTipo.value === 'TODOS') return false;
    const tipo = tipoDepartamentosStore.tiposDepartamento.find((t) => t.id === filtroTipo.value);
    return esTipoDepartamentoTINombre(tipo?.nombre);
  });

  function sincronizarReglasFiltros(): void {
    // 1. Resolver ?oficina=CP005 pendiente cuando el catálogo de oficinas ya cargó
    if (codigoOficinaQueryPendiente.value && oficinasStore.oficinas.length > 0) {
      const codigoBuscado = codigoOficinaQueryPendiente.value.trim().toUpperCase();
      const ofiEncontrada = oficinasStore.oficinas.find(
        (o) => o.codigo.trim().toUpperCase() === codigoBuscado,
      );
      if (ofiEncontrada) {
        filtroOficina.value = ofiEncontrada.id;
      }
      codigoOficinaQueryPendiente.value = null;
    }

    // 2. Si el tipo activo es Gerencia TI o Sub-Gerencia TI -> forzar CP005
    if (oficinaFiltroBloqueadaPorTipo.value) {
      if (oficinaCentral.value && filtroOficina.value !== oficinaCentral.value.id) {
        filtroOficina.value = oficinaCentral.value.id;
      }
      oficinaForzadaPorTipo.value = true;
      tipoForzadoPorOficina.value = false;
      return;
    }

    // 3. Si la oficina activa es distinta a CP005 -> forzar Área Usuaria
    if (tipoFiltroBloqueadoPorOficina.value) {
      if (tipoAreaUsuaria.value && filtroTipo.value !== tipoAreaUsuaria.value.id) {
        filtroTipo.value = tipoAreaUsuaria.value.id;
      }
      tipoForzadoPorOficina.value = true;
      oficinaForzadaPorTipo.value = false;
    }
  }

  function aplicarQueryFiltros(): void {
    const rawTipo = Array.isArray(route.query.tipo) ? route.query.tipo[0] : route.query.tipo;
    if (rawTipo !== undefined && rawTipo !== null && rawTipo !== '') {
      const idNum = Number(rawTipo);
      if (Number.isInteger(idNum) && idNum > 0) {
        filtroTipo.value = idNum;
      }
    }

    const rawOficina = Array.isArray(route.query.oficina)
      ? route.query.oficina[0]
      : route.query.oficina;
    if (typeof rawOficina === 'string' && rawOficina.trim().length > 0) {
      const idOfi = Number(rawOficina);
      if (Number.isInteger(idOfi) && idOfi > 0) {
        filtroOficina.value = idOfi;
        codigoOficinaQueryPendiente.value = null;
      } else {
        codigoOficinaQueryPendiente.value = rawOficina.trim().toUpperCase();
      }
    } else if (rawTipo !== undefined && rawTipo !== null && rawTipo !== '') {
      // Si viene desde Tipo Departamentos sin oficina explícita (ej. Área Usuaria), mostrar todas las oficinas
      filtroOficina.value = 'TODAS';
      codigoOficinaQueryPendiente.value = null;
      oficinaForzadaPorTipo.value = false;
    }

    const rawQ = Array.isArray(route.query.q) ? route.query.q[0] : route.query.q;
    if (typeof rawQ === 'string' && rawQ.trim().length > 0) {
      busqueda.value = rawQ.trim();
    }

    sincronizarReglasFiltros();
  }

  aplicarQueryFiltros();

  watch(
    () => [route.query.tipo, route.query.oficina, route.query.q],
    () => {
      aplicarQueryFiltros();
    },
  );

  watch(filtroOficina, () => {
    if (tipoFiltroBloqueadoPorOficina.value) {
      if (tipoAreaUsuaria.value) {
        filtroTipo.value = tipoAreaUsuaria.value.id;
      }
      tipoForzadoPorOficina.value = true;
      oficinaForzadaPorTipo.value = false;
    } else if (tipoForzadoPorOficina.value) {
      filtroTipo.value = 'TODOS';
      tipoForzadoPorOficina.value = false;
    }
  });

  watch(filtroTipo, () => {
    if (oficinaFiltroBloqueadaPorTipo.value) {
      if (oficinaCentral.value) {
        filtroOficina.value = oficinaCentral.value.id;
      }
      oficinaForzadaPorTipo.value = true;
      tipoForzadoPorOficina.value = false;
    } else if (oficinaForzadaPorTipo.value) {
      filtroOficina.value = 'TODAS';
      oficinaForzadaPorTipo.value = false;
    }
  });

  watch(
    () => [
      oficinasStore.oficinas.length,
      tipoDepartamentosStore.tiposDepartamento.length,
      codigoOficinaPrincipal.value,
    ],
    () => {
      sincronizarReglasFiltros();
    },
  );

  const paginacion = ref<NonNullable<QTableProps['pagination']>>({
    sortBy: null,
    descending: false,
    page: 1,
    rowsPerPage: 5,
  });

  const filasPorPagina = computed({
    get: () => paginacion.value.rowsPerPage ?? 5,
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
  const departamentoEditando = ref<Department | null>(null);

  const cargando = computed(() => store.cargando);
  const tiposDepartamento = computed<TipoDepartamentoItem[]>(
    () => tipoDepartamentosStore.tiposDepartamento,
  );
  const oficinas = computed<Oficina[]>(() => oficinasStore.oficinas);

  // 🛡️ [FASE 3 - UI COMBOS] Tipos ordenados A-Z preservando "Todos los tipos" arriba
  const opcionesFiltroTipo = computed<OpcionFiltroTipo[]>(() => [
    { valor: 'TODOS', etiqueta: 'Todos los tipos' },
    ...ordenarPorTexto(
      tipoDepartamentosStore.tiposDepartamento.map((t) => ({
        valor: t.id,
        etiqueta: t.nombre,
      })),
      (op) => op.etiqueta,
    ),
  ]);

  // Oficinas ordenadas A-Z preservando "Todas las oficinas" arriba con filtrado por texto
  const opcionesFiltroOficinaBase = computed<OpcionFiltroOficina[]>(() => [
    { valor: 'TODAS', etiqueta: 'Todas las oficinas' },
    ...ordenarPorTexto(
      oficinasStore.oficinas.map((o) => ({
        valor: o.id,
        etiqueta: `${o.codigo} — ${o.nombre}`,
      })),
      (op) => op.etiqueta,
    ),
  ]);

  const opcionesFiltroOficina = computed<OpcionFiltroOficina[]>(() => {
    const q = normalizarTextoFiltro(textoFiltroOficina.value);
    if (!q) return opcionesFiltroOficinaBase.value;
    return opcionesFiltroOficinaBase.value.filter(
      (op) => op.valor === 'TODAS' || normalizarTextoFiltro(op.etiqueta).includes(q),
    );
  });

  function filtrarOpcionesOficina(val: string, update: (fn: () => void) => void): void {
    update(() => {
      textoFiltroOficina.value = val;
    });
  }

  const tipoFiltroActivo = computed<TipoDepartamentoItem | null>(() => {
    if (filtroTipo.value === 'TODOS') return null;
    return tipoDepartamentosStore.tiposDepartamento.find((t) => t.id === filtroTipo.value) ?? null;
  });

  function obtenerDescripcionTipo(idTipo: number): string {
    return tipoDepartamentosStore.tiposDepartamento.find((t) => t.id === idTipo)?.descripcion ?? '';
  }

  function filtrarPorTipo(idTipo: number | 'TODOS'): void {
    filtroTipo.value = idTipo;
    if (idTipo === 'TODOS') {
      if (oficinaForzadaPorTipo.value || route.query.oficina) {
        filtroOficina.value = 'TODAS';
        oficinaForzadaPorTipo.value = false;
      }
      if (route.query.tipo || route.query.oficina || route.query.q) {
        busqueda.value = '';
        void router.replace({ path: '/admin/departamentos' });
      }
    }
  }

  function irATipoDepartamentos(): void {
    void router.push('/admin/tipo-departamentos');
  }

  const departamentosFiltrados = computed(() => {
    const q = normalizarTextoFiltro(busqueda.value ?? '');
    return store.departments.filter((d) => {
      const matchEstado =
        filtroEstado.value === 'Todos' || d.estado === (filtroEstado.value as EstadoDepartamento);

      const matchTipo =
        filtroTipo.value === 'TODOS' || d.id_tipo_departamento === filtroTipo.value;

      const matchOficina =
        filtroOficina.value === 'TODAS' || d.id_oficina === filtroOficina.value;

      const matchBusqueda =
        !q ||
        [
          d.codigo,
          d.nombre,
          d.responsable ?? '',
          d.telefono,
          d.ubicacion,
          d.tipo_departamento,
          d.codigo_oficina,
          d.oficina,
        ].some((txt) => normalizarTextoFiltro(txt).includes(q));

      return matchEstado && matchTipo && matchOficina && matchBusqueda;
    });
  });

  const totalPaginas = computed(() =>
    Math.max(1, Math.ceil(departamentosFiltrados.value.length / filasPorPagina.value)),
  );

  const textoMostrando = computed(() => {
    const total = departamentosFiltrados.value.length;
    if (total === 0) return 'Mostrando 0 de 0 departamentos';
    const inicio = (paginaActual.value - 1) * filasPorPagina.value + 1;
    const fin = Math.min(paginaActual.value * filasPorPagina.value, total);
    return `Mostrando ${inicio}–${fin} de ${total} departamentos`;
  });

  watch([busqueda, filtroTipo, filtroOficina, filtroEstado], () => {
    paginaActual.value = 1;
  });

  watch(totalPaginas, (nuevoMax) => {
    if (paginaActual.value > nuevoMax) {
      paginaActual.value = nuevoMax;
    }
  });

  onMounted(async () => {
    try {
      await Promise.all([
        store.cargarDepartamentos(),
        tipoDepartamentosStore.cargarTiposDepartamento(),
        oficinasStore.cargarOficinas(),
        configuracionesStore.cargarOperativas(),
      ]);
      sincronizarReglasFiltros();
    } catch (err) {
      $q.notify({
        type: 'negative',
        message: err instanceof Error ? err.message : 'No fue posible cargar los departamentos.',
        timeout: 3000,
      });
    }
  });

  function abrirModalCrear(): void {
    departamentoEditando.value = null;
    errorFormulario.value = null;
    modalAbierto.value = true;
  }

  function abrirModalEditar(depto: Department): void {
    departamentoEditando.value = { ...depto };
    errorFormulario.value = null;
    modalAbierto.value = true;
  }

  async function guardarDepartamento(payload: DepartmentFormPayload): Promise<boolean> {
    if (guardando.value) return false;
    guardando.value = true;
    errorFormulario.value = null;

    try {
      if (departamentoEditando.value) {
        await store.actualizarDepartamento(departamentoEditando.value.id, payload);
        $q.notify({ type: 'positive', message: 'Departamento actualizado con éxito.', timeout: 2500 });
      } else {
        await store.agregarDepartamento(payload);
        $q.notify({ type: 'positive', message: 'Departamento creado con éxito.', timeout: 2500 });
      }
      modalAbierto.value = false;
      return true;
    } catch (err) {
      errorFormulario.value =
        err instanceof Error ? err.message : 'Error inesperado al guardar el departamento.';
      return false;
    } finally {
      guardando.value = false;
    }
  }

  async function alternarEstado(depto: Department): Promise<void> {
    const confirmado = await solicitarConfirmacion(
      opcionesCambioEstado('el departamento', `${depto.codigo} — ${depto.nombre}`, depto.is_activo),
    );
    if (!confirmado) return;

    try {
      const res = await store.alternarEstado(depto.id);
      $q.notify({
        type: 'info',
        message: `Departamento ${depto.codigo} ahora está ${res.estado}.`,
        timeout: 2000,
      });
    } catch (err) {
      $q.notify({
        type: 'negative',
        message: err instanceof Error ? err.message : 'No se pudo cambiar el estado.',
        timeout: 2500,
      });
    }
  }

  return {
    cargando,
    tiposDepartamento,
    oficinas,
    codigoOficinaPrincipal,
    opcionesFiltroTipo,
    opcionesFiltroOficina,
    filtrarOpcionesOficina,
    tipoFiltroActivo,
    obtenerDescripcionTipo,
    filtrarPorTipo,
    irATipoDepartamentos,
    busqueda,
    filtroTipo,
    filtroOficina,
    filtroEstado,
    tipoFiltroBloqueadoPorOficina,
    oficinaFiltroBloqueadaPorTipo,
    paginacion,
    filasPorPagina,
    paginaActual,
    totalPaginas,
    departamentosFiltrados,
    textoMostrando,
    modalAbierto,
    guardando,
    errorFormulario,
    departamentoEditando,
    confirmacionAbierta,
    confirmacionOpciones,
    responderConfirmacion,
    abrirModalCrear,
    abrirModalEditar,
    guardarDepartamento,
    alternarEstado,
  };
}
