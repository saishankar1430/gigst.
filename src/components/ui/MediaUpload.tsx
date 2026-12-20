import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Paperclip,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  deleteStorageFile,
  sanitizeFileName,
  uploadFileWithProgress,
  validateUploadFile,
  type UploadResult,
} from '../../services/storageService';
import { Button } from './Button';

interface MediaUploadProps {
  label: string;
  helper?: string;
  kind: 'image' | 'attachment';
  storageFolder: string; // e.g. profileImages/students/{uid}
  currentUrl?: string;
  currentPath?: string;
  currentName?: string;
  aspectClass?: string;
  onUploaded: (result: UploadResult) => Promise<void> | void;
  onRemoved?: () => Promise<void> | void;
  compact?: boolean;
}

export function MediaUpload({
  label,
  helper,
  kind,
  storageFolder,
  currentUrl,
  currentPath,
  currentName,
  aspectClass = 'aspect-[16/9]',
  onUploaded,
  onRemoved,
  compact = false,
}: MediaUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError('');
    setSuccess('');
    if (!file) return;

    const invalid = validateUploadFile(file, kind);
    if (invalid) {
      setError(invalid);
      e.target.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setImgFailed(false);
    if (kind === 'image') {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setProgress(0);
    setError('');
    setSuccess('');

    try {
      const storagePath = `${storageFolder}/${Date.now()}_${sanitizeFileName(selectedFile.name)}`;
      const result = await uploadFileWithProgress({
        file: selectedFile,
        storagePath,
        kind,
        onProgress: setProgress,
      });
      await onUploaded(result);

      if (currentPath && currentPath !== result.path) {
        await deleteStorageFile(currentPath);
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setSuccess(`Uploaded ${result.fileName} (${result.sizeLabel})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    setError('');
    setSuccess('');
    if (selectedFile) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    try {
      if (currentPath) {
        await deleteStorageFile(currentPath);
      }
      await onRemoved?.();
      setSuccess('Removed uploaded file.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove file.');
    }
  };

  const displayUrl = previewUrl || (imgFailed ? '' : currentUrl);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-[#F6F5F2]">{label}</label>
        {helper && <span className="text-[11px] text-[#737781]">{helper}</span>}
      </div>

      {kind === 'image' && displayUrl && (
        <div className={`relative ${aspectClass} ${compact ? 'max-w-[140px]' : 'w-full max-w-md'} rounded-xl overflow-hidden bg-[#101114] border border-[#F6F5F2]/12`}>
          <img
            src={displayUrl}
            alt={label}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
          {previewUrl && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-[10px] font-semibold text-[#F5B441]">
              Preview — click Upload
            </span>
          )}
        </div>
      )}

      {kind === 'attachment' && (selectedFile || currentUrl) && (
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-xs text-[#D6D8DF]">
          <Paperclip className="h-4 w-4 text-[#48CBB4] shrink-0" />
          <span className="truncate flex-1">
            {selectedFile ? `Ready: ${selectedFile.name}` : currentName || 'Uploaded attachment'}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={
            kind === 'image'
              ? 'image/jpeg,image/png,image/webp,image/gif'
              : 'image/*,.pdf,.zip,.txt,.docx'
          }
          onChange={handleSelect}
          className="hidden"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {kind === 'image' ? <ImagePlus className="h-3.5 w-3.5" /> : <Paperclip className="h-3.5 w-3.5" />}
          <span>{currentUrl || selectedFile ? 'Replace' : kind === 'image' ? 'Choose image' : 'Choose file'}</span>
        </Button>

        {selectedFile && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={uploading}
            onClick={handleUpload}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? `Uploading ${progress}%…` : 'Upload now'}</span>
          </Button>
        )}

        {(currentUrl || selectedFile) && (onRemoved || selectedFile) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={uploading}
            onClick={handleRemove}
          >
            <Trash2 className="h-3.5 w-3.5 text-[#F04452]" />
            <span>{selectedFile ? 'Cancel' : 'Remove'}</span>
          </Button>
        )}
      </div>

      {uploading && (
        <div className="h-1.5 w-full max-w-md rounded-full bg-[#22252B] overflow-hidden">
          <div
            className="h-full bg-[#48CBB4] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <div className="flex items-start gap-1.5 text-xs text-[#F48A93]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-1.5 text-xs text-[#48C78E]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}
    </div>
  );
}
