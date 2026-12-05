import type { DimensionCode } from '../types'

// Libellés d'affichage des quatre dimensions (le calcul, lui, est fait par l'API en Python).
export const DIMENSIONS: Record<DimensionCode, { label: string; short: string; description: string }> = {
  stress: { label: 'Stress académique', short: 'Stress', description: 'Pression ressentie face aux examens, aux notes et à la charge de travail.' },
  procrastination: { label: 'Procrastination', short: 'Procrastination', description: 'Tendance à repousser le travail malgré l’intention de le faire.' },
  motivation: { label: 'Motivation', short: 'Motivation', description: 'Envie et raisons de s’investir dans ses études.' },
  organisation: { label: 'Organisation et gestion du temps', short: 'Organisation', description: 'Capacité à planifier, prioriser et tenir un rythme de travail.' },
}
