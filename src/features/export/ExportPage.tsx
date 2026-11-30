import { format } from 'date-fns';
import { ArrowLeft, Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import type { Party } from '../../domain/models';
import {
  ALL_PARTIES_ID,
  type ExportFileFormat,
  type ExportPeriodMode,
} from '../../services';
import { saveAndShareExport } from '../../services/exports/fileSaver';
import { loadPreferences, savePreferences } from '../../services/preferences/preferencesService';

export function ExportPage() {
  const navigate = useNavigate();
  const services = useServices();
  const initialPrefs = loadPreferences();

  const [fileFormat, setFileFormat] = useState<ExportFileFormat>(initialPrefs.lastExportFormat);
  const [mode, setMode] = useState<ExportPeriodMode>('monthly');
  const [monthPeriod, setMonthPeriod] = useState(() => format(new Date(), 'yyyy-MM'));
  const [yearPeriod, setYearPeriod] = useState(() => format(new Date(), 'yyyy'));
  const [parties, setParties] = useState<Party[]>([]);
  const [hasTrades, setHasTrades] = useState(false);
  const [selectedPartyId, setSelectedPartyId] = useState<string>(ALL_PARTIES_ID);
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
        const [list, periodHasTrades] = await Promise.all([
          services.exports.listPartiesInPeriod(mode, activePeriod),
          services.exports.hasTradesInPeriod(mode, activePeriod),
        ]);
        if (!active) return;
        setParties(list);
        setHasTrades(periodHasTrades);
        if (
          selectedPartyId !== ALL_PARTIES_ID &&
          !list.some((p) => p.id === selectedPartyId)
        ) {
          setSelectedPartyId(ALL_PARTIES_ID);
        }
      } catch {
        if (active) {
          setParties([]);
          setHasTrades(false);
        }
      }
    };
    void loadParties();
    return () => {
      active = false;
    };
  }, [services, mode, activePeriod, selectedPartyId]);

  const handleGenerate = async () => {
    if (!hasTrades || generating) return;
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
        selectedPartyId || ALL_PARTIES_ID,
        includeBrokerage,
      );

      const safeParty = report.partyName.replace(/[^a-zA-Z0-9_-]+/g, '_');
      const ext = fileFormat === 'pdf' ? 'pdf' : 'xlsx';
      const filename = `VYPAR_${safeParty}_${report.periodLabel}.${ext}`;
      const blob =
        fileFormat === 'pdf'
          ? await services.exports.generatePdfBlob(report)
          : await services.exports.generateExcelBlob(report);

      const outcome = await saveAndShareExport(blob, filename);
      const savedNote = outcome.savedToDocuments ? ` (saved to Documents/VYPAR)` : '';
      setMessage(
        `Exported ${String(report.rows.length)} trade(s) for ${report.partyName}${savedNote}.`,
      );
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
          {!hasTrades ? (
            <p className="field-label">No trades recorded in this period.</p>
          ) : (
            <select
              id="export-party"
              className="select-input"
              value={selectedPartyId}
              onChange={(e) => {
                setSelectedPartyId(e.target.value);
              }}
            >
              <option value={ALL_PARTIES_ID}>All Parties</option>
              {parties.map((party) => (
                <option key={party.id} value={party.id}>
                  {party.name}
                </option>
              ))}
            </select>
          )}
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
          disabled={!hasTrades || generating}
          onClick={() => {
            void handleGenerate();
          }}
        >
          <Download size={18} aria-hidden="true" />
          <span>{generating ? 'Generating...' : 'Generate & Share Report'}</span>
        </button>
      </section>
    </div>
  );
}
