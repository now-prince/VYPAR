import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { ArrowLeft, Download, Moon, Share2, Sun, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import type { ThemeMode } from '../../domain/models';
import { APP_VERSION, type RestoreMode, type WyparBackup } from '../../services';
import { useInstallPrompt } from '../../services/pwa/installPrompt';
import { getSavedTheme, setAndPersistTheme } from '../../services/theme/themeService';

const BACKUP_FILENAME = `VYPAR_Backup_${APP_VERSION}.json`;

export function SettingsPage() {
  const navigate = useNavigate();
  const services = useServices();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { canInstall, isInstalled, isIosSafari, promptInstall } = useInstallPrompt();

  const [theme, setTheme] = useState<ThemeMode>(() => getSavedTheme());
  const [defaultBrokerageRate, setDefaultBrokerageRate] = useState('0.75');
  const [pendingBackup, setPendingBackup] = useState<WyparBackup | null>(null);
  const [clearStepOpen, setClearStepOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void services.brokerage
      .getSettings()
      .then((s) => {
        if (active) setDefaultBrokerageRate(String(s.defaultRatePercent));
      })
      .catch(() => {
        // Ignore transient errors if unmounted or local DB closed during teardown
      });
    return () => {
      active = false;
    };
  }, [services]);

  const handleSaveDefaultBrokerage = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const parsed = Number(defaultBrokerageRate);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
      setError('Brokerage percentage must be between 0 and 100.');
      return;
    }
    try {
      await services.brokerage.updateDefaultRate(parsed);
      setMessage(`Default brokerage set to ${String(parsed)}%.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update brokerage percentage.');
    }
  };

  const handleThemeChange = async (next: ThemeMode) => {
    setTheme(next);
    await setAndPersistTheme(next);
  };

  const handleShareBackup = async () => {
    if (busy) return;
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const json = await services.backup.exportBackupJson();
      if (Capacitor.isNativePlatform()) {
        const written = await Filesystem.writeFile({
          path: BACKUP_FILENAME,
          data: json,
          directory: Directory.Cache,
          encoding: Encoding.UTF8,
        });
        await Share.share({
          title: `VYPAR Backup ${APP_VERSION}`,
          files: [written.uri],
          dialogTitle: 'Share VYPAR Backup',
        });
        setMessage(`Shared ${BACKUP_FILENAME}.`);
      } else {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = BACKUP_FILENAME;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        setMessage(`Downloaded ${BACKUP_FILENAME}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not share backup.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setMessage(null);
    try {
      const text = await file.text();
      const validated = services.backup.validateBackup(text);
      setPendingBackup(validated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmRestore = async (mode: RestoreMode) => {
    if (!pendingBackup || busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await services.backup.restoreBackup(pendingBackup, mode);
      setPendingBackup(null);
      if (mode === 'merge') {
        setMessage(
          `Merged ${String(result.addedTrades)} new trade(s) (${String(result.skippedTrades)} duplicate(s) skipped).`,
        );
      } else {
        setMessage(
          `Restored ${String(result.addedTrades)} trade(s) (safety backup saved locally).`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setBusy(false);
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

      {/* Appearance: Light / Dark Theme */}
      <section className="group-card">
        <span className="field-label">Theme</span>
        <div className="segmented-control" role="group" aria-label="Theme">
          <button
            type="button"
            aria-pressed={theme === 'light'}
            className={`segmented-btn${theme === 'light' ? ' segmented-btn--active' : ''}`}
            onClick={() => {
              void handleThemeChange('light');
            }}
          >
            <span className="row-inline" style={{ justifyContent: 'center' }}>
              <Sun size={15} aria-hidden="true" />
              <span>Light</span>
            </span>
          </button>
          <button
            type="button"
            aria-pressed={theme === 'dark'}
            className={`segmented-btn${theme === 'dark' ? ' segmented-btn--active' : ''}`}
            onClick={() => {
              void handleThemeChange('dark');
            }}
          >
            <span className="row-inline" style={{ justifyContent: 'center' }}>
              <Moon size={15} aria-hidden="true" />
              <span>Dark</span>
            </span>
          </button>
        </div>
      </section>

      {/* Default Brokerage Percentage */}
      <form
        className="group-card"
        onSubmit={(e) => {
          void handleSaveDefaultBrokerage(e);
        }}
      >
        <div className="field-group">
          <label htmlFor="settings-brokerage-rate" className="field-label">
            Default brokerage (%)
          </label>
          <div className="row-inline">
            <input
              id="settings-brokerage-rate"
              type="number"
              step="0.01"
              min="0"
              max="100"
              className="text-input"
              value={defaultBrokerageRate}
              onChange={(e) => {
                setDefaultBrokerageRate(e.target.value);
              }}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Save
            </button>
          </div>
        </div>
      </form>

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
              <Download size={18} aria-hidden="true" />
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

      {/* Backup & Restore */}
      <section className="group-card">
        <button
          type="button"
          className="btn btn-primary btn-full"
          disabled={busy}
          onClick={() => {
            void handleShareBackup();
          }}
        >
          <Share2 size={18} aria-hidden="true" />
          <span>Share Backup</span>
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
          disabled={busy}
          onClick={() => {
            fileInputRef.current?.click();
          }}
        >
          <Upload size={18} aria-hidden="true" />
          <span>Restore Backup</span>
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

      <section className="detail-card">
        <div className="detail-row">
          <span className="detail-row-label">App Version</span>
          <span className="detail-row-value">VYPAR {APP_VERSION}</span>
        </div>
      </section>

      {pendingBackup && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-label="Restore backup options"
          onClick={() => {
            if (!busy) setPendingBackup(null);
          }}
        >
          <div
            className="modal-sheet"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <div className="modal-drag-pill" aria-hidden="true" />
            <h2 className="section-heading">Restore Backup</h2>
            <p className="field-label">
              {String(pendingBackup.data.trades.length)} trade(s),{' '}
              {String(pendingBackup.data.products.length)} product(s),{' '}
              {String(pendingBackup.data.parties.length)} party(ies)
            </p>
            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={busy}
              onClick={() => {
                void handleConfirmRestore('merge');
              }}
            >
              Merge With Existing Data
            </button>
            <button
              type="button"
              className="btn btn-danger-outline btn-full"
              disabled={busy}
              onClick={() => {
                void handleConfirmRestore('replace');
              }}
            >
              Replace Existing Data
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-full"
              disabled={busy}
              onClick={() => {
                setPendingBackup(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
