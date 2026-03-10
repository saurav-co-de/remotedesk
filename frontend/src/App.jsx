import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Home from '@/pages/Home';
import Session from '@/pages/Session';
import Settings from '@/pages/Settings';
import AppLayout from '@/components/Layout/AppLayout';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#161820',
            color: '#e8eaf2',
            border: '1px solid #252836',
            borderRadius: '12px',
          },
        }}
      />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        {/* Session has its own full-screen layout */}
        <Route path="/session/:sessionId" element={<Session />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
