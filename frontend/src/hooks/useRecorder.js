/**
 * useRecorder.js — Records the remote screen canvas as MP4
 */
import { useRef, useState, useCallback } from 'react';
import toast from 'react-hot-toast';

export function useRecorder(videoRef) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const start = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    // Capture the video element's stream
    const stream = video.captureStream(30);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const recorder = new MediaRecorder(stream, { mimeType });
    chunksRef.current = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `remotedesk-session-${Date.now()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Recording saved');
    };

    recorder.start(1000); // Collect chunks every second
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
    setRecordingTime(0);

    timerRef.current = setInterval(() => {
      setRecordingTime((t) => t + 1);
    }, 1000);

    toast.success('Recording started');
  }, [videoRef]);

  const stop = useCallback(() => {
    mediaRecorderRef.current?.stop();
    clearInterval(timerRef.current);
    setIsRecording(false);
    setRecordingTime(0);
  }, []);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return { isRecording, recordingTime: formatTime(recordingTime), start, stop };
}
