import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Failed to encode file.'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
    };
    reader.onerror = () => {
      reject(new Error('Failed to read exported file.'));
    };
    reader.readAsDataURL(blob);
  });
}

export interface SaveExportResult {
  savedToDocuments: boolean;
  shared: boolean;
}

/**
 * Saves and opens/shares an exported PDF or Excel file.
 * Uses Capacitor Filesystem + Share on Android; triggers browser download on Web.
 */
export async function saveAndShareExport(
  blob: Blob,
  filename: string,
): Promise<SaveExportResult> {
  if (Capacitor.isNativePlatform()) {
    const base64Data = await blobToBase64(blob);
    let savedToDocuments = false;

    try {
      await Filesystem.writeFile({
        path: `VYPAR/${filename}`,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });
      savedToDocuments = true;
    } catch {
      // Scoped storage may restrict Documents on some Android versions; Cache + Share always works
    }

    const cached = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
    });

    await Share.share({
      title: filename,
      files: [cached.uri],
      dialogTitle: 'Save or Share Report',
    });

    return { savedToDocuments, shared: true };
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);

  return { savedToDocuments: false, shared: false };
}
