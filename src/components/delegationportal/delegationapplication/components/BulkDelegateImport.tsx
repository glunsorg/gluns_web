'use client'

import { useMemo, useState } from 'react'
import { FileSpreadsheet, Upload } from 'lucide-react'

const TEMPLATE =
  'fullName,email,phone,gender,gradeLevel,organ,committee\nJane Doe,jane@example.com,+254700000000,female,Grade 10,General Assembly,United Nations Security Council\n'
const REQUIRED_HEADERS = [
  'fullname',
  'email',
  'phone',
  'gender',
  'gradelevel',
  'organ',
  'committee',
]

type ImportRow = {
  fullName: string
  email: string
  phone: string
  gender: string
  gradeLevel: string
  organ: string
  committee: string
}

function parseCsv(source: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (char === '"' && quoted && source[index + 1] === '"') {
      cell += '"'
      index += 1
    } else if (char === '"') {
      quoted = !quoted
    } else if (char === ',' && !quoted) {
      row.push(cell.trim())
      cell = ''
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && source[index + 1] === '\n') index += 1
      row.push(cell.trim())
      if (row.some((value) => value !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }
  row.push(cell.trim())
  if (row.some((value) => value !== '')) rows.push(row)
  if (quoted) throw new Error('The CSV file contains an unfinished quoted field.')
  return rows
}

function downloadTemplate() {
  const blob = new Blob([TEMPLATE], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'gluns-delegate-import-template.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function BulkDelegateImport({
  registrationId,
  onImported,
}: {
  registrationId: string | number
  onImported: () => void
}) {
  const [rows, setRows] = useState<ImportRow[]>([])
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<{
    created: number
    failed: number
    flagged?: number
    duplicates?: number
    results: Array<{ row: number; status: string; message: string; issues?: string[] }>
  } | null>(null)
  const [uploading, setUploading] = useState(false)

  const preview = useMemo(() => rows.slice(0, 5), [rows])

  const handleFile = async (file?: File) => {
    setError('')
    setResult(null)
    setRows([])
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a CSV file. Download the GLUNS template if needed.')
      return
    }
    try {
      const parsed = parseCsv(await file.text())
      if (parsed.length < 2)
        throw new Error('The CSV must contain a header row and at least one delegate.')
      const headers = parsed[0].map((header) =>
        header
          .replace(/^\uFEFF/, '')
          .trim()
          .toLowerCase(),
      )
      if (REQUIRED_HEADERS.some((header) => !headers.includes(header))) {
        throw new Error(
          'The CSV must include these columns: fullName, email, phone, gender, gradeLevel, organ, committee.',
        )
      }
      const mapped = parsed.slice(1).map((values) => {
        const value = (key: string) => values[headers.indexOf(key)] ?? ''
        return {
          fullName: value('fullname'),
          email: value('email'),
          phone: value('phone'),
          gender: value('gender'),
          gradeLevel: value('gradelevel'),
          organ: value('organ'),
          committee: value('committee'),
        }
      })
      if (mapped.length > 250) throw new Error('Upload no more than 250 delegates at a time.')
      setRows(mapped)
      setFileName(file.name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this CSV file.')
    }
  }

  const importRows = async () => {
    setUploading(true)
    setError('')
    try {
      const response = await fetch('/api/teacher/delegates/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationId, rows }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Import failed.')
      setResult(data)
      if (data.created > 0) onImported()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="space-y-4 border border-white/10 bg-white/[0.04] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="flex items-center gap-2 font-semibold text-white">
            <FileSpreadsheet className="h-4 w-4 text-[#85c226]" /> Add delegates from CSV
          </h4>
          <p className="mt-1 text-xs text-white/65">
            Import up to 250 students at once. Invalid placement choices can be corrected after
            import; duplicate emails are skipped.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadTemplate}
          className="text-sm font-semibold text-[#85c226] underline underline-offset-4"
        >
          Download template
        </button>
      </div>

      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/25 bg-white/5 px-4 py-5 text-sm text-white/80 hover:border-[#85c226]/60">
        <Upload className="h-4 w-4" />
        {fileName || 'Choose a CSV file'}
        <input
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </label>

      {rows.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-white/80">
            {rows.length} delegate row(s) ready. Previewing the first {preview.length}.
          </p>
          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-white/10 text-white/70">
                <tr>
                  {['Name', 'Email', 'Grade', 'Organ', 'Committee'].map((label) => (
                    <th key={label} className="px-3 py-2">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((row, index) => (
                  <tr
                    key={`${row.email}-${index}`}
                    className="border-t border-white/10 text-white/85"
                  >
                    <td className="px-3 py-2">{row.fullName}</td>
                    <td className="px-3 py-2">{row.email || '—'}</td>
                    <td className="px-3 py-2">{row.gradeLevel}</td>
                    <td className="px-3 py-2">{row.organ || '—'}</td>
                    <td className="px-3 py-2">{row.committee || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={importRows}
            className="rounded-lg bg-[#85c226] px-4 py-2.5 text-sm font-semibold text-[#07131f] disabled:opacity-50"
          >
            {uploading ? 'Importing…' : `Import ${rows.length} delegates`}
          </button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200"
        >
          {error}
        </p>
      )}
      {result && (
        <div className="space-y-2 rounded-lg border border-white/10 bg-white/5 p-3 text-sm">
          <p className="font-semibold text-white">
            Import complete: {result.created} added, {result.flagged ?? 0} need review,{' '}
            {result.duplicates ?? 0} duplicates skipped, {result.failed} failed.
          </p>
          {result.results
            .filter((item) => item.status !== 'created' || item.issues?.length)
            .map((item) => (
              <p
                key={item.row}
                className={`text-xs ${item.status === 'error' ? 'text-red-200' : item.status === 'duplicate' ? 'text-yellow-200' : 'text-amber-200'}`}
              >
                CSV row {item.row}: {item.message}
                {item.issues?.length ? ` ${item.issues.join(' ')}` : ''}
              </p>
            ))}
        </div>
      )}
    </section>
  )
}
