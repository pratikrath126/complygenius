export default function Home() {
  return (
    <div className="container">
      <div className="nav">
        <div>
          <div style={{ fontWeight: 800, fontSize: 18 }}>ComplianceGenius</div>
          <div className="small">Hyper-local compliance automation for SMBs</div>
        </div>
        <div className="navlinks">
          <a className="btn" href="/login">Login</a>
          <a className="btn primary" href="/signup">Create account</a>
        </div>
      </div>

      <div className="grid">
        <div className="card col6">
          <div style={{ fontWeight: 700, fontSize: 18 }}>Stop missing local regulatory updates.</div>
          <div className="hr" />
          <ul>
            <li>Track geo + industry-specific regulations</li>
            <li>Generate compliance tasks & audit trails</li>
            <li>AI document gap-checks (OpenRouter free models)</li>
          </ul>
          <div className="hr" />
          <div className="row">
            <a className="btn primary" href="/signup">Get started</a>
            <a className="btn" href="/app">Open app</a>
          </div>
        </div>
        <div className="card col6">
          <div className="badge">Built for Project Green Automation</div>
          <div className="hr" />
          <div style={{ lineHeight: 1.6 }}>
            ComplianceGenius is a B2B utility SaaS that turns fragmented city/state rules into actionable workflows.
            Create an org, add regulations, assign tasks, upload compliance docs, and run AI checks.
          </div>
        </div>
      </div>
    </div>
  );
}
