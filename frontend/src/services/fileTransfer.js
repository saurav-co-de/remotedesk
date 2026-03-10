/**
 * fileTransfer.js — Chunked file transfer over WebRTC data channel
 */

const CHUNK_SIZE = 256 * 1024; // 256KB

export class FileSender {
  constructor(dataChannel, onProgress) {
    this.channel = dataChannel;
    this.onProgress = onProgress;
    this.transferId = `ft_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }

  async send(file) {
    const { transferId, channel } = this;
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

    // Send metadata
    channel.send(JSON.stringify({
      type: 'file:meta',
      transferId,
      name: file.name,
      size: file.size,
      mimeType: file.type,
      totalChunks,
    }));

    // Stream chunks
    const reader = file.stream().getReader();
    let buffer = new Uint8Array(0);
    let chunkIndex = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (value) {
        const combined = new Uint8Array(buffer.length + value.length);
        combined.set(buffer);
        combined.set(value, buffer.length);
        buffer = combined;
      }

      while (buffer.length >= CHUNK_SIZE || (done && buffer.length > 0)) {
        const chunk = buffer.slice(0, CHUNK_SIZE);
        buffer = buffer.slice(CHUNK_SIZE);

        // Wait for bufferedAmount to drain if needed
        while (channel.bufferedAmount > 16 * 1024 * 1024) {
          await new Promise((r) => setTimeout(r, 50));
        }

        channel.send(JSON.stringify({
          type: 'file:chunk',
          transferId,
          chunkIndex,
          data: Array.from(chunk), // JSON-safe
        }));

        chunkIndex++;
        this.onProgress?.(Math.round((chunkIndex / totalChunks) * 100));
      }

      if (done) break;
    }

    channel.send(JSON.stringify({ type: 'file:complete', transferId }));
    return transferId;
  }
}

export class FileReceiver {
  constructor() {
    this.transfers = new Map();
  }

  handleMessage(data) {
    const msg = JSON.parse(data);

    switch (msg.type) {
      case 'file:meta': {
        this.transfers.set(msg.transferId, {
          name: msg.name,
          size: msg.size,
          mimeType: msg.mimeType,
          totalChunks: msg.totalChunks,
          chunks: new Array(msg.totalChunks),
          receivedChunks: 0,
        });
        return { type: 'meta', transferId: msg.transferId, name: msg.name, size: msg.size };
      }

      case 'file:chunk': {
        const transfer = this.transfers.get(msg.transferId);
        if (!transfer) return null;
        transfer.chunks[msg.chunkIndex] = new Uint8Array(msg.data);
        transfer.receivedChunks++;
        const progress = Math.round((transfer.receivedChunks / transfer.totalChunks) * 100);
        return { type: 'progress', transferId: msg.transferId, progress };
      }

      case 'file:complete': {
        const transfer = this.transfers.get(msg.transferId);
        if (!transfer) return null;

        const totalLength = transfer.chunks.reduce((acc, c) => acc + c.length, 0);
        const combined = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of transfer.chunks) {
          combined.set(chunk, offset);
          offset += chunk.length;
        }

        const blob = new Blob([combined], { type: transfer.mimeType });
        const url = URL.createObjectURL(blob);
        this.transfers.delete(msg.transferId);

        return { type: 'complete', transferId: msg.transferId, name: transfer.name, url, blob };
      }

      default:
        return null;
    }
  }
}
