import { useState } from 'react'
import { ThemeToggle } from '@/components/theme-toggle'

export default function App() {
  const [reply, setReply] = useState<string>()
  const { electron, chrome, node } = window.api.versions

  return (
    <main className="relative flex min-h-screen flex-col items-center gap-3 p-12">
      <ThemeToggle className="absolute top-4 right-4" />
      <h1 className="text-3xl font-semibold tracking-tight">MVP Vagas</h1>
      <p>Electron + React + TypeScript + Tailwind funcionando</p>
      <button
        className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
        onClick={async () => setReply(await window.api.ping())}
      >
        Testar IPC
      </button>
      {reply && <p>Resposta do processo main: {reply}</p>}
      <small className="text-muted-foreground">
        Electron {electron} · Chrome {chrome} · Node {node}
      </small>
    </main>
  )
}
