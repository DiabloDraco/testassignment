import { useParams } from 'react-router';
import { Sidebar } from '../components/sidebar/Sidebar';
import { EmptyThread } from '../components/thread/EmptyThread';
import { ThreadView } from '../components/thread/ThreadView';

export function ChatPage() {
  const { id } = useParams();

  return (
    <div className={id ? 'chat has-thread' : 'chat'}>
      <Sidebar activeId={id} />
      {id ? <ThreadView key={id} id={id} /> : <EmptyThread />}
    </div>
  );
}
