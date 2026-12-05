import {useId, useRef, useState} from 'react'

export function DemoPlayer() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)
  const titleId = useId()

  function open() {
    dialog.current?.showModal()
    setPlaying(true)
  }

  return <>
    <button type="button" className="demo-trigger" aria-haspopup="dialog" onClick={open}>
      <span className="demo-play" aria-hidden="true">▶</span> Watch demo <small>40s</small>
    </button>
    <dialog ref={dialog} className="demo-dialog" aria-labelledby={titleId}
      onClose={() => setPlaying(false)}
      onClick={event => { if (event.target === dialog.current) dialog.current?.close() }}>
      <div className="demo-frame">
        <header>
          <h2 id={titleId}>Invoq product demo</h2>
          <form method="dialog"><button type="submit">Close</button></form>
        </header>
        {playing && <video src="/media/invoq-demo.mp4" aria-label="Invoq product walkthrough" controls autoPlay playsInline>
          <track kind="captions" src="/media/invoq-demo.en.vtt" srcLang="en" label="English" />
        </video>}
      </div>
    </dialog>
  </>
}
