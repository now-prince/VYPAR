import { format } from 'date-fns';
import { ArrowLeft, Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import type { Party } from '../../domain/models';
import type { ExportFileFormat, ExportPeriodMode } from '../../services';
import { loadPreferences, savePreferences } from '../../services/preferences/preferencesService';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function ExportPage() {
  const navigate = useNavigate();
  const services = useServices();
  const initialPrefs = loadPreferences();

  const [mode, setMode] = useState<ExportPeriodMode>('monthly');
  const [monthPeriod, setMonthPeriod] = useState(() => format(new Date(), 'yyyy-MM'));
  const [yearPeriod, setYearPeriod] = useState(() => format(new Date(), 'yyyy'));
  const [parties, setParties] = useState<Party[]>([]);
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [fileFormat, setFileFormat] = useState<ExportFileFormat>(initialPrefs.lastExportFormat);
  const [includeBrokerage, setIncludeBrokerage] = useState(initialPrefs.includeBrokerageInExport);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activePeriod = mode === 'monthly' ? monthPeriod : yearPeriod;

  useEffect(() => {
    let active = true;
    const loadParties = async () => {
      setError(null);
      try {
        const list = await services.exports.listPartiesInPeriod(mode, activePeriod);
        if (!active) return;
        setParties(list);
        if (!list.some((p) => p.id === selectedPartyId)) {
          setSelectedPartyId(list[0]?.id ?? '');
        }
      } catch {
        if (active) setParties([]);
      }
    };
    void loadParties();
    return () => {
      active = false;
    };
  }, [services, mode, activePeriod, selectedPartyId]);

  const handleGenerate = async () => {
    if (!selectedPartyId || generating) return;
    setGenerating(true);
    setError(null);
    setMessage(null);

    try {
      savePreferences({
        lastExportFormat: fileFormat,
        includeBrokerageInExport: includeBrokerage,
      });

      const report = await services.exports.buildReport(
        mode,
        activePeriod,
        selectedPartyId,
        includeBrokerage,
      );

      const safeParty = report.partyName.replace(/[^a-zA-Z0-9_-]+/g, '_');
      if (fileFormat === 'pdf') {
        const blob = await services.exports.generatePdfBlob(report);
        triggerDownload(blob, `WYPAR_${safeParty}_${report.periodLabel}.pdf`);
      } else {
        const blob = await services.exports.generateExcelBlob(report);
        triggerDownload(blob, `WYPAR_${safeParty}_${report.periodLabel}.xlsx`);
      }
      setMessage(`Exported ${String(report.rows.length)} trade(s) for ${report.partyName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div className="page-header-left">
          <button
            type="button"
            className="icon-btn"
            aria-label="Back"
            onClick={() => {
              void navigate(-1);
            }}
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h1 className="page-title">Export</h1>
        </div>
      </div>

      <section className="group-card">
        <div className="field-group">
          <span className="field-label">Period type</span>
          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn${mode === 'monthly' ? ' segmented-btn--active' : ''}`}
              onClick={() => {
                setMode('monthly');
              }}
            >
              Monthly
            </button>
            <button
              type="button"
              className={`segmented-btn${mode === 'annual' ? ' segmented-btn--active' : ''}`}
              onClick={() => {
                setMode('annual');
              }}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="export-period" className="field-label">
            Period
          </label>
          {mode === 'monthly' ? (
            <input
              id="export-period"
              type="month"
              className="text-input"
              value={monthPeriod}
              onChange={(e) => {
                setMonthPeriod(e.target.value);
              }}
            />
          ) : (
            <input
              id="export-period"
              type="number"
              min="2000"
              max="2100"
              className="text-input"
              value={yearPeriod}
              onChange={(e) => {
                setYearPeriod(e.target.value);
              }}
            />
          )}
        </div>

        <div className="field-group">
          <label htmlFor="export-party" className="field-label">
            Party
          </label>
          {parties.length === 0 ? (
            <p className="field-label">No parties with trades in this period.</p>
          ) : (
            <select
              id="export-party"
              className="select-input"
              value={selectedPartyId}
              onChange={(e) => {
                setSelectedPartyId(e.target.value);
              }}
            >
              {parties.map((party) => (
                <option key={party.id} value={party.id}>
                  {party.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="field-group">
          <span className="field-label">Format</span>
          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn${fileFormat === 'pdf' ? ' segmented-btn--active' : ''}`}
              onClick={() => {
                setFileFormat('pdf');
              }}
            >
              PDF
            </button>
            <button
              type="button"
              className={`segmented-btn${fileFormat === 'excel' ? ' segmented-btn--active' : ''}`}
              onClick={() => {
                setFileFormat('excel');
              }}
            >
              Excel
            </button>
          </div>
        </div>

        <label className="row-inline" htmlFor="export-include-brokerage">
          <input
            id="export-include-brokerage"
            type="checkbox"
            checked={includeBrokerage}
            onChange={(e) => {
              setIncludeBrokerage(e.target.checked);
            }}
          />
          <span>Include brokerage</span>
        </label>

        {error && (
          <div className="feedback-banner feedback-banner--error" role="alert">
            {error}
          </div>
        )}
        {message && <div className="feedback-banner">{message}</div>}

        <button
          type="button"
          className="btn btn-primary btn-full"
          disabled={!selectedPartyId || generating}
          onClick={() => {
            void handleGenerate();
          }}
        >
          <Download size={18} aria-hidden="true" />
          <span>{generating ? 'Generating...' : 'Generate Report'}</span>
        </button>
      </section>
    </div>
  );
}
