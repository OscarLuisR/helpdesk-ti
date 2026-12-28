<template>
  <div class="login-left">
    <div class="diamond-grid" aria-hidden="true">
      <span class="tile tile--1" />
      <span class="tile tile--2" />
      <span class="tile tile--3" />
      <span class="tile tile--4" />
    </div>

    <div class="brand-content">
      <AppLogo :size="72" class="iso-logo" />

      <span class="brand-pill">HELPDESK TI · IPOSTEL</span>

      <h2>Gestión centralizada de soporte e incidencias tecnológicas</h2>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppLogo from '@/components/common/AppLogo.vue';
</script>

<style scoped lang="scss">
.login-left {
  position: relative;
  overflow: hidden;
  background: radial-gradient(circle at 75% 40%, #152821 0%, #0D1512 58%, #0A0D0C 100%);
  color: #EDF2EF;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 48px;
}

.diamond-grid {
  position: absolute;
  inset: 0;
  background-image:
    repeating-linear-gradient(
      45deg,
      rgba(132, 188, 165, 0.06) 0,
      rgba(132, 188, 165, 0.06) 1px,
      transparent 1px,
      transparent 68px
    ),
    repeating-linear-gradient(
      -45deg,
      rgba(132, 188, 165, 0.06) 0,
      rgba(132, 188, 165, 0.06) 1px,
      transparent 1px,
      transparent 68px
    );
  pointer-events: none;
}

.tile {
  position: absolute;
  width: 67px;
  height: 67px;
  transform: rotate(45deg);
  background: linear-gradient(135deg, rgba(132, 188, 165, 0.16), rgba(6, 95, 70, 0.05));
  border: 1px solid rgba(132, 188, 165, 0.16);

  &--1 { top: 11%; left: 16%; }
  &--2 { top: 26%; left: 5%; opacity: 0.7; }
  &--3 { top: 58%; left: 2%; opacity: 0.55; }
  &--4 { bottom: 9%; left: 11%; opacity: 0.85; }
}

.brand-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;

  h2 {
    max-width: 460px;
    font-size: 1.95rem;
    font-weight: 600;
    letter-spacing: -0.025em;
    line-height: 1.28;
    color: #edf2ef;
    margin: 0;
    text-wrap: balance;
  }
}

.brand-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  background: rgba(132, 188, 165, 0.12);
  border: 1px solid rgba(132, 188, 165, 0.24);
  color: #98CBB5;
  margin-bottom: 16px;
}

.iso-logo {
  width: 72px;
  height: 72px;
  margin-bottom: 20px;
}
</style>
