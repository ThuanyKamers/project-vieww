/** How I work with AI: said plainly, in one big statement. */
export default function AiStatement() {
  return (
    <section id="ai" className="statement" aria-labelledby="ai-title">
      <div className="statement-inner">
        <p className="eyebrow">How I work with AI</p>
        <h2 id="ai-title" className="sr-only">
          How I work with AI
        </h2>
        <p className="statement-text">
          I build with AI coding tools, and I'm open about it. <span>I decide what to build</span>, write the
          requirements, test the result, <span>keep it secure</span> and document it.
        </p>
        <p className="statement-detail">
          On SecOps Desktop, every pull request runs CodeQL security scans and database permission tests before
          anything goes live. On the Sistema Pet time-tracking prototype I reviewed most of the code myself. This page
          was built with AI and shipped through pull requests.
        </p>
      </div>
    </section>
  )
}
