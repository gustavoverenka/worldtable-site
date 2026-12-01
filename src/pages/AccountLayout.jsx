import { useEffect, useRef } from 'react'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import './Account.css'

export function AccountLayout({ title, icon = 'user', intro, children }) {
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [title])
  return (
    <Page title={title} className="account-page container">
      <section className="account-panel glass glass--2 grain" aria-labelledby="account-heading">
        <div className="account-mark glass glass--sunken"><Icon name={icon} size={26} /></div>
        <h1 id="account-heading" ref={heading} tabIndex={-1}>{title}</h1>
        {intro && <p className="account-intro">{intro}</p>}
        {children}
      </section>
    </Page>
  )
}
