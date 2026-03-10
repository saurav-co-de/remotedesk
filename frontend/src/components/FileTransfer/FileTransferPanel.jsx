import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { X, Upload, Download, File, CheckCircle } from 'lucide-react';
import { FileSender, FileReceiver } from '@/services/fileTransfer';
import toast from 'react-hot-toast';

const fileReceiver = new FileReceiver();

export default function FileTransferPanel({ sessionId, dataChannels, onClose }) {
  const [transfers, setTransfers] = useState([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const addTransfer = (transfer) => {
    setTransfers((t) => [...t, transfer]);
  };

  const updateTransfer = (id, updates) => {
    setTransfers((t) => t.map((tr) => tr.id === id ? { ...tr, ...updates } : tr));
  };

  // Listen to data channel for incoming files
  const channel = dataChannels?.file;
  if (channel) {
    channel.onmessage = (event) => {
      const result = fileReceiver.handleMessage(event.data);
      if (!result) return;

      if (result.type === 'meta') {
        addTransfer({ id: result.transferId, name: result.name, size: result.size, direction: 'in', progress: 0, status: 'receiving' });
      } else if (result.type === 'progress') {
        updateTransfer(result.transferId, { progress: result.progress });
      } else if (result.type === 'complete') {
        updateTransfer(result.transferId, { progress: 100, status: 'complete', url: result.url });
        toast.success(`Received: ${result.name}`);
      }
    };
  }

  const sendFiles = async (files) => {
    for (const file of files) {
      if (file.size > 2 * 1024 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 2GB limit`);
        continue;
      }

      const sender = new FileSender(dataChannels?.file, (progress) => {
        updateTransfer(sender.transferId, { progress });
      });

      addTransfer({ id: sender.transferId, name: file.name, size: file.size, direction: 'out', progress: 0, status: 'sending' });

      try {
        await sender.send(file);
        updateTransfer(sender.transferId, { status: 'complete', progress: 100 });
        toast.success(`Sent: ${file.name}`);
      } catch (err) {
        updateTransfer(sender.transferId, { status: 'error' });
        toast.error(`Failed to send: ${file.name}`);
      }
    }
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = [...e.dataTransfer.files];
    if (files.length) sendFiles(files);
  }, [dataChannels]);

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  };

  return (
    <motion.div
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: 'spring', damping: 25 }}
      className="w-80 flex flex-col border-l"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>File Transfer</span>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/5" style={{ color: 'var(--text-muted)' }}>
          <X size={15} />
        </button>
      </div>

      {/* Drop zone */}
      <div
        className="m-3 rounded-xl border-2 border-dashed flex flex-col items-center justify-center py-8 cursor-pointer transition-all"
        style={{
          borderColor: isDragOver ? 'var(--accent)' : 'var(--border)',
          background: isDragOver ? 'var(--accent-glow)' : 'var(--bg-elevated)',
        }}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload size={22} style={{ color: isDragOver ? 'var(--accent)' : 'var(--text-muted)' }} className="mb-2" />
        <p className="text-xs font-medium" style={{ color: isDragOver ? 'var(--accent)' : 'var(--text-secondary)' }}>
          Drop files or click to upload
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Max 2GB per file</p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => sendFiles([...e.target.files])}
        />
      </div>

      {/* Transfer list */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2">
        {transfers.length === 0 && (
          <p className="text-xs text-center mt-4" style={{ color: 'var(--text-muted)' }}>No transfers yet</p>
        )}
        {transfers.map((tr) => (
          <div key={tr.id} className="rounded-xl p-3" style={{ background: 'var(--bg-elevated)' }}>
            <div className="flex items-center gap-2 mb-2">
              {tr.direction === 'in' ? (
                <Download size={13} style={{ color: 'var(--success)', flexShrink: 0 }} />
              ) : (
                <Upload size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              )}
              <span className="text-xs font-medium truncate flex-1" style={{ color: 'var(--text-primary)' }}>
                {tr.name}
              </span>
              {tr.status === 'complete' && (
                <CheckCircle size={13} style={{ color: 'var(--success)', flexShrink: 0 }} />
              )}
            </div>
            <div className="w-full rounded-full overflow-hidden h-1" style={{ background: 'var(--border)' }}>
              <div
                className="h-1 rounded-full transition-all"
                style={{
                  width: `${tr.progress}%`,
                  background: tr.status === 'error' ? 'var(--danger)' : tr.status === 'complete' ? 'var(--success)' : 'var(--accent)',
                }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatSize(tr.size)}</span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {tr.status === 'complete' ? 'Done' : `${tr.progress}%`}
              </span>
            </div>
            {tr.status === 'complete' && tr.url && (
              <a
                href={tr.url}
                download={tr.name}
                className="text-xs block mt-1 hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                Download
              </a>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
