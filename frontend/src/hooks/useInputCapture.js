/**
 * useInputCapture.js
 *
 * Captures mouse + keyboard events from the viewer's canvas
 * and sends them to the host via the 'input' data channel.
 *
 * Coordinates are normalized (0-1) relative to canvas size,
 * then the host scales them to actual screen resolution.
 */
import { useEffect, useCallback, useRef } from 'react';

export function useInputCapture(canvasRef, sendData, sessionId, enabled = true) {
  const activeKeys = useRef(new Set());

  const getRelativeCoords = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  };

  const sendInput = useCallback(
    (type, payload) => {
      sendData('input', { type, sessionId, ...payload });
    },
    [sendData, sessionId]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    // Prevent context menu on right click
    const preventContext = (e) => e.preventDefault();

    const onMouseMove = (e) => {
      const coords = getRelativeCoords(e);
      sendInput('mouse-move', { ...coords, timestamp: Date.now() });
    };

    const onMouseDown = (e) => {
      e.preventDefault();
      const coords = getRelativeCoords(e);
      const btn = ['left', 'middle', 'right'][e.button] || 'left';
      sendInput('mouse-click', { ...coords, button: btn, type: 'down' });
    };

    const onMouseUp = (e) => {
      const coords = getRelativeCoords(e);
      const btn = ['left', 'middle', 'right'][e.button] || 'left';
      sendInput('mouse-click', { ...coords, button: btn, type: 'up' });
    };

    const onDblClick = (e) => {
      const coords = getRelativeCoords(e);
      sendInput('mouse-click', { ...coords, button: 'left', type: 'dblclick' });
    };

    const onWheel = (e) => {
      e.preventDefault();
      sendInput('mouse-scroll', { deltaX: e.deltaX, deltaY: e.deltaY });
    };

    const onKeyDown = (e) => {
      if (activeKeys.current.has(e.code)) return; // Skip repeat
      activeKeys.current.add(e.code);
      e.preventDefault();
      sendInput('key-down', {
        key: e.key,
        code: e.code,
        modifiers: { ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey },
      });
    };

    const onKeyUp = (e) => {
      activeKeys.current.delete(e.code);
      sendInput('key-up', { key: e.key, code: e.code });
    };

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('dblclick', onDblClick);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('contextmenu', preventContext);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('dblclick', onDblClick);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', preventContext);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      activeKeys.current.clear();
    };
  }, [canvasRef, enabled, sendInput]);
}
