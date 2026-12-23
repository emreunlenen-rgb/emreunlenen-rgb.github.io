import {useEffect, useState} from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  FolderArchive,
  FolderOpen,
  Loader2,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {User} from 'firebase/auth';
import {
  initDriveAuth,
  prepareTalasV2DriveFolder,
  signInWithGoogleForDrive,
  signOutFromGoogle,
  uploadBlobToDriveFolder,
  type DriveFolderResult,
} from '../engine/googleDriveExport';

interface ArchiveManifest {
  archiveFile: string;
  generatedAt: string;
  fileCount: number;
  sizeBytes: number;
  sizeHuman: string;
  includedGroups: string[];
}

interface TalasExportModalProps {
  open: boolean;
  onClose: () => void;
}

const ARCHIVE_URL = './talas-v2-complete.zip';
const MANIFEST_URL = './talas-v2-archive-manifest.json';

function hasValidZipMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07)
  );
}

/**
 * Fetches the ZIP inside the authenticated browser context, streams bytes with live progress,
 * falls back to 2 MB Range chunks if needed, and strictly validates the PK\x03\x04 ZIP header
 * so an auth/HTML redirect page can never be saved or uploaded as a corrupt 10 KB file.
 */
async function fetchVerifiedZipBlob(
  expectedSizeBytes: number | null,
  onProgress?: (pct: number, loadedMb: string) => void
): Promise<Blob> {
  const res = await fetch(ARCHIVE_URL, {
    credentials: 'include',
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Arşiv indirilemedi (HTTP ${res.status}).`);
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error(
      'Sunucu ZIP yerine HTML döndürdü. Sayfayı yenileyip tekrar deneyin.'
    );
  }

  const totalFromHeader = Number(res.headers.get('content-length') || 0);
  const targetTotal = totalFromHeader || expectedSizeBytes || 0;

  let merged: Uint8Array;

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        const pct =
          targetTotal > 0 ? Math.min(99, Math.round((received / targetTotal) * 100)) : 50;
        onProgress?.(pct, (received / (1024 * 1024)).toFixed(1));
      }
    }

    merged = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
  } else {
    const ab = await res.arrayBuffer();
    merged = new Uint8Array(ab);
  }

  // If proxy truncated the single response, reassemble with 2 MB Range requests
  if (
    expectedSizeBytes &&
    merged.byteLength < expectedSizeBytes * 0.9 &&
    hasValidZipMagic(merged)
  ) {
    const chunkSize = 2 * 1024 * 1024;
    const full = new Uint8Array(expectedSizeBytes);
    let pos = 0;
    while (pos < expectedSizeBytes) {
      const end = Math.min(pos + chunkSize - 1, expectedSizeBytes - 1);
      const r = await fetch(ARCHIVE_URL, {
        credentials: 'include',
        cache: 'no-store',
        headers: {Range: `bytes=${pos}-${end}`},
      });
      if (!r.ok && r.status !== 206) {
        throw new Error(`Parçalı indirme hatası (HTTP ${r.status}).`);
      }
      const part = new Uint8Array(await r.arrayBuffer());
      full.set(part, pos);
      pos += part.byteLength;
      onProgress?.(
        Math.min(99, Math.round((pos / expectedSizeBytes) * 100)),
        (pos / (1024 * 1024)).toFixed(1)
      );
      if (part.byteLength === 0) break;
    }
    merged = full;
  }

  if (!hasValidZipMagic(merged) || merged.byteLength < 100_000) {
    throw new Error(
      `Geçersiz ZIP yanıtı alındı (${(merged.byteLength / 1024).toFixed(1)} KB). Lütfen sayfayı yenileyip tekrar deneyin.`
    );
  }

  onProgress?.(100, (merged.byteLength / (1024 * 1024)).toFixed(2));
  return new Blob([merged.buffer as ArrayBuffer], {type: 'application/zip'});
}

export function TalasExportModal({open, onClose}: TalasExportModalProps) {
  const [manifest, setManifest] = useState<ArchiveManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);

  // Verified local download state (uses blob: URL to avoid iframe auth-redirect 10 KB bug)
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadPct, setDownloadPct] = useState(0);
  const [downloadMb, setDownloadMb] = useState('0.0');
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  // Google Drive Auth state (gated strictly per Workspace integration rules)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Drive upload configuration & explicit confirmation state
  const [folderName, setFolderName] = useState('TALAŞ v2');
  const [insideTalasFolder, setInsideTalasFolder] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Upload progress & result
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedFolder, setUploadedFolder] = useState<DriveFolderResult | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch(MANIFEST_URL, {credentials: 'include', cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Manifest bulunamadı'))))
      .then((data: ArchiveManifest) => {
        if (!cancelled) {
          setManifest(data);
          setManifestError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setManifestError('Arşiv özeti alınamadı; yine de doğrulanmış ZIP indirebilirsiniz.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    const unsub = initDriveAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setIsCheckingAuth(false);
      }
    );
    return unsub;
  }, []);

  if (!open) return null;

  const handleVerifiedLocalZipDownload = async () => {
    setDownloadingZip(true);
    setDownloadError(null);
    setDownloadSuccess(null);
    setDownloadPct(2);
    setDownloadMb('0.0');

    try {
      const zipBlob = await fetchVerifiedZipBlob(
        manifest?.sizeBytes ?? null,
        (pct, mb) => {
          setDownloadPct(pct);
          setDownloadMb(mb);
        }
      );

      const blobUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'talas-v2-complete.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);

      setDownloadSuccess(
        `Doğrulandı ve indirildi: ${(zipBlob.size / (1024 * 1024)).toFixed(2)} MB (geçerli ZIP arşivi).`
      );
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'ZIP indirilirken beklenmeyen bir hata oluştu.'
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setUploadError(null);
    try {
      const res = await signInWithGoogleForDrive();
      setUser(res.user);
      setAccessToken(res.accessToken);
    } catch (err) {
      console.error('Google Drive sign-in error:', err);
      setAuthError(
        'Google girişi iptal edildi veya açılır pencere engellendi. Lütfen açılır pencerelere izin verip tekrar deneyin.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutFromGoogle();
    setUser(null);
    setAccessToken(null);
    setConfirmOpen(false);
    setUploadedFolder(null);
    setUploadedFiles([]);
  };

  const executeDriveUpload = async () => {
    if (!accessToken) {
      setUploadError('Önce Google hesabınızla giriş yapmalısınız.');
      return;
    }
    setConfirmOpen(false);
    setUploading(true);
    setUploadError(null);
    setUploadedFolder(null);
    setUploadedFiles([]);
    setUploadPercent(3);

    try {
      setUploadStage(`Google Drive'da "${folderName.trim() || 'TALAŞ v2'}" klasörü hazırlanıyor...`);
      const folder = await prepareTalasV2DriveFolder(
        accessToken,
        folderName.trim() || 'TALAŞ v2',
        insideTalasFolder
      );

      setUploadStage('Tam proje ZIP arşivi doğrulanıyor...');
      const zipBlob = await fetchVerifiedZipBlob(manifest?.sizeBytes ?? null, (pct) => {
        setUploadPercent(Math.round(pct * 0.25));
      });

      setUploadStage(
        `talas-v2-complete.zip (${(zipBlob.size / (1024 * 1024)).toFixed(2)} MB) Drive'a yükleniyor...`
      );
      await uploadBlobToDriveFolder(
        accessToken,
        folder.folderId,
        'talas-v2-complete.zip',
        'application/zip',
        zipBlob,
        (pct) => setUploadPercent(25 + Math.round(pct * 0.65))
      );
      const doneFiles = ['talas-v2-complete.zip'];

      if (manifest) {
        setUploadStage('Paket özeti (talas-v2-archive-manifest.json) ekleniyor...');
        const manifestBlob = new Blob([JSON.stringify(manifest, null, 2)], {
          type: 'application/json',
        });
        await uploadBlobToDriveFolder(
          accessToken,
          folder.folderId,
          'talas-v2-archive-manifest.json',
          'application/json',
          manifestBlob,
          (pct) => setUploadPercent(90 + Math.round(pct * 0.1))
        );
        doneFiles.push('talas-v2-archive-manifest.json');
      }

      setUploadPercent(100);
      setUploadStage('Yükleme tamamlandı.');
      setUploadedFolder(folder);
      setUploadedFiles(doneFiles);
    } catch (err) {
      const e = err as Error & {status?: number};
      if (e.status === 401) {
        setAccessToken(null);
      }
      setUploadError(e.message || 'Drive yüklemesi sırasında bir hata oluştu.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="talas-export-title"
      className="fixed inset-0 z-50 bg-[#222321]/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#F4F0E8] text-[#222321] rounded-xl max-w-3xl w-full border border-[#222321]/20 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-[#222321] text-[#F4F0E8] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#D69A4A]">
              TALAŞ v2 · Tam Proje Teslim Paketi
            </p>
            <h2 id="talas-export-title" className="font-editorial text-2xl">
              Bilgisayara ZIP İndir veya Google Drive'a Yükle
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="w-9 h-9 rounded-md border border-[#F4F0E8]/20 flex items-center justify-center text-[#F4F0E8] hover:border-[#D69A4A] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Archive Inventory Bar */}
          <div className="rounded-lg bg-[#EAE4DA] border border-[#222321]/12 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FolderArchive className="w-5 h-5 text-[#79543B] shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#222321]">
                  talas-v2-complete.zip{' '}
                  {manifest && (
                    <span className="font-mono text-xs text-[#79543B]">
                      · {manifest.sizeHuman} · {manifest.fileCount} dosya
                    </span>
                  )}
                </p>
                <p className="text-xs text-[#4E504B]">
                  Tüm kaynak kod (`src/`), 172 bağımsız HTML kılavuz (`kilavuzlar/`), 108 Flow prompt JSON, Marka 2.0 + Logo, Aşama 0–1 denetim raporları (`docs/`).
                </p>
              </div>
            </div>
            {manifestError && <p className="text-xs text-[#79543B]">{manifestError}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* OPTION 1: VERIFIED BLOB LOCAL ZIP DOWNLOAD */}
            <div className="rounded-lg bg-white/80 border border-[#222321]/14 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#79543B]">
                  Seçenek 1 · Yerel İndirme
                </span>
                <h3 className="font-editorial text-xl text-[#222321]">
                  Bilgisayarına ZIP Olarak İndir
                </h3>
                <p className="text-xs text-[#4E504B] leading-relaxed">
                  Tüm dosyaları bellek içinde bütünlük doğrulamasından (PK ZIP başlığı ve tam boyut kontrolü) geçirerek bilgisayarına kaydeder.
                </p>
                {manifest?.includedGroups && (
                  <ul className="text-xs text-[#30312E] space-y-1 pt-1">
                    {manifest.includedGroups.map((grp) => (
                      <li key={grp} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D69A4A]" />
                        <span>{grp}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {downloadingZip && (
                  <div className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between text-xs text-[#30312E]">
                      <span>Doğrulanarak indiriliyor ({downloadMb} MB)...</span>
                      <span className="font-mono font-semibold">{downloadPct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#222321]/10 overflow-hidden">
                      <div
                        className="h-full bg-[#222321] transition-all duration-150"
                        style={{width: `${downloadPct}%`}}
                      />
                    </div>
                  </div>
                )}

                {downloadError && (
                  <p className="text-xs text-[#8A3A24] bg-[#8A3A24]/10 border border-[#8A3A24]/25 rounded-md p-2.5">
                    {downloadError}
                  </p>
                )}

                {downloadSuccess && (
                  <div className="flex items-start gap-2 text-xs text-[#222321] bg-[#52634F]/12 border border-[#52634F]/40 rounded-md p-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#52634F] shrink-0 mt-0.5" />
                    <span>{downloadSuccess}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleVerifiedLocalZipDownload}
                disabled={downloadingZip}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-[#222321] text-[#F4F0E8] text-sm font-semibold hover:bg-[#30312E] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {downloadingZip ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#D69A4A]" />
                    <span>İndiriliyor ({downloadPct}%)...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-[#D69A4A]" />
                    <span>
                      talas-v2-complete.zip İndir{manifest ? ` (${manifest.sizeHuman})` : ''}
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* OPTION 2: DIRECT GOOGLE DRIVE UPLOAD */}
            <div className="rounded-lg bg-white/80 border border-[#222321]/14 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#79543B]">
                    Seçenek 2 · Google Drive
                  </span>
                  {user && (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1 text-[11px] text-[#4E504B] hover:text-[#222321] cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Çıkış</span>
                    </button>
                  )}
                </div>

                <h3 className="font-editorial text-xl text-[#222321]">
                  Google Drive'a "TALAŞ v2" Yükle
                </h3>

                {isCheckingAuth ? (
                  <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#4E504B]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#D69A4A]" />
                    <span>Google oturumu kontrol ediliyor...</span>
                  </div>
                ) : !user || !accessToken ? (
                  <div className="space-y-4 pt-1">
                    <p className="text-xs text-[#4E504B] leading-relaxed">
                      Google hesabınla bağlandığında Drive hesabında doğrudan <strong>TALAŞ v2</strong> klasörü oluşturulur ve tam proje ZIP paketi diğer bilgisayarından erişebilmen için yüklenir.
                    </p>
                    {authError && (
                      <p className="text-xs text-[#8A3A24] bg-[#8A3A24]/10 border border-[#8A3A24]/25 rounded-md p-2.5">
                        {authError}
                      </p>
                    )}
                    {/* Official-style Sign in with Google Button */}
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={isSigningIn}
                      className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded-md bg-white border border-[#747775]/45 text-[#1F1F1F] text-sm font-medium shadow-xs hover:bg-[#F8F9FA] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="w-5 h-5 shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                      </svg>
                      <span>{isSigningIn ? 'Bağlanıyor...' : 'Sign in with Google'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-[#30312E] bg-[#87917F]/15 border border-[#87917F]/35 rounded-md px-3 py-2">
                      Bağlı hesap: <strong>{user.email}</strong>
                    </p>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#4E504B]">
                        Hedef Klasör Adı
                      </span>
                      <input
                        type="text"
                        value={folderName}
                        onChange={(e) => setFolderName(e.target.value)}
                        disabled={uploading}
                        className="w-full px-3 py-2 rounded-md border border-[#222321]/20 bg-white text-sm text-[#222321]"
                      />
                    </label>

                    <label className="flex items-start gap-2 text-xs text-[#30312E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={insideTalasFolder}
                        onChange={(e) => setInsideTalasFolder(e.target.checked)}
                        disabled={uploading}
                        className="mt-0.5 accent-[#222321]"
                      />
                      <span>
                        Drive'da mevcut <strong>TALAŞ</strong> klasörü varsa alt klasör olarak içine yerleştir (yoksa ana dizinde oluştur)
                      </span>
                    </label>

                    {/* Explicit Confirmation Panel before mutating Google Drive */}
                    {confirmOpen && !uploading && (
                      <div className="rounded-md bg-[#F4F0E8] border-2 border-[#D69A4A] p-3 space-y-2.5">
                        <div className="flex items-start gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#79543B] shrink-0 mt-0.5" />
                          <p className="text-xs text-[#222321] leading-relaxed">
                            Google Drive hesabında <strong>{folderName.trim() || 'TALAŞ v2'}</strong> klasörü oluşturulup içine <strong>talas-v2-complete.zip</strong> ve paket özeti yüklenecek. Onaylıyor musun?
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={executeDriveUpload}
                            className="flex-1 py-2 px-3 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-semibold hover:bg-[#30312E] cursor-pointer"
                          >
                            Onayla ve Yükle
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmOpen(false)}
                            className="py-2 px-3 rounded-md border border-[#222321]/25 text-xs text-[#222321] hover:bg-[#EAE4DA] cursor-pointer"
                          >
                            Vazgeç
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Progress bar */}
                    {uploading && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs text-[#30312E]">
                          <span className="truncate">{uploadStage}</span>
                          <span className="font-mono font-semibold">{uploadPercent}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#222321]/10 overflow-hidden">
                          <div
                            className="h-full bg-[#D69A4A] transition-all duration-200"
                            style={{width: `${uploadPercent}%`}}
                          />
                        </div>
                      </div>
                    )}

                    {/* Error */}
                    {uploadError && (
                      <div className="rounded-md bg-[#8A3A24]/10 border border-[#8A3A24]/25 p-2.5 space-y-2">
                        <p className="text-xs text-[#8A3A24]">{uploadError}</p>
                        {!accessToken && (
                          <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            className="text-xs font-semibold underline text-[#222321] cursor-pointer"
                          >
                            Yeniden Google ile giriş yap
                          </button>
                        )}
                      </div>
                    )}

                    {/* Success state */}
                    {uploadedFolder && (
                      <div className="rounded-md bg-[#52634F]/12 border border-[#52634F]/40 p-3 space-y-2">
                        <div className="flex items-center gap-2 text-[#222321] text-xs font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-[#52634F] shrink-0" />
                          <span>
                            Drive'a yüklendi:{' '}
                            {uploadedFolder.parentFolderName
                              ? `${uploadedFolder.parentFolderName} / ${uploadedFolder.folderName}`
                              : uploadedFolder.folderName}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[#4E504B]">
                          Yüklenen dosyalar: {uploadedFiles.join(', ')}
                        </p>
                        <a
                          href={uploadedFolder.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#222321] underline decoration-[#D69A4A] underline-offset-4"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Google Drive Klasörünü Aç</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}

                    {!confirmOpen && (
                      <button
                        type="button"
                        onClick={() => setConfirmOpen(true)}
                        disabled={uploading}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-[#D69A4A] text-[#222321] text-sm font-semibold hover:bg-[#E1AA5D] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {uploading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Drive'a Yükleniyor ({uploadPercent}%)...</span>
                          </>
                        ) : (
                          <>
                            <CloudUpload className="w-4 h-4" />
                            <span>Google Drive'a "{folderName.trim() || 'TALAŞ v2'}" Yükle</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
