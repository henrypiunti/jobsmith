// Guia de boas-vindas: se a pessoa já o viu, salvo no próprio app (localStorage).
// Na primeira vez que o app abre, o guia aparece sozinho; depois, só pelo botão de ajuda.

const STORAGE_KEY = 'jobsmith:onboarding'

export async function onboardingVisto(): Promise<boolean> {
  return localStorage.getItem(STORAGE_KEY) === 'visto'
}

export async function marcarOnboardingVisto(): Promise<void> {
  localStorage.setItem(STORAGE_KEY, 'visto')
}
