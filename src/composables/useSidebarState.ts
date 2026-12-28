import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRoute } from 'vue-router';

const DESKTOP_MIN_WIDTH = 1024;
const SIDEBAR_MINI_STORAGE_KEY = 'helpdesk-ti.sidebar-mini';

function leerPreferenciaMini(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_MINI_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function guardarPreferenciaMini(valor: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SIDEBAR_MINI_STORAGE_KEY, valor ? 'true' : 'false');
  } catch {
    // Ignorar errores de almacenamiento (modo privado o cuota excedida)
  }
}

function esElementoEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (target.isContentEditable || target.getAttribute('contenteditable') === 'true') {
    return true;
  }
  return target.closest('input, textarea, select, [contenteditable="true"]') !== null;
}

function hayDialogoAbierto(): boolean {
  if (typeof document === 'undefined') return false;
  return document.querySelector('.q-dialog') !== null;
}

export function useSidebarState() {
  const $q = useQuasar();
  const route = useRoute();

  const isDesktop = computed<boolean>(() => $q.screen.width >= DESKTOP_MIN_WIDTH);
  const isMini = ref<boolean>(leerPreferenciaMini());
  const isMiniEffective = computed<boolean>(() => isDesktop.value && isMini.value);
  const drawerOpen = ref<boolean>(isDesktop.value);

  watch(isDesktop, (ahoraEsDesktop) => {
    if (ahoraEsDesktop) {
      isMini.value = leerPreferenciaMini();
      drawerOpen.value = true;
    } else {
      drawerOpen.value = false;
    }
  });

  watch(
    () => route.fullPath,
    () => {
      if (!isDesktop.value && drawerOpen.value) {
        drawerOpen.value = false;
      }
    },
  );

  function establecerDrawerAbierto(valor: boolean): void {
    if (isDesktop.value) {
      drawerOpen.value = true;
      return;
    }
    drawerOpen.value = valor;
  }

  function alternarMenu(): void {
    if (isDesktop.value) {
      const siguiente = !isMini.value;
      isMini.value = siguiente;
      guardarPreferenciaMini(siguiente);
    } else {
      drawerOpen.value = !drawerOpen.value;
    }
  }

  function alPresionarTecla(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.altKey || event.shiftKey) return;
    if (event.key.toLowerCase() !== 'b') return;
    if (esElementoEditable(event.target) || esElementoEditable(document.activeElement)) return;
    if (hayDialogoAbierto()) return;

    event.preventDefault();
    alternarMenu();
  }

  onMounted(() => {
    window.addEventListener('keydown', alPresionarTecla);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', alPresionarTecla);
  });

  return {
    isDesktop,
    isMini,
    isMiniEffective,
    drawerOpen,
    establecerDrawerAbierto,
    alternarMenu,
  };
}
