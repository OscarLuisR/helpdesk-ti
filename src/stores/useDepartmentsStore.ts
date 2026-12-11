import { defineStore } from 'pinia';
import { api } from '@/services/api';
import type { RespuestaApi } from '@/models/auth';
import { extraerMensajeErrorApi } from '@/stores/useRolesStore';

export type EstadoDepartamento = 'Activo' | 'Inactivo';

// 🛡️ [FASE 2 - REGLA OPERATIVA TI] Tipos de departamento pertenecientes al área de TI (1 = Gerencia TI, 2 = Sub-Gerencia TI)
export const TIPOS_DEPARTAMENTO_TI_PERMITIDOS: ReadonlySet<number> = new Set([1, 2]);

function normalizarClaveEstructura(valor: string | null | undefined): string {
  return (valor ?? '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function esOficinaCentral(
  oficina: { codigo: string } | null | undefined,
  codigoOficinaPrincipal: string | null | undefined,
): boolean {
  const codigoPrincipal = normalizarClaveEstructura(codigoOficinaPrincipal);
  if (!codigoPrincipal) return false;
  return normalizarClaveEstructura(oficina?.codigo) === codigoPrincipal;
}

export function esTipoDepartamentoTINombre(nombreTipo: string | null | undefined): boolean {
  const clave = normalizarClaveEstructura(nombreTipo);
  return clave === 'GERENCIA TI' || clave === 'SUB-GERENCIA TI' || clave === 'SUBGERENCIA TI';
}

export function esTipoAreaUsuariaNombre(nombreTipo: string | null | undefined): boolean {
  return normalizarClaveEstructura(nombreTipo) === 'AREA USUARIA';
}

export function esDepartamentoTI(departamento: Pick<Department, 'id_tipo_departamento'>): boolean {
  return TIPOS_DEPARTAMENTO_TI_PERMITIDOS.has(departamento.id_tipo_departamento);
}

// Solo Sub-Gerencias TI operativas (tipo 2) atienden tickets; excluye Gerencia TI (tipo 1)
export function esDepartamentoOperativoTI(departamento: Pick<Department, 'id_tipo_departamento'>): boolean {
  return departamento.id_tipo_departamento === 2;
}

export interface DepartamentoApi {
  id: number;
  codigo: string;
  nombre: string;
  responsable: string | null;
  telefono: string;
  ubicacion: string;
  id_tipo_departamento: number;
  tipo_departamento?: string;
  id_oficina: number;
  codigo_oficina?: string;
  oficina?: string;
  is_activo: boolean;
}

export interface Department {
  id: number;
  codigo: string;
  nombre: string;
  responsable: string | null;
  telefono: string;
  ubicacion: string;
  id_tipo_departamento: number;
  tipo_departamento: string;
  id_oficina: number;
  codigo_oficina: string;
  oficina: string;
  is_activo: boolean;
  estado: EstadoDepartamento;
}

export interface DepartmentFormPayload {
  codigo: string;
  nombre: string;
  responsable: string | null;
  telefono: string;
  ubicacion: string;
  id_tipo_departamento: number;
  id_oficina: number;
  estado?: EstadoDepartamento;
}

function mapearDepartamento(item: DepartamentoApi): Department {
  return {
    id: Number(item.id),
    codigo: item.codigo.trim().toUpperCase(),
    nombre: item.nombre.trim(),
    responsable: item.responsable ? item.responsable.trim() : null,
    telefono: item.telefono.trim(),
    ubicacion: (item.ubicacion ?? '').trim(),
    id_tipo_departamento: Number(item.id_tipo_departamento),
    tipo_departamento: (item.tipo_departamento ?? 'SIN TIPO').trim(),
    id_oficina: Number(item.id_oficina),
    codigo_oficina: (item.codigo_oficina ?? '').trim().toUpperCase(),
    oficina: (item.oficina ?? 'SIN OFICINA').trim(),
    is_activo: Boolean(item.is_activo),
    estado: item.is_activo ? 'Activo' : 'Inactivo',
  };
}

const TTL_CACHE_DEPARTAMENTOS_MS = 5 * 60 * 1000; // 5 min en memoria (respaldado por Redis en Backend)
let promesaDepartamentosEnVuelo: Promise<void> | null = null;

export const useDepartmentsStore = defineStore('departments', {
  state: () => ({
    departments: [] as Department[],
    cargando: false,
    ultimaCargaMs: 0,
  }),

  getters: {
    departamentosActivos: (state): Department[] => state.departments.filter((d) => d.is_activo),
    nombresDepartamentosActivos: (state): string[] =>
      state.departments.filter((d) => d.is_activo).map((d) => d.nombre),
  },

  actions: {
    async cargarDepartamentos(forzar = false): Promise<void> {
      const cacheVigente =
        !forzar &&
        this.departments.length > 0 &&
        Date.now() - this.ultimaCargaMs < TTL_CACHE_DEPARTAMENTOS_MS;

      if (cacheVigente) {
        return;
      }

      if (promesaDepartamentosEnVuelo && !forzar) {
        return promesaDepartamentosEnVuelo;
      }

      const tarea = (async () => {
        this.cargando = true;
        try {
          const { data } = await api.get<RespuestaApi<DepartamentoApi[]>>('/departamentos');
          const lista = Array.isArray(data.data) ? data.data : [];
          this.departments = lista.map(mapearDepartamento);
          this.ultimaCargaMs = Date.now();
        } catch (err: unknown) {
          throw new Error(
            extraerMensajeErrorApi(err, 'No fue posible cargar el listado de departamentos.'),
            { cause: err },
          );
        } finally {
          this.cargando = false;
          promesaDepartamentosEnVuelo = null;
        }
      })();

      promesaDepartamentosEnVuelo = tarea;
      return tarea;
    },

    async obtenerDepartamentosPorOficina(
      idOficina: number,
      soloActivos = true,
    ): Promise<Department[]> {
      if (
        this.departments.length > 0 &&
        Date.now() - this.ultimaCargaMs < TTL_CACHE_DEPARTAMENTOS_MS
      ) {
        return this.departments.filter(
          (d) =>
            Number(d.id_oficina) === Number(idOficina) && (!soloActivos || Boolean(d.is_activo)),
        );
      }

      try {
        const { data } = await api.get<RespuestaApi<DepartamentoApi[]>>('/departamentos', {
          params: {
            id_oficina: idOficina,
            ...(soloActivos ? { solo_activos: true } : {}),
          },
        });
        const lista = Array.isArray(data.data) ? data.data : [];
        return lista.map(mapearDepartamento);
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(
            err,
            'No fue posible cargar los departamentos de la oficina seleccionada.',
          ),
          { cause: err },
        );
      }
    },

    async agregarDepartamento(payload: DepartmentFormPayload): Promise<void> {
      try {
        const body: Record<string, unknown> = {
          codigo: payload.codigo.trim().toUpperCase(),
          nombre: payload.nombre.trim(),
          telefono: payload.telefono.trim(),
          ubicacion: payload.ubicacion.trim(),
          id_tipo_departamento: Number(payload.id_tipo_departamento),
          id_oficina: Number(payload.id_oficina),
        };

        if (payload.responsable && payload.responsable.trim().length > 0) {
          body.responsable = payload.responsable.trim();
        }

        await api.post<RespuestaApi<null>>('/departamentos', body);
        await this.cargarDepartamentos(true);
      } catch (err: unknown) {
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible crear el departamento.'), {
          cause: err,
        });
      }
    },

    async actualizarDepartamento(id: number, payload: DepartmentFormPayload): Promise<void> {
      try {
        const body: Record<string, unknown> = {
          codigo: payload.codigo.trim().toUpperCase(),
          nombre: payload.nombre.trim(),
          responsable:
            payload.responsable && payload.responsable.trim().length > 0
              ? payload.responsable.trim()
              : null,
          telefono: payload.telefono.trim(),
          ubicacion: payload.ubicacion.trim(),
          id_tipo_departamento: Number(payload.id_tipo_departamento),
          id_oficina: Number(payload.id_oficina),
        };

        if (payload.estado !== undefined) {
          body.is_activo = payload.estado === 'Activo';
        }

        await api.patch<RespuestaApi<null>>(`/departamentos/${id}`, body);
        await this.cargarDepartamentos(true);
      } catch (err: unknown) {
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible actualizar el departamento.'), {
          cause: err,
        });
      }
    },

    async alternarEstado(id: number): Promise<Department> {
      const depto = this.departments.find((d) => d.id === id);
      if (!depto) {
        throw new Error('No se encontró el departamento.');
      }

      const nuevoIsActivo = !depto.is_activo;
      try {
        await api.patch<RespuestaApi<null>>(`/departamentos/${id}`, {
          is_activo: nuevoIsActivo,
        });
        await this.cargarDepartamentos(true);
        const actualizado = this.departments.find((d) => d.id === id);
        return (
          actualizado ?? {
            ...depto,
            is_activo: nuevoIsActivo,
            estado: nuevoIsActivo ? 'Activo' : 'Inactivo',
          }
        );
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cambiar el estado del departamento.'),
          { cause: err },
        );
      }
    },
  },
});
