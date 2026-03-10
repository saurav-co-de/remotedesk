import {
  PhoneOff, MessageSquare, FolderOpen, BarChart2, Mouse,
  Maximize, Minimize, Circle, Video, VideoOff
} from 'lucide-react';
import clsx from 'clsx';

export default function SessionToolbar({
  connectionState, sessionId, stats, isRecording, recordingTime,
  inputEnabled, isFullscreen, showChat, showFiles,
  onEndSession, onToggleChat, onToggleFiles, onToggleStats,
  onToggleInput, onToggleFullscreen, onStartRecording, onStopRecording,
}) {
  const stateColors = {
    connected: 'var(--success)',
    connecting: 'var(--warning)',
    new: 'var(--text-muted)',
    failed: 'var(--danger)',
    disconnected: 'var(--danger)',
    closed: 'var(--text-muted)',
  };

  const stateLabel = {
    connected: 'Connected',
    connecting: 'Connecting...',
    new: 'Initializing',
    failed: 'Failed',
    disconnected: 'Disconnected',
    closed: 'Closed',
  };

  return (
    <div
      className="flex items-center px-4 py-2 gap-3 border-b shrink-0"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)', height: 48 }}
    >
      {/* Status */}
      <div className="flex items-center gap-2 mr-2">
        <span
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{
            background: stateColors[connectionState] || 'var(--text-muted)',
            boxShadow: connectionState === 'connected' ? `0 0 6px ${stateColors.connected}` : undefined,
          }}
        />
        <span className="text-xs mono" style={{ color: 'var(--text-secondary)' }}>
          {stateLabel[connectionState] || connectionState}
        </span>
      </div>

      {/* Session ID */}
      <span className="text-xs mono hidden sm:block" style={{ color: 'var(--text-muted)' }}>
        {sessionId?.slice(0, 16)}…
      </span>

      {/* Latency */}
      {stats?.roundTripTime !== undefined && (
        <span
          className="text-xs mono px-2 py-0.5 rounded"
          style={{
            background: 'var(--bg-elevated)',
            color: stats.roundTripTime < 100 ? 'var(--success)' : stats.roundTripTime < 200 ? 'var(--warning)' : 'var(--danger)',
          }}
        >
          {stats.roundTripTime}ms
        </span>
      )}

      <div className="flex-1" />

      {/* Tool buttons */}
      {[
        { icon: MessageSquare, label: 'Chat', action: onToggleChat, active: showChat },
        { icon: FolderOpen, label: 'Files', action: onToggleFiles, active: showFiles },
        { icon: Mouse, label: 'Input', action: onToggleInput, active: inputEnabled },
        { icon: BarChart2, label: 'Stats', action: onToggleStats },
        { icon: isFullscreen ? Minimize : Maximize, label: 'Fullscreen', action: onToggleFullscreen },
      ].map(({ icon: Icon, label, action, active }) => (
        <button
          key={label}
          onClick={action}
          title={label}
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
          style={{
            background: active ? 'var(--accent-glow)' : 'transparent',
            color: active ? 'var(--accent)' : 'var(--text-muted)',
          }}
        >
          <Icon size={15} />
        </button>
      ))}

      {/* Record button */}
      <button
        onClick={isRecording ? onStopRecording : onStartRecording}
        title={isRecording ? 'Stop recording' : 'Record session'}
        className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
        style={{
          background: isRecording ? 'rgba(244, 63, 94, 0.15)' : 'transparent',
          color: isRecording ? 'var(--danger)' : 'var(--text-muted)',
        }}
      >
        {isRecording ? <VideoOff size={15} /> : <Video size={15} />}
      </button>

      {/* End session */}
      <button
        onClick={onEndSession}
        title="End session"
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ml-2"
        style={{ background: 'var(--danger)', color: 'white' }}
      >
        <PhoneOff size={13} />
        End
      </button>
    </div>
  );
}
