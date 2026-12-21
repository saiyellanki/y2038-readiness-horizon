import { useMemo, useRef, useState } from 'react'
import { copyText, downloadText } from '../lib/export'
import { ACCEPTED_EXTENSIONS, scanSource, summarize, type Finding } from '../lib/scanner'
import { SAMPLES } from '../lib/samples'

const MAX_BYTES = 1_500_000

function findingsMarkdown(filename: string, findings: Finding[]): string {
  const summary = summarize(findings)
  return [
    '# Y2038 Code & Schema Scan',
    '',
    `- File: ${filename}`,
    `- Findings: ${summary.total} (High ${summary.high}, Medium ${summary.medium}, Info ${summary.info})`,
    '- Scanner: 100% local static analysis in the browser',
    '',
    ...findings.flatMap((finding) => [
      `## Line ${finding.line} — ${finding.severity} — ${finding.title}`,
      '',
      '```',
      finding.snippet,
      '```',
      '',
      finding.explanation,
      '',
      `**Fix:** ${finding.fix}`,
      '',
    ]),
  ].join('\n')
}

export function Scanner() {
  const [source, setSource] = useState(SAMPLES[0].source)
  const [filename, setFilename] = useState(SAMPLES[0].filename)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const findings = useMemo(() => scanSource(source, filename), [source, filename])
  const summary = useMemo(() => summarize(findings), [findings])
  const lines = useMemo(() => source.replace(/\r\n/g, '\n').split('\n'), [source])
  const hitLines = useMemo(() => new Set(findings.map((finding) => finding.line)), [findings])

  const flash = (message: string) => {
    setStatus(message)
    window.setTimeout(() => setStatus(''), 2200)
  }

  const loadFile = async (file: File) => {
    setError('')
    const lower = file.name.toLowerCase()
    const allowed = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))
    if (!allowed) {
      setError(`Unsupported file type. Use ${ACCEPTED_EXTENSIONS.join(', ')}.`)
      return
    }
    if (file.size > MAX_BYTES) {
      setError('File is larger than 1.5 MB. Paste a smaller excerpt or split the scan.')
      return
    }
    const text = await file.text()
    setFilename(file.name)
    setSource(text)
  }

  const exportMarkdown = () => {
    downloadText('y2038-scan-findings.md', findingsMarkdown(filename, findings), 'text/markdown')
    flash('Findings exported as Markdown')
  }
  const exportJson = () => {
    downloadText(
      'y2038-scan-findings.json',
      JSON.stringify({ filename, scannedAt: new Date().toISOString(), summary, findings }, null, 2),
      'application/json',
    )
    flash('Findings exported as JSON')
  }
  const copyFindings = async () => {
    await copyText(findingsMarkdown(filename, findings))
    flash('Findings copied to clipboard')
  }

  return (
    <div className="stack-lg">
      <section className="hero-panel">
        <div className="privacy-badge">Runs 100% locally in your browser</div>
        <h2>Code & schema scanner</h2>
        <p className="lede">
          Paste or drop SQL, C/C++, Protobuf, Python, JavaScript, TypeScript, JSON, Go, or Java. Nothing is uploaded.
          Rules look for genuine 32-bit timestamp traps and recommend a concrete widening fix.
        </p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Sample vulnerable snippets</h3>
          <p>Load a known-bad example, then replace it with your own schema or source.</p>
        </div>
        <div className="btn-row wrap">
          {SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              className={filename === sample.filename ? 'active' : 'ghost'}
              onClick={() => {
                setFilename(sample.filename)
                setSource(sample.source)
                setError('')
              }}
            >
              {sample.label}
            </button>
          ))}
        </div>
      </section>

      <section
        className={`panel dropzone ${dragOver ? 'over' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragOver(false)
          const file = event.dataTransfer.files[0]
          if (file) void loadFile(file)
        }}
      >
        <div className="panel-head split">
          <div>
            <h3>Source under review</h3>
            <p>
              {filename} · {lines.length} lines
            </p>
          </div>
          <div className="btn-row">
            <button type="button" onClick={() => inputRef.current?.click()}>
              Upload file
            </button>
            <input
              ref={inputRef}
              type="file"
              hidden
              accept={ACCEPTED_EXTENSIONS.join(',')}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void loadFile(file)
                event.target.value = ''
              }}
            />
          </div>
        </div>
        <p className="drop-hint">Drag and drop a file here, or edit the text directly.</p>
        {error ? <p className="error-line">{error}</p> : null}
        <textarea
          className="code-input"
          spellCheck={false}
          value={source}
          onChange={(event) => setSource(event.target.value)}
          aria-label="Source code or schema to scan"
        />
      </section>

      <section className="summary-bar">
        <div>
          <strong>{summary.total}</strong>
          <span>findings</span>
        </div>
        <div className="sev high">
          <strong>{summary.high}</strong>
          <span>High</span>
        </div>
        <div className="sev medium">
          <strong>{summary.medium}</strong>
          <span>Medium</span>
        </div>
        <div className="sev info">
          <strong>{summary.info}</strong>
          <span>Info</span>
        </div>
        <div className="btn-row">
          <button type="button" onClick={exportMarkdown}>
            Export Markdown
          </button>
          <button type="button" onClick={exportJson}>
            Export JSON
          </button>
          <button type="button" className="ghost" onClick={() => void copyFindings()}>
            Copy
          </button>
        </div>
      </section>
      {status ? <p className="status-line">{status}</p> : null}

      <section className="scan-layout">
        <article className="panel source-view">
          <div className="panel-head">
            <h3>Line view</h3>
            <p>Highlighted lines matched at least one rule.</p>
          </div>
          <ol>
            {lines.map((line, index) => (
              <li key={`${index}-${line}`} className={hitLines.has(index + 1) ? 'hit' : ''}>
                <code>{line || ' '}</code>
              </li>
            ))}
          </ol>
        </article>
        <article className="panel">
          <div className="panel-head">
            <h3>Findings</h3>
            <p>Each hit includes the line, why it breaks, and the fix.</p>
          </div>
          {findings.length === 0 ? (
            <p className="empty-state">
              No 32-bit timestamp traps matched. This is a static heuristic scan, not a proof that every clock path is safe.
            </p>
          ) : (
            <ul className="findings">
              {findings.map((finding) => (
                <li key={finding.id} className={`finding sev-${finding.severity.toLowerCase()}`}>
                  <header>
                    <span className={`pill ${finding.severity.toLowerCase()}`}>{finding.severity}</span>
                    <strong>
                      Line {finding.line}: {finding.title}
                    </strong>
                  </header>
                  <pre>{finding.snippet}</pre>
                  <p>{finding.explanation}</p>
                  <p className="fix">
                    <strong>Fix:</strong> {finding.fix}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  )
}
