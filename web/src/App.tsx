import { Navigate, Route, Routes } from 'react-router';
import { AuthPage } from './pages/AuthPage';
import { ChatPage } from './pages/ChatPage';
import { ChatProvider } from './stores/ChatProvider';
import { useSession } from './stores/session-store';

export function App() {
  const session = useSession();

  if (!session) {
    return (
      <>
        {/* Открытый диалог остался у прежнего аккаунта */}
        <Navigate to="/" replace />
        <AuthPage />
      </>
    );
  }

  return (
    <ChatProvider key={session.token} session={session}>
      <Routes>
        <Route path="/" element={<ChatPage />} />
        <Route path="/c/:id" element={<ChatPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ChatProvider>
  );
}
