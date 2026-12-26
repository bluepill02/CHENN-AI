import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ChatService } from './ChatService';
import { supabase } from './supabaseClient';

vi.mock('./supabaseClient', () => {
  const mockFrom = vi.fn();
  const mockRpc = vi.fn();
  return {
    supabase: {
      from: mockFrom,
      rpc: mockRpc,
      channel: vi.fn(),
      removeChannel: vi.fn(),
    },
  };
});

describe('ChatService permissions and RPCs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates groups via create_chat_group RPC instead of direct participant insert', async () => {
    (supabase.rpc as any).mockResolvedValue({ data: 'group-123', error: null });

    const groupId = await ChatService.createGroup('Chennai Foodies', 'Best spots', 'user-1', true);

    expect(groupId).toBe('group-123');
    expect(supabase.rpc).toHaveBeenCalledWith('create_chat_group', {
      p_name: 'Chennai Foodies',
      p_description: 'Best spots',
      p_is_public: true,
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it('starts direct chats via start_direct_chat RPC', async () => {
    (supabase.rpc as any).mockResolvedValue({ data: 'dm-456', error: null });

    const chatId = await ChatService.startDirectChat('user-1', 'user-2');

    expect(chatId).toBe('dm-456');
    expect(supabase.rpc).toHaveBeenCalledWith('start_direct_chat', {
      p_other_user_id: 'user-2',
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it('joins public groups strictly as member', async () => {
    const singleMock = vi.fn().mockResolvedValue({ data: null, error: null });
    const eqUserMock = vi.fn().mockReturnValue({ single: singleMock });
    const eqChatMock = vi.fn().mockReturnValue({ eq: eqUserMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqChatMock });
    const insertMock = vi.fn().mockResolvedValue({ error: null });

    (supabase.from as any).mockReturnValue({
      select: selectMock,
      insert: insertMock,
    });

    await ChatService.joinGroup('public-group-1', 'user-1');

    expect(insertMock).toHaveBeenCalledWith({
      chat_id: 'public-group-1',
      user_id: 'user-1',
      role: 'member',
    });
  });

  it('sends messages with explicit sender_id matching the caller', async () => {
    const singleMock = vi.fn().mockResolvedValue({
      data: { id: 'msg-1', content: 'Vanakkam', sender_id: 'user-1', chat_id: 'chat-1', is_read: false },
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const insertMock = vi.fn().mockReturnValue({ select: selectMock });

    (supabase.from as any).mockReturnValue({ insert: insertMock });

    const message = await ChatService.sendMessage('Vanakkam', 'chat-1', 'user-1');

    expect(insertMock).toHaveBeenCalledWith({
      content: 'Vanakkam',
      chat_id: 'chat-1',
      sender_id: 'user-1',
      is_read: false,
    });
    expect(message?.sender_id).toBe('user-1');
  });
});
