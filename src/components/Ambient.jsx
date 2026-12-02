import './Ambient.css'

export function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient__light ambient__light--a" />
      <div className="ambient__light ambient__light--b" />
      <div className="ambient__light ambient__light--c" />
      <div className="ambient__grid" />
    </div>
  )
}