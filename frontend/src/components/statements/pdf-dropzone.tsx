'use client';

import {useCallback} from 'react';
import {useDropzone, type FileRejection} from 'react-dropzone';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {Upload, FileUp, Loader2} from 'lucide-react';
import {useUploadPdf} from '@/hooks/use-upload-pdf';
import {cn} from '@/lib/utils';

const MAX = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_BYTES ?? 10_485_760);

type Props = {
  onUploaded?: (statementId: string) => void;
};

export function PdfDropzone({onUploaded}: Props) {
  const t = useTranslations('Statements.uploadDialog');
  const tErr = useTranslations('Errors');
  const upload = useUploadPdf();

  const handleRejected = useCallback(
    (rejs: FileRejection[]) => {
      const first = rejs[0]?.errors[0]?.code;
      if (first === 'file-too-large') {
        toast.error(tErr('fileSize'));
      } else if (first === 'file-invalid-type') {
        toast.error(tErr('fileType'));
      } else {
        toast.error(tErr('generic'));
      }
    },
    [tErr]
  );

  const handleAccepted = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      try {
        const result = await upload.mutateAsync(file);
        onUploaded?.(result.id);
      } catch {
        // mutation hook already shows toast
      }
    },
    [upload, onUploaded]
  );

  const {getRootProps, getInputProps, isDragActive} = useDropzone({
    accept: {'application/pdf': ['.pdf'], 'text/csv': ['.csv']},
    multiple: false,
    maxSize: MAX,
    onDropRejected: handleRejected,
    onDropAccepted: handleAccepted,
    disabled: upload.isPending
  });

  const sizeMb = Math.round(MAX / 1_048_576);

  return (
    <div
      {...getRootProps()}
      className={cn(
        'group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border/60 bg-card px-8 py-16 text-center transition-all',
        'hover:border-accent/50 hover:bg-accent/5',
        isDragActive && 'border-accent bg-accent/10',
        upload.isPending && 'pointer-events-none opacity-70'
      )}
      data-active={isDragActive}
    >
      <input {...getInputProps()} aria-label="Upload PDF or CSV" />
      <span
        className={cn(
          'inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-border/60 bg-muted/40 text-muted-foreground transition-all group-hover:border-accent/40 group-hover:bg-accent/15 group-hover:text-accent',
          isDragActive && 'border-accent/40 bg-accent/15 text-accent'
        )}
      >
        {upload.isPending ? (
          <Loader2 className="h-6 w-6 animate-spin" />
        ) : isDragActive ? (
          <FileUp className="h-6 w-6" />
        ) : (
          <Upload className="h-6 w-6" />
        )}
      </span>
      <h3 className="mt-6 text-lg font-semibold tracking-tight">
        {upload.isPending
          ? t('uploading')
          : isDragActive
            ? t('dropping')
            : t('title')}
      </h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        {t('body')}
      </p>
      <p className="mt-3 text-xs text-muted-foreground/70">
        {t('maxSize')}: {sizeMb} MB · {t('onlyPdfCsv')}
      </p>
    </div>
  );
}
