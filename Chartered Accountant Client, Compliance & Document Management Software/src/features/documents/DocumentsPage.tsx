import { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Eye, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DOCUMENT_CATEGORIES, type DocumentCategory } from '@/constants/branding';
import { db } from '@/database/db';
import { usePreferenceStore } from '@/stores/preference.store';
import type { DocumentRecord } from '@/types/models';
import { formatBytes, formatDate, generateId, todayISO } from '@/utils/format';

export function DocumentsPage() {
  const { financialYear } = usePreferenceStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [uploadCat, setUploadCat] = useState<DocumentCategory>('GST');
  const [uploadClientId, setUploadClientId] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{ record: DocumentRecord; text?: string; url?: string } | null>(null);

  const docs = useLiveQuery(() => db.documents.filter((d) => !d.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  const filtered = useMemo(
    () => docs.filter((d) => selectedCategory === 'all' || d.category === selectedCategory),
    [docs, selectedCategory],
  );

  const totalStorage = useMemo(() => docs.reduce((s, d) => s + (d.fileSize || 0), 0), [docs]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File exceeds 10 MB browser demo limit.');
      return;
    }
    const clientId = uploadClientId || clients[0]?.id || 'cl-0001';
    const id = generateId();
    const now = new Date().toISOString();
    try {
      await db.transaction('rw', [db.documents, db.documentBlobs], async () => {
        await db.documents.add({
          id,
          documentCode: `DOC-${String(docs.length + 1).padStart(4, '0')}`,
          name: file.name,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: 'Uploaded locally to IndexedDB (browser demo storage).',
          clientId,
          financialYear,
          category: uploadCat,
          fileType: file.name.split('.').pop()?.toUpperCase() || 'FILE',
          mimeType: file.type || 'application/octet-stream',
          fileSize: file.size,
          versionNumber: 1,
          uploadedById: 'emp-0001',
          uploadDate: todayISO(),
          tags: [uploadCat, financialYear],
          reviewStatus: 'Pending',
          hasBlob: true,
          createdAt: now,
          updatedAt: now,
          createdBy: 'emp-0001',
          updatedBy: 'emp-0001',
          isArchived: false,
        });
        await db.documentBlobs.put({ id, blob: file, mimeType: file.type, size: file.size, updatedAt: now });
      });
      toast.success(`Uploaded "${file.name}" to local IndexedDB`);
    } catch {
      toast.error('Failed to store document (browser quota may be full).');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const openPreview = async (doc: DocumentRecord) => {
    const blobRec = await db.documentBlobs.get(doc.id);
    if (!blobRec) {
      toast.info('Metadata-only demo record. Upload a file or open one of the 25 synthetic previewable files.');
      return;
    }
    if (blobRec.mimeType.startsWith('text/')) {
      const text = await blobRec.blob.text();
      setPreviewDoc({ record: doc, text });
    } else {
      const url = URL.createObjectURL(blobRec.blob);
      setPreviewDoc({ record: doc, url });
    }
  };

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  const downloadDoc = async (doc: DocumentRecord) => {
    const blobRec = await db.documentBlobs.get(doc.id);
    if (!blobRec) return toast.info('No local blob stored for this metadata record.');
    const url = URL.createObjectURL(blobRec.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Document Management System"
        description={`${docs.length} documents (${formatBytes(totalStorage)} metadata/local storage). Files stay locally in browser IndexedDB — no cloud sync.`}
        badge="Local IndexedDB"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select value={uploadClientId} onChange={(e) => setUploadClientId(e.target.value)} className="h-8 rounded border border-input bg-card px-2 text-xs">
              {clients.slice(0, 20).map((c) => <option key={c.id} value={c.id}>{c.tradeName}</option>)}
            </select>
            <select value={uploadCat} onChange={(e) => setUploadCat(e.target.value as DocumentCategory)} className="h-8 rounded border border-input bg-card px-2 text-xs">
              {DOCUMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input ref={fileRef} type="file" onChange={handleUpload} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
              <Upload className="h-3.5 w-3.5" /> Upload File
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setSelectedCategory('all')} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${selectedCategory === 'all' ? 'border-navy bg-navy text-white' : 'border-border bg-card'}`}>All</button>
        {DOCUMENT_CATEGORIES.map((cat) => (
          <button key={cat} type="button" onClick={() => setSelectedCategory(cat)} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${selectedCategory === cat ? 'border-navy bg-navy text-white' : 'border-border bg-card'}`}>
            {cat}
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        exportTitle="Document Register"
        exportFilename="poeage-ca-documents"
        columns={[
          { accessorKey: 'documentCode', header: 'ID' },
          { accessorKey: 'title', header: 'Document Title' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'fileType', header: 'Type' },
          { accessorKey: 'fileSize', header: 'Size', cell: ({ row }) => formatBytes(row.original.fileSize) },
          { accessorKey: 'uploadDate', header: 'Uploaded', cell: ({ row }) => formatDate(row.original.uploadDate) },
          { accessorKey: 'reviewStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.reviewStatus} /> },
          {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => openPreview(row.original)} className="rounded p-1 hover:bg-muted" title="Preview">
                  <Eye className="h-3.5 w-3.5 text-tealbrand" />
                </button>
                <button type="button" onClick={() => downloadDoc(row.original)} className="rounded p-1 hover:bg-muted" title="Download">
                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={!!previewDoc} onClose={closePreview} title={previewDoc?.record.title || 'Preview'} subtitle={previewDoc?.record.name} size="xl">
        {previewDoc?.text ? (
          <pre className="whitespace-pre-wrap rounded-md border border-border bg-muted/40 p-4 font-mono text-xs">{previewDoc.text}</pre>
        ) : previewDoc?.url && previewDoc.record.mimeType.startsWith('image/') ? (
          <img src={previewDoc.url} alt={previewDoc.record.title} className="max-h-[65vh] mx-auto rounded" />
        ) : previewDoc?.url && previewDoc.record.mimeType === 'application/pdf' ? (
          <iframe src={previewDoc.url} title={previewDoc.record.title} className="h-[65vh] w-full rounded border border-border" />
        ) : (
          <div className="p-8 text-center text-xs text-muted-foreground">Preview not supported for this binary format. Use Download instead.</div>
        )}
      </Modal>
    </div>
  );
}
