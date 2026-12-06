import { useState } from 'react'

export default function App() {
  const [reply, setReply] = useState<string>()
  const { electron, chrome, node } = window.api.versions

  return (
    <main className="app">
      <h1>MVP Vagas</h1>
      <p>Electron + React + TypeScript funcionando 🚀</p>
      <button onClick={async () => setReply(await window.api.ping())}>Testar IPC</button>
      {reply && <p>Resposta do processo main: {reply}</p>}
      <small>
        Electron {electron} · Chrome {chrome} · Node {node}
      </small>
    </main>
  )
}
