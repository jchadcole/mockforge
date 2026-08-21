import Link from "next/link";

function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-[0.85em] text-neutral-800">{children}</code>;
}

function Pre({ children }: { children: React.ReactNode }) {
  return (
    <pre className="my-3 overflow-x-auto rounded-lg bg-neutral-900 p-4 font-mono text-xs leading-relaxed text-neutral-100">
      <code>{children}</code>
    </pre>
  );
}

function PreLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-1 mt-4 font-mono text-[11px] uppercase tracking-wide text-neutral-400">{children}</p>;
}

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-3 flex gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <span className="shrink-0">⚠</span>
      <span>{children}</span>
    </div>
  );
}

function Section({ id, num, title, children }: { id: string; num: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-8 border-t border-neutral-200 pt-6 mt-8">
      <h2 className="text-xl font-semibold text-neutral-900">
        <span className="mr-2 font-mono text-sm font-normal text-neutral-400">{num}</span>
        {title}
      </h2>
      <div className="mt-2 text-sm text-neutral-700">{children}</div>
    </section>
  );
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="my-3 overflow-x-auto rounded-lg border border-neutral-200">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-neutral-50">
            {head.map((h) => (
              <th key={h} className="border-b border-neutral-200 px-3 py-2 text-left font-mono text-[11px] uppercase tracking-wide text-neutral-500">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-neutral-100 last:border-0">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2 align-top text-neutral-700">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const toc = [
  ["concepts", "Core concepts"],
  ["start", "Getting started"],
  ["building", "Building endpoints"],
  ["live-data", "Live data (CRUD)"],
  ["calling", "Calling your API"],
  ["reports", "Reports"],
  ["team", "Team & admin"],
  ["genesys", "Genesys Cloud Data Actions"],
  ["troubleshooting", "Troubleshooting"],
] as const;

export default function GuidePage() {
  return (
    <div className="flex flex-col gap-2 pb-16">
      <Link href="/dashboard" className="text-sm text-neutral-500 hover:underline">
        ← Back to projects
      </Link>

      <header className="mt-2">
        <p className="font-mono text-xs uppercase tracking-wide text-neutral-400">MockForge — user guide</p>
        <h1 className="mt-1 text-3xl font-semibold text-neutral-900">Describe an API. Get a live one back.</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600">
          MockForge hosts mock REST APIs for your team — built by hand or from a plain-English description, with
          real request logging and, when you need it, genuine stateful data instead of a canned response.
        </p>
      </header>

      <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-neutral-200 bg-white p-3 text-sm">
        {toc.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="text-neutral-500 hover:text-neutral-900 hover:underline">
            {label}
          </a>
        ))}
      </nav>

      <Section id="concepts" num="01" title="Core concepts">
        <Table
          head={["Term", "What it means"]}
          rows={[
            [<strong key="t">Project</strong>, <>A named group of mock endpoints, e.g. <Code>support-tickets</Code>. Its slug forms part of every URL inside it.</>],
            [<strong key="t">Endpoint</strong>, <>One method + path, e.g. <Code>GET /tickets/:id</Code>. Set to <strong>Static</strong> (fixed response) or <strong>Live data</strong> (real records).</>],
            [<strong key="t">Collection</strong>, "A named group of records shared by every Live-data endpoint pointing at it — think table name, not a thing you formally create."],
            [<strong key="t">API key</strong>, <>Per-project credential for endpoints marked &quot;require an API key.&quot; Sent as <Code>Authorization: Bearer &lt;key&gt;</Code>.</>],
            [<strong key="t">Role</strong>, "Per-project: Owner, Editor, or Viewer. Platform-wide: Admin or User — new accounts need admin approval before they can do anything."],
          ]}
        />
      </Section>

      <Section id="start" num="02" title="Getting started">
        <ol className="flex flex-col gap-2">
          {[
            "Sign up, then wait for an admin to approve your account (or be the admin).",
            <>From the dashboard, <strong>New Project</strong> — give it a name; the slug becomes part of every mock URL.</>,
            <>Add an endpoint: pick a method and path, and either write a static JSON response or describe the whole API in plain English under <strong>Generate with AI</strong>.</>,
            "Copy the endpoint's URL (each row has a Copy button) and call it from curl, Postman, or the system you're integrating.",
          ].map((step, i) => (
            <li key={i} className="flex gap-3 border-b border-neutral-100 pb-2 last:border-0">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-900 font-mono text-[11px] text-white">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="building" num="03" title="Building endpoints">
        <h3 className="mt-4 text-sm font-semibold text-neutral-900">Manually</h3>
        <p className="mt-1">
          Project → <strong>Add Endpoint</strong>. Set the method, path, an optional description, and a JSON
          response body. Path parameters use a leading colon — <Code>/tickets/:id</Code>, never <Code>{"{id}"}</Code>.
          You can also set simulated latency and whether the endpoint requires an API key (off by default).
        </p>
        <h3 className="mt-4 text-sm font-semibold text-neutral-900">With AI</h3>
        <p className="mt-1">
          Project → <strong>Generate with AI</strong>. Describe what you need in plain English; you&apos;ll get back a
          draft spec with realistic sample data per endpoint. Check the ones you want, ask for changes in the same
          box (&quot;add a DELETE endpoint&quot;) before confirming, and only the checked endpoints get created.
        </p>
      </Section>

      <Section id="live-data" num="04" title="Live data (CRUD)">
        <p>
          Static endpoints always return the same body. Switch an endpoint to <strong>Live data</strong> and give
          it a collection name, and it starts reading and writing real records instead:
        </p>
        <Table
          head={["Path shape", "Behavior"]}
          rows={[
            [<Code key="c">GET /resource</Code>, "Lists every record, enveloped under the collection name — see below."],
            [<Code key="c">POST /resource</Code>, <>Creates one. No <Code>id</Code> in the body? One is generated for you.</>],
            [<Code key="c">GET /resource/:id</Code>, <>Returns the one record whose own <Code>id</Code> field matches.</>],
            [<><Code>PUT</Code> / <Code>PATCH /resource/:id</Code></>, <>Replaces or merges that record. <Code>404</Code> if the id doesn&apos;t exist.</>],
            [<Code key="c">DELETE /resource/:id</Code>, <>Removes it. <Code>404</Code> the second time you delete the same id.</>],
          ]}
        />
        <Callout>
          <strong>List responses are enveloped, not a bare array.</strong> <Code>GET /customers</Code> returns{" "}
          <Code>{`{"customers": [...]}`}</Code>, keyed by the collection&apos;s own name — not <Code>[...]</Code>{" "}
          directly. Most schema-validating integrations (Genesys Cloud included) reject a bare array.
        </Callout>
        <p>
          Manage records directly on the project&apos;s <strong>Data</strong> tab — pick or create a collection,
          then add, edit, or delete records as raw JSON. That&apos;s also the fastest way to see the exact shape an
          endpoint expects: match whatever fields an existing record (or the endpoint&apos;s old static sample)
          already has.
        </p>
      </Section>

      <Section id="calling" num="05" title="Calling your API">
        <PreLabel>Base URL pattern</PreLabel>
        <Pre>{"https://<your-deployment>/api/m/<project-slug>/<path>"}</Pre>
        <PreLabel>Example</PreLabel>
        <Pre>{'curl -H "Authorization: Bearer mf_live_xxxxx" \\\n  https://mockforge-azure.vercel.app/api/m/cust-info/customers/cust_1001'}</Pre>
        <p>
          Only send the <Code>Authorization</Code> header for endpoints marked as requiring a key — public
          endpoints ignore it. Get a key from Project → Settings → API keys; it&apos;s shown once, at creation.
        </p>
      </Section>

      <Section id="reports" num="06" title="Reports">
        <p>
          Project → <strong>Reports</strong>: request volume over the last 14 days, a 2xx/4xx/5xx breakdown, and
          your top endpoints by traffic — exportable as CSV. The dashboard&apos;s project list also shows a
          rolling 14-day request count per project.
        </p>
      </Section>

      <Section id="team" num="07" title="Team & admin">
        <p>
          Project → <strong>Share</strong> to invite a teammate by email and set their role — they need an
          existing MockForge account first. Admins get an <strong>Admin</strong> link in the header, with a
          console to approve new signups, change platform roles, revoke access, or trigger a password reset for
          anyone.
        </p>
      </Section>

      <Section id="genesys" num="08" title="Using with Genesys Cloud Data Actions">
        <p className="text-neutral-500">
          Genesys Data Actions call out to a REST API and validate what comes back against schemas you define.
          Here&apos;s exactly what to put where, for a Static or Live-data MockForge endpoint either way.
        </p>

        <h3 className="mt-4 text-sm font-semibold text-neutral-900">Request configuration</h3>
        <Callout>
          <strong>The URL Template field takes only the URL</strong> — no HTTP method prefix. Set the method in the
          separate <strong>Request Method</strong> dropdown; typing <Code>GET https://…</Code> into the URL field
          itself produces a &quot;malformed requestUrlTemplate&quot; error.
        </Callout>
        <PreLabel>Request URL Template — single-record lookup</PreLabel>
        <Pre>{"https://<your-deployment>/api/m/cust-info/customers/${input.id}"}</Pre>
        <PreLabel>Request URL Template — list</PreLabel>
        <Pre>{"https://<your-deployment>/api/m/cust-info/customers"}</Pre>

        <h3 className="mt-4 text-sm font-semibold text-neutral-900">Input contract</h3>
        <p>Describes whatever the URL template substitutes in. A by-id lookup needs one field:</p>
        <Pre>{`{
  "type": "object",
  "properties": {
    "id": { "type": "string", "description": "The customer id to look up" }
  },
  "required": ["id"]
}`}</Pre>
        <p>
          A list action with no parameters takes an empty contract: <Code>{`{ "type": "object", "properties": {} }`}</Code>.
        </p>

        <h3 className="mt-4 text-sm font-semibold text-neutral-900">Output contract</h3>
        <p>
          Must match the endpoint&apos;s actual response shape exactly — a single-record endpoint and a list
          endpoint are <em>not</em> interchangeable schemas.
        </p>
        <PreLabel>Single record (by-id)</PreLabel>
        <Pre>{`{
  "type": "object",
  "properties": {
    "id": { "type": "string" },
    "firstName": { "type": "string" },
    "lastName": { "type": "string" },
    "email": { "type": "string" }
  },
  "required": ["id"]
}`}</Pre>
        <PreLabel>List — note the collection-name wrapper</PreLabel>
        <Pre>{`{
  "type": "object",
  "properties": {
    "customers": {
      "type": "array",
      "items": { "type": "object", "properties": { "id": { "type": "string" } }, "required": ["id"] }
    }
  },
  "required": ["customers"]
}`}</Pre>

        <h3 className="mt-4 text-sm font-semibold text-neutral-900">Response mapping</h3>
        <p>
          Genesys maps the raw HTTP response into your output contract with JSONPath-style references. Since
          MockForge already returns exactly that shape, it&apos;s a 1:1 passthrough — success status{" "}
          <Code>200</Code>:
        </p>
        <Pre>{'{ "id": "$.id", "firstName": "$.firstName", "lastName": "$.lastName", "email": "$.email" }'}</Pre>
      </Section>

      <Section id="troubleshooting" num="09" title="Troubleshooting">
        <Table
          head={["Symptom", "Likely cause"]}
          rows={[
            [
              <>Genesys: <Code>instance type (object) does not match … [array]</Code></>,
              "Output contract expects a bare array, or a by-id action is using the list action's contract. Match contract to actual response shape (see above).",
            ],
            [
              <>Genesys: <Code>malformed requestUrlTemplate</Code></>,
              "The HTTP method got typed into the URL Template field. Remove it — method goes in its own dropdown.",
            ],
            [<>Mock endpoint returns <Code>401</Code></>, "It requires an API key and none was sent, or the key was revoked. Check Project → Settings → API keys."],
            [
              <>Live-data <Code>GET /resource/:id</Code> returns <Code>404</Code> for an id you know exists</>,
              "Switching an endpoint to Live-data doesn't migrate old static sample data — the collection may genuinely be empty. Seed it on the Data tab.",
            ],
            [<Code key="c">&quot;Model returned an invalid spec&quot;</Code>, "Usually a very broad prompt running out of generation budget. Try a narrower, more specific description."],
          ]}
        />
      </Section>

      <footer className="mt-10 border-t border-neutral-200 pt-4 text-xs text-neutral-400">
        MockForge — internal mock API platform. This guide covers the current feature set; ask whoever maintains
        your deployment about anything not listed here.
      </footer>
    </div>
  );
}
