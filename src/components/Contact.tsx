const CONTACTS = [
  { label: 'Email', value: 'thuanykamers@hotmail.com', href: 'mailto:thuanykamers@hotmail.com' },
  { label: 'LinkedIn', value: 'in/thuanypaulakamers', href: 'https://www.linkedin.com/in/thuanypaulakamers/' },
  { label: 'GitHub', value: 'thuanykamers', href: 'https://github.com/thuanykamers' },
]

export default function Contact() {
  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="contact-inner">
        <p className="eyebrow">Contact</p>
        <h2 id="contact-title">Let’s Talk</h2>
        <ul className="contact-list">
          {CONTACTS.map((contact) => {
            const external = contact.href.startsWith('http')
            return (
              <li key={contact.label}>
                <a
                  className="contact-link"
                  href={contact.href}
                  {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                >
                  <span className="contact-label">{contact.label}</span>
                  <span className="contact-value" translate="no">
                    {contact.value}
                  </span>
                  {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
                </a>
              </li>
            )
          })}
        </ul>
      </div>
      <footer className="site-footer">
        <p>
          Built with React, TypeScript, Vite, Three.js and GSAP, with AI coding tools.{' '}
          <a href="https://github.com/ThuanyKamers/project-vieww" target="_blank" rel="noreferrer">
            Source on GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </footer>
    </section>
  )
}
