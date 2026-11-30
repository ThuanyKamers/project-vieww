const STEPS = ['Decide what to build', 'Write the requirements', 'Test', 'Secure', 'Document']

/** How I work with AI: one line, the five things I own, one line of proof. */
export default function AiStatement() {
  return (
    <section id="ai" className="statement" aria-labelledby="ai-title">
      <div className="statement-inner">
        <h2 id="ai-title" className="eyebrow">
          How I Work With AI
        </h2>
        <p className="statement-text">
          I build with AI. <span>I stay in charge.</span>
        </p>
        <ol className="ai-steps">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="statement-detail">
          This page was built with AI. On SecOps Desktop, every pull request runs CodeQL and database tests before it
          goes live.
        </p>
      </div>
    </section>
  )
}
