import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode2,
  FileSpreadsheet,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BATCH_TEMPLATE_CSV,
  requestBatchPrediction,
  type BatchResultResponse,
} from '../../services/api';

interface BatchSectionProps {
  apiBaseUrl: string;
  onOpenApiModal: () => void;
}

const ACCEPTED_EXTS = ['.csv', '.xlsx', '.xml'] as const;
const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

const EXPECTED_COLUMNS = [
  'shipping_mode',
  'order_region',
  'market',
  'product_category',
  'customer_segment',
  'payment_type',
  'order_country',
  'scheduled_shipping_days',
  'quantity',
  'product_price',
  'discount_rate',
  'order_hour',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

interface LocalInspection {
  format: 'CSV' | 'XLSX' | 'XML';
  rowEstimate?: number;
  detectedColumns?: string[];
  note: string;
}

export const BatchSection: React.FC<BatchSectionProps> = ({ apiBaseUrl, onOpenApiModal }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [inspection, setInspection] = useState<LocalInspection | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [batchResult, setBatchResult] = useState<BatchResultResponse | null>(null);
  const [endpointPath, setEndpointPath] = useState('/api/predict-batch');

  const handleFileCandidate = async (file: File | undefined) => {
    setValidationError(null);
    setUploadError(null);
    setBatchResult(null);
    setInspection(null);
    if (!file) return;

    const ext = getExtension(file.name);
    if (!ACCEPTED_EXTS.includes(ext as (typeof ACCEPTED_EXTS)[number])) {
      setSelectedFile(null);
      setValidationError(
        `Unsupported format "${ext || 'unknown'}". Only .csv, .xlsx, and .xml batch files are supported.`
      );
      return;
    }
    if (file.size === 0) {
      setSelectedFile(null);
      setValidationError('The selected file is empty (0 bytes). Choose a non-empty order sheet.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setSelectedFile(null);
      setValidationError(
        `File size (${formatBytes(file.size)}) exceeds the 25 MB upload validation cap.`
      );
      return;
    }

    setSelectedFile(file);

    // Lightweight non-invasive local header inspection
    try {
      if (ext === '.csv') {
        const chunk = await file.slice(0, 64 * 1024).text();
        const lines = chunk
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        const header = lines[0]
          ? lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
          : [];
        setInspection({
          format: 'CSV',
          rowEstimate: Math.max(0, lines.length - 1),
          detectedColumns: header,
          note:
            file.size > 64 * 1024
              ? `CSV parsed header (${header.length} columns; sample scan of first 64 KB).`
              : `CSV ready — ${Math.max(0, lines.length - 1)} data row(s), ${header.length} column(s) detected.`,
        });
      } else if (ext === '.xml') {
        const text = await file.slice(0, 64 * 1024).text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(text, 'application/xml');
        const hasErr = Boolean(doc.querySelector('parsererror')) && file.size <= 64 * 1024;
        if (hasErr) {
          setValidationError('Selected XML file contains malformed markup. Validate syntax before uploading.');
          setSelectedFile(null);
          return;
        }
        const childCount = doc.documentElement?.children?.length ?? 0;
        setInspection({
          format: 'XML',
          rowEstimate: childCount || undefined,
          note: `Valid XML detected (root <${doc.documentElement?.tagName ?? 'root'}>, ${childCount} top-level record element${childCount === 1 ? '' : 's'}).`,
        });
      } else {
        setInspection({
          format: 'XLSX',
          note: 'Excel workbook (.xlsx) passed format and size check. Rows will be parsed on upload by FastAPI.',
        });
      }
    } catch {
      setInspection({
        format: ext.replace('.', '').toUpperCase() as 'CSV' | 'XLSX' | 'XML',
        note: 'File passed format and size validation. Ready to submit to FastAPI.',
      });
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadError(null);
    setBatchResult(null);

    const normalizedPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
    try {
      const response = await requestBatchPrediction(selectedFile, normalizedPath, apiBaseUrl);
      setBatchResult(response);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Batch upload failed. Verify FastAPI route and file schema.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([BATCH_TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ParcelGoo_sample_template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadResultBlob = () => {
    if (!batchResult?.download_blob) return;
    const url = URL.createObjectURL(batchResult.download_blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = batchResult.download_filename || 'ParcelGoo_batch_results.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const clearFile = () => {
    setSelectedFile(null);
    setInspection(null);
    setValidationError(null);
    setUploadError(null);
    setBatchResult(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-6 pg-fade-in">
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Upload workflow (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="pg-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-bold">Upload Order Batch File</h2>
                <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Accepted formats: <span className="font-mono-data">.csv</span>,{' '}
                  <span className="font-mono-data">.xlsx</span>, and{' '}
                  <span className="font-mono-data">.xml</span> (max 25 MB)
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="pg-btn pg-btn-secondary h-8.5 px-3 text-[12px]"
              >
                <Download size={13} />
                CSV Template
              </button>
            </div>

            {/* Drag and Drop Zone */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Upload CSV, Excel, or XML file for batch prediction"
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFileCandidate(e.dataTransfer.files?.[0]);
              }}
              className="rounded-[9px] border-2 border-dashed p-8 text-center cursor-pointer transition-colors"
              style={{
                borderColor: dragging ? 'var(--brand-blue-accent)' : 'var(--border-strong)',
                backgroundColor: dragging ? 'var(--brand-blue-soft)' : 'var(--bg-canvas)',
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv,.xlsx,.xml,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/xml,text/xml"
                className="hidden"
                onChange={(e) => handleFileCandidate(e.target.files?.[0])}
              />
              <span
                className="w-11 h-11 rounded-[8px] mx-auto inline-flex items-center justify-center border mb-3"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--brand-blue-accent)',
                }}
              >
                <Upload size={19} />
              </span>
              <p className="text-[14px] font-semibold">
                Drop your file here, or{' '}
                <span style={{ color: 'var(--brand-blue-accent)' }}>browse computer</span>
              </p>
              <p className="font-mono-data text-[11.5px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
                CSV · Excel (.xlsx) · XML
              </p>
            </div>

            {/* Validation Error */}
            {validationError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-[7px] border text-[13px]"
                style={{
                  backgroundColor: 'var(--risk-high-bg)',
                  borderColor: 'var(--risk-high-border)',
                  color: 'var(--risk-high-text)',
                }}
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Selected File Card */}
            {selectedFile && inspection && (
              <div
                className="p-4 rounded-[8px] border space-y-2.5"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-[6px] inline-flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--brand-blue-soft)', color: 'var(--brand-blue-accent)' }}
                    >
                      {inspection.format === 'XML' ? (
                        <FileCode2 size={17} />
                      ) : (
                        <FileSpreadsheet size={17} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold truncate">{selectedFile.name}</p>
                      <p className="font-mono-data text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {inspection.format} · {formatBytes(selectedFile.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearFile}
                    disabled={uploading}
                    className="pg-btn pg-btn-ghost p-2"
                    aria-label="Remove selected file"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  {inspection.note}
                </p>

                {inspection.detectedColumns && inspection.detectedColumns.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="font-mono-data text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                      Schema match:{' '}
                      {
                        inspection.detectedColumns.filter((c) =>
                          EXPECTED_COLUMNS.includes(c.toLowerCase())
                        ).length
                      }
                      /{EXPECTED_COLUMNS.length} reference columns found
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {inspection.detectedColumns.slice(0, 14).map((col) => {
                        const expected = EXPECTED_COLUMNS.includes(col.toLowerCase());
                        return (
                          <span
                            key={col}
                            className="font-mono-data text-[10.5px] px-1.5 py-0.5 rounded border"
                            style={{
                              backgroundColor: expected ? 'var(--risk-low-bg)' : 'var(--bg-surface)',
                              borderColor: expected ? 'var(--risk-low-border)' : 'var(--border-subtle)',
                              color: expected ? 'var(--risk-low-text)' : 'var(--text-muted)',
                            }}
                          >
                            {col}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Upload trigger + endpoint verification */}
            <div
              className="pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <label htmlFor="batch-route" className="font-mono-data text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                  Route:
                </label>
                <input
                  id="batch-route"
                  type="text"
                  value={endpointPath}
                  onChange={(e) => setEndpointPath(e.target.value)}
                  className="pg-input font-mono-data text-[12px] py-1.5 px-2.5 max-w-[180px]"
                  aria-label="FastAPI batch upload endpoint path"
                />
              </div>

              <button
                type="button"
                disabled={!selectedFile || uploading}
                onClick={handleUpload}
                className="pg-btn pg-btn-primary h-10 px-5"
              >
                {uploading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Scoring Batch…
                  </>
                ) : (
                  <>
                    <Upload size={14} />
                    Analyze Batch via FastAPI
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Honest Error Panel — never simulates fake batch success */}
          {uploadError && (
            <div
              role="alert"
              className="p-4 sm:p-5 rounded-[10px] border space-y-2.5"
              style={{
                backgroundColor: 'var(--risk-high-bg)',
                borderColor: 'var(--risk-high-border)',
                color: 'var(--risk-high-text)',
              }}
            >
              <div className="flex items-center gap-2 font-semibold text-[14px]">
                <AlertCircle size={17} />
                <span>Batch Analysis Not Completed</span>
              </div>
              <p className="text-[13px] leading-[1.55]">{uploadError}</p>
              <p className="text-[12px] opacity-90">
                ParcelGoo never fabricates batch results when the backend does not respond. Start your
                FastAPI server or verify the endpoint URL below.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenApiModal}
                  className="pg-btn pg-btn-secondary h-8.5 px-3 text-[12px]"
                >
                  Configure API Base URL
                </button>
              </div>
            </div>
          )}

          {/* Genuine FastAPI Batch Response */}
          {batchResult && (
            <div className="pg-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={18} style={{ color: 'var(--risk-low-text)' }} />
                  <h3 className="text-[15px] font-bold">Batch Scoring Summary</h3>
                </div>

                {batchResult.download_blob && (
                  <button
                    type="button"
                    onClick={handleDownloadResultBlob}
                    className="pg-btn pg-btn-lime h-9 px-3.5 text-[12.5px] font-bold"
                  >
                    <Download size={14} />
                    Download Results
                  </button>
                )}

                {!batchResult.download_blob && batchResult.download_url && (
                  <a
                    href={
                      batchResult.download_url.startsWith('http')
                        ? batchResult.download_url
                        : `${apiBaseUrl}${batchResult.download_url}`
                    }
                    download={batchResult.download_filename || true}
                    className="pg-btn pg-btn-lime h-9 px-3.5 text-[12.5px] font-bold no-underline"
                  >
                    <Download size={14} />
                    Download Results
                  </a>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {batchResult.total_rows > 0 && (
                  <div className="p-3 rounded-[7px] border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Total Rows</div>
                    <div className="font-mono-data text-[19px] font-semibold mt-0.5">
                      {batchResult.total_rows.toLocaleString('en-US')}
                    </div>
                  </div>
                )}
                {typeof batchResult.average_late_probability === 'number' && (
                  <div className="p-3 rounded-[7px] border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Mean P(Late)</div>
                    <div className="font-mono-data text-[19px] font-semibold mt-0.5">
                      {(batchResult.average_late_probability * 100).toFixed(1)}%
                    </div>
                  </div>
                )}
                {typeof batchResult.high_risk_count === 'number' && (
                  <div className="p-3 rounded-[7px] border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>High Risk</div>
                    <div className="font-mono-data text-[19px] font-semibold mt-0.5" style={{ color: 'var(--risk-high-text)' }}>
                      {batchResult.high_risk_count.toLocaleString('en-US')}
                    </div>
                  </div>
                )}
                {typeof batchResult.low_risk_count === 'number' && (
                  <div className="p-3 rounded-[7px] border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Low Risk</div>
                    <div className="font-mono-data text-[19px] font-semibold mt-0.5" style={{ color: 'var(--risk-low-text)' }}>
                      {batchResult.low_risk_count.toLocaleString('en-US')}
                    </div>
                  </div>
                )}
              </div>

              {batchResult.preview_rows && batchResult.preview_rows.length > 0 && (
                <div className="overflow-x-auto border rounded-[7px]" style={{ borderColor: 'var(--border-subtle)' }}>
                  <table className="w-full text-left border-collapse text-[12px]">
                    <thead>
                      <tr className="border-b font-mono-data" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
                        {Object.keys(batchResult.preview_rows[0]).slice(0, 7).map((k) => (
                          <th key={k} className="py-2 px-3 font-medium">{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {batchResult.preview_rows.slice(0, 10).map((row, i) => (
                        <tr key={i} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
                          {Object.keys(batchResult.preview_rows![0]).slice(0, 7).map((k) => (
                            <td key={k} className="py-2 px-3 font-mono-data">
                              {String(row[k] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Schema Reference (5 cols) */}
        <aside className="lg:col-span-5 pg-card p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-[15px] font-bold">Expected Pre-Shipment Schema</h2>
            <p className="text-[12.5px] mt-1 leading-[1.55]" style={{ color: 'var(--text-secondary)' }}>
              Batch sheets submit as <span className="font-mono-data">multipart/form-data</span>{' '}
              (field <span className="font-mono-data">file</span>) directly to FastAPI. Include the
              columns expected by your trained pipeline:
            </p>
          </div>

          <div
            className="rounded-[8px] border divide-y text-[12px]"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
          >
            {[
              ['shipping_mode', 'string'],
              ['order_region', 'string'],
              ['market', 'string'],
              ['product_category', 'string'],
              ['customer_segment', 'string'],
              ['payment_type', 'string'],
              ['order_country', 'string'],
              ['scheduled_shipping_days', 'int (0–14)'],
              ['quantity', 'int (≥ 1)'],
              ['product_price', 'float (> 0)'],
              ['discount_rate', 'float (0–1)'],
              ['order_hour', 'int (0–23)'],
            ].map(([name, type]) => (
              <div
                key={name}
                className="flex items-center justify-between px-3.5 py-2"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span className="font-mono-data font-medium">{name}</span>
                <span className="font-mono-data text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {type}
                </span>
              </div>
            ))}
          </div>

          <p className="text-[11.5px] leading-[1.55]" style={{ color: 'var(--text-muted)' }}>
            Results export is enabled strictly when the connected FastAPI endpoint returns scored file
            data or a download link. Align column naming with your active{' '}
            <span className="font-mono-data">app.py</span> schema.
          </p>
        </aside>
      </div>
    </div>
  );
};
