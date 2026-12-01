import { PixelIcon } from './PixelIcon'

export function Logo({ size = 18 }) {
  return (
    <span className="logo">
      <span className="logo__mark">
        <PixelIcon name="logo" size={size} />
      </span>
      <span className="logo__word">Worldtable</span>
    </span>
  )
}
