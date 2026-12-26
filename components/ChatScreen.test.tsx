import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { ChatScreen } from './ChatScreen';
import { ChatService } from '../services/ChatService';

vi.mock('../services/ChatService', () => ({
  ChatService: {
    getConversations: vi.fn(),
    getMessages: vi.fn(),
    sendMessage: vi.fn(),
    markAsRead: vi.fn(),
    createGroup: vi.fn(),
    getPublicGroups: vi.fn(),
    joinGroup: vi.fn(),
  },
}));

const mockChatUser = { id: 'user-1' };

vi.mock('./auth/SupabaseAuthProvider', () => ({
  useAuth: () => ({ user: mockChatUser }),
}));

vi.mock('../services/LanguageService', () => ({
  useLanguage: () => ({
    t: (_k: string, fallback?: string) => fallback || _k,
  }),
}));

vi.mock('./LanguageToggle', () => ({
  LanguageToggle: () => <div />,
}));

vi.mock('./TamilKeyboard', () => ({
  TamilKeyboard: () => <div />,
}));

function renderChat() {
  return render(
    <HelmetProvider>
      <ChatScreen />
    </HelmetProvider>
  );
}

describe('ChatScreen flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (ChatService.getConversations as any).mockResolvedValue([
      {
        id: 'chat-1',
        name: 'Adyar Neighbors',
        is_public: true,
        lastMessage: 'Hello',
        unread: 1,
        time: new Date().toISOString(),
      },
    ]);
    (ChatService.getMessages as any).mockResolvedValue([
      {
        id: 'm1',
        content: 'Vanakkam!',
        sender_id: 'user-2',
        chat_id: 'chat-1',
        is_read: false,
        created_at: new Date().toISOString(),
        profiles: { id: 'user-2', full_name: 'Priya' },
      },
    ]);
    (ChatService.markAsRead as any).mockResolvedValue(true);
    (ChatService.getPublicGroups as any).mockResolvedValue([
      { id: 'g-1', name: 'Mylapore Runners', description: 'Morning runs' },
    ]);
    (ChatService.joinGroup as any).mockResolvedValue(undefined);
    (ChatService.createGroup as any).mockResolvedValue('g-new');
  });

  it('loads chat messages and marks unread messages as read when selecting a conversation', async () => {
    renderChat();

    await waitFor(() => {
      expect(screen.getByText('Adyar Neighbors')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Adyar Neighbors'));

    await waitFor(() => {
      expect(ChatService.getMessages).toHaveBeenCalledWith('chat-1');
      expect(ChatService.markAsRead).toHaveBeenCalledWith(['m1']);
    });
  });

  it('opens Join Groups dialog and joins a public group', async () => {
    renderChat();

    fireEvent.click(screen.getByText('Join Groups'));

    await waitFor(() => {
      expect(screen.getByText('Mylapore Runners')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Join' }));

    await waitFor(() => {
      expect(ChatService.joinGroup).toHaveBeenCalledWith('g-1', 'user-1');
    });
  });

  it('opens Create Group dialog and creates a group', async () => {
    renderChat();

    fireEvent.click(screen.getAllByText('Create Group')[0]);

    fireEvent.change(screen.getByLabelText('Group Name'), { target: { value: 'Besant Beach Club' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Cleanups' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Group' }));

    await waitFor(() => {
      expect(ChatService.createGroup).toHaveBeenCalledWith('Besant Beach Club', 'Cleanups', 'user-1', true);
    });
  });
});
