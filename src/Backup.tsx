import { useRef, useState } from 'react'
import { levels, type Save } from './game.ts'
import { download, readSave } from './save.ts'
import { Pixel } from './Pixel'

export function Backup({ save, onLoad, back }: { save: Save, onLoad: (s: Save) => void, back: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<Save>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)

  async function select(file: File) {
    setError(false)
    setBusy(true)
    try {
      setPreview(await readSave(file))
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return <div className="backup">
    <h3>{preview ? 'Partie à charger' : 'Partie en cours'}</h3>
    <Summary save={preview ?? save}/>
    {preview ?
      <>
        <p>Charger ce fichier remplacera ta partie sur cet appareil. Tu peux d’abord télécharger la partie actuelle.</p>
        <button className="text-button" onClick={() => download(save)}>Télécharger la partie actuelle</button>
        <button className="next chunky" onClick={() => onLoad(preview)}>Charger cette partie</button>
        <button className="text-button" onClick={() => setPreview(undefined)}>Annuler</button>
      </> :
      <>
        <p>Garde une copie sur ton appareil ou reprends ta partie sur un autre navigateur.</p>
        <button className="file-button" onClick={() => download(save)}>
          <Pixel name="download"/> Télécharger ma partie
        </button>
        <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Fichier de sauvegarde"
          onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void select(file)
          }}/>
        <button className="file-button" disabled={busy} onClick={() => input.current?.click()}>
          <Pixel name="upload"/> Charger un fichier
        </button>
        {error && <p className="error" role="alert">Fichier illisible ou incompatible. Choisis une sauvegarde Pokémath au format JSON. Ta partie est intacte.</p>}
        <button className="text-button" onClick={back}>Retour aux réglages</button>
      </>}
  </div>
}

function Summary({ save }: { save: Save }) {
  return <div className="summary">
    {levels[save.grade].title} · Tour {save.turn + 1} · {save.friends.length} Pokémon
    <span><Pixel name="star" size={21}/>{save.stars}</span>
  </div>
}
