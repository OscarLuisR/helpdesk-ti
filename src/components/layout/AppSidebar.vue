<template>
  <q-drawer
    v-model="drawerModel"
    :breakpoint="1023"
    :behavior="isDesktop ? 'desktop' : 'mobile'"
    :width="248"
    :mini-width="68"
    :mini="isMiniEffective"
    class="app-sidebar"
    :class="{
      'app-sidebar--mini': isMiniEffective,
      'app-sidebar--overlay': !isDesktop,
    }"
  >
    <div
      class="sidebar-shell column full-height no-wrap"
      :class="{ 'sidebar-shell--mini': isMiniEffective }"
    >
      <!-- Marca superior encastrada -->
      <div
        class="sidebar-brand row items-center no-wrap"
        :class="isMiniEffective ? 'justify-center' : 'justify-between'"
      >
        <div
          class="sidebar-brand__identity row items-center no-wrap min-w-0"
          :class="{ 'justify-center': isMiniEffective }"
        >
          <AppLogo :size="30" class="brand-logo" />
          <div v-if="!isMiniEffective" class="brand-text column min-w-0">
            <span class="brand-title ellipsis">HelpDesk TI</span>
            <span class="brand-caption ellipsis">IPOSTEL</span>
          </div>
        </div>

        <q-btn
          v-if="!isDesktop"
          flat
          unelevated
          no-caps
          round
          dense
          icon="close"
          size="sm"
          aria-label="Cerrar menú"
          class="sidebar-close-btn"
          @click="emit('update:abierto', false)"
        />
      </div>

      <!-- Navegación -->
      <q-list class="sidebar-nav col">
        <template v-for="(item, index) in itemsMenu" :key="item.id">
          <q-item-label
            v-if="item.seccion && authStore.role === 'MESA_TECNICA' && !isMiniEffective"
            header
            class="nav-section-label q-px-sm q-pt-md q-pb-xs"
          >
            {{ item.seccion }}
          </q-item-label>
          <div
            v-else-if="
              item.seccion && authStore.role === 'MESA_TECNICA' && isMiniEffective && index > 0
            "
            class="nav-section-divider"
            aria-hidden="true"
          />

          <q-item
            clickable
            :ripple="false"
            :active="esRutaActiva(item.ruta)"
            active-class="nav-item--active"
            :aria-label="isMiniEffective ? item.titulo : undefined"
            class="nav-item"
            @click="alHacerClicItem(item)"
          >
            <q-item-section avatar class="nav-item__icon">
              <q-icon :name="resolverIconoMenu(item.icono)" size="18px" />
            </q-item-section>
            <q-item-section v-if="!isMiniEffective" class="nav-item__label">
              {{ item.titulo }}
            </q-item-section>
            <q-tooltip
              :disable="!isMiniEffective"
              anchor="center right"
              self="center left"
              :offset="[10, 0]"
            >
              {{ item.titulo }}
            </q-tooltip>
          </q-item>
        </template>
      </q-list>

      <!-- Pie del menú: únicamente cierre de sesión -->
      <div class="sidebar-footer">
        <q-btn
          flat
          unelevated
          no-caps
          :ripple="false"
          :align="isMiniEffective ? 'center' : 'left'"
          :aria-label="isMiniEffective ? 'Cerrar sesión' : undefined"
          class="sidebar-logout-btn"
          :class="{ 'sidebar-logout-btn--mini': isMiniEffective }"
          @click="alCerrarSesion"
        >
          <span class="sidebar-logout-btn__icon">
            <q-icon name="logout" size="18px" />
          </span>
          <span v-if="!isMiniEffective" class="sidebar-logout-btn__label">Cerrar sesión</span>
          <q-tooltip
            :disable="!isMiniEffective"
            anchor="center right"
            self="center left"
            :offset="[10, 0]"
          >
            Cerrar sesión
          </q-tooltip>
        </q-btn>
      </div>
    </div>
  </q-drawer>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { symOutlinedMonitoring } from '@quasar/extras/material-symbols-outlined';
import AppLogo from '@/components/common/AppLogo.vue';
import { useNavigation, type MenuItem } from '@/composables/useNavigation';

function resolverIconoMenu(icono: string): string {
  return icono === 'monitoring' ? symOutlinedMonitoring : icono;
}

const props = defineProps<{
  abierto: boolean;
  isDesktop: boolean;
  isMiniEffective: boolean;
}>();

const emit = defineEmits<{
  'update:abierto': [valor: boolean];
  cerrarSesion: [];
}>();

const drawerModel = computed<boolean>({
  get: () => props.abierto,
  set: (valor: boolean) => emit('update:abierto', valor),
});

const { authStore, itemsMenu, esRutaActiva, irARuta } = useNavigation();

function alHacerClicItem(item: MenuItem): void {
  void irARuta(item);
  if (!props.isDesktop) {
    emit('update:abierto', false);
  }
}

function alCerrarSesion(): void {
  if (!props.isDesktop) {
    emit('update:abierto', false);
  }
  emit('cerrarSesion');
}
</script>

<style scoped lang="scss">
:deep(.q-drawer),
.app-sidebar {
  background: var(--shell-outer-bg) !important;
  color: var(--sidebar-text);
  border-right: none !important;
}

:deep(.q-drawer.app-sidebar--overlay),
.app-sidebar--overlay {
  border-right: 1px solid var(--border-subtle) !important;
}

:deep(.q-drawer__content) {
  height: 100%;
  overflow: hidden !important;
}

.sidebar-shell {
  height: 100%;
  overflow: hidden;
  padding: 8px;
}

.sidebar-brand {
  flex-shrink: 0;
  min-height: 52px;
  padding: 8px;
  gap: 8px;
  overflow: hidden;
}

.sidebar-brand__identity {
  gap: 10px;
  overflow: hidden;
}

.brand-logo {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
}

.brand-text {
  white-space: nowrap;
  overflow: hidden;
}

.brand-title {
  color: var(--text-primary);
  font-size: 0.94rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.brand-caption {
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--text-muted);
}

.sidebar-close-btn {
  color: var(--text-muted);
  flex-shrink: 0;

  &:hover {
    color: var(--text-primary);
    background: var(--surface-card);
  }
}

.sidebar-nav {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px 4px 4px;
  scrollbar-width: thin;
}

.nav-section-label {
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
  opacity: 0.8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-section-divider {
  height: 1px;
  margin: 8px 8px;
  background: var(--border-subtle);
}

.nav-item {
  position: relative;
  border-radius: 8px;
  border: 1px solid transparent;
  color: var(--sidebar-text);
  min-height: 38px;
  padding: 0 10px;
  margin-bottom: 3px;
  overflow: hidden;
  transition:
    background-color var(--transition-ui),
    border-color var(--transition-ui),
    color var(--transition-ui);

  &:hover:not(.nav-item--active) {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  &__icon {
    min-width: 28px;
    padding-right: 8px;
    color: inherit;
  }

  &__label {
    font-size: 0.84rem;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.nav-item--active {
  background: var(--surface-card) !important;
  border-color: var(--border-subtle);
  color: var(--sidebar-text-active) !important;
  box-shadow: none !important;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 7px;
    bottom: 7px;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: var(--brand-ink);
  }

  .nav-item__icon {
    color: var(--brand-ink);
  }

  .nav-item__label {
    font-weight: 600;
  }
}

.sidebar-footer {
  flex-shrink: 0;
  border-top: 1px solid var(--border-subtle);
  padding: 8px 4px 0;
}

.sidebar-logout-btn {
  width: 100%;
  min-height: 38px;
  padding: 0 10px;
  border-radius: 8px !important;
  border: 1px solid transparent;
  color: var(--sidebar-text);
  font-size: 0.84rem;
  font-weight: 500;
  overflow: hidden;

  :deep(.q-btn__content) {
    flex-wrap: nowrap;
    width: 100%;
  }

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: flex-start;
    min-width: 28px;
    padding-right: 8px;
    flex-shrink: 0;
  }

  &__label {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &:hover {
    color: var(--danger);
    background: var(--danger-soft);
  }

  &--mini {
    width: 44px;
    height: 38px;
    min-width: 44px;
    margin: 0 auto;
    padding: 0;
    display: flex;

    :deep(.q-btn__content) {
      justify-content: center;
    }

    .sidebar-logout-btn__icon {
      min-width: 0;
      padding-right: 0;
      justify-content: center;
    }
  }
}

.sidebar-shell--mini {
  .sidebar-brand {
    padding-left: 0;
    padding-right: 0;
  }

  .sidebar-nav {
    padding-left: 4px;
    padding-right: 4px;
  }

  .nav-item {
    justify-content: center;
    padding: 0;
  }

  .nav-item__icon {
    min-width: 0;
    padding-right: 0;
    align-items: center;
    justify-content: center;
  }

  .sidebar-footer {
    padding-left: 0;
    padding-right: 0;
  }
}
</style>
