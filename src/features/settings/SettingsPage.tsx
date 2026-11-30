import { ArrowLeft, Download, Smartphone, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import { useInstallPrompt } from '../../services/pwa/installPrompt';
import { toLocalDateKey } from '../../utils/dates/dateUtils';

export function SettingsPage() {
  const navigate = useNavigate();
  const services = useServices();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { canInstall, isInstalled, isIosSafari, promptInstall } = useInstallPrompt();

  const [clearStepOpen, setClearStepOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleBackup = async () => {
    setError(null);
    setMessage(null);
    const json = await services.backup.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wypar-backup-${toLocalDateKey(new Date())}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMessage('Backup downloaded.');
  };

  const handleRestoreFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setMessage(null);
    try {
      const text = await file.text();
      await services.backup.restoreBackup(text);
      setMessage('Backup restored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleClearAll = async () => {
    if (clearConfirmText.trim() !== 'CLEAR') return;
    setError(null);
    setMessage(null);
    await services.backup.clearAllData();
    setClearConfirmText('');
    setClearStepOpen(false);
    setMessage('All local data cleared.');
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
          <h1 className="page-title">Settings</h1>
        </div>
      </div>

      {(canInstall || isInstalled || isIosSafari) && (
        <section className="group-card">
          {canInstall ? (
            <button
              type="button"
              className="btn btn-accent btn-full"
              onClick={() => {
                void promptInstall();
              }}
            >
              <Smartphone size={18} aria-hidden="true" />
              <span>Install App</span>
            </button>
          ) : isInstalled ? (
            <div className="row-inline" style={{ justifyContent: 'space-between' }}>
              <span className="field-label">Status</span>
              <strong>App Installed</strong>
            </div>
          ) : (
            <p className="field-label">
              To install on iOS: tap Share, then Add to Home Screen.
            </p>
          )}
        </section>
      )}

      <section className="group-card">
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={() => {
            void handleBackup();
          }}
        >
          <Download size={18} aria-hidden="true" />
          <span>Backup data</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          aria-label="Restore backup file"
          onChange={(e) => {
            void handleRestoreFile(e);
          }}
        />
        <button
          type="button"
          className="btn btn-secondary btn-full"
          onClick={() => {
            fileInputRef.current?.click();
          }}
        >
          <Upload size={18} aria-hidden="true" />
          <span>Restore data</span>
        </button>

        <button
          type="button"
          className="btn btn-danger-outline btn-full"
          onClick={() => {
            setClearStepOpen((prev) => !prev);
          }}
        >
          <Trash2 size={18} aria-hidden="true" />
          <span>Clear all data</span>
        </button>

        {clearStepOpen && (
          <div className="field-group" role="alertdialog" aria-label="Confirm clear all data">
            <label htmlFor="clear-confirm-input" className="field-label">
              Type CLEAR to permanently erase all local records
            </label>
            <input
              id="clear-confirm-input"
              type="text"
              className="text-input"
              value={clearConfirmText}
              onChange={(e) => {
                setClearConfirmText(e.target.value);
              }}
              placeholder="CLEAR"
            />
            <div className="row-inline">
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={clearConfirmText.trim() !== 'CLEAR'}
                onClick={() => {
                  void handleClearAll();
                }}
              >
                Confirm Clear
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setClearStepOpen(false);
                  setClearConfirmText('');
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="feedback-banner feedback-banner--error" role="alert">
            {error}
          </div>
        )}
        {message && <div className="feedback-banner">{message}</div>}
      </section>
    </div>
  );
}
