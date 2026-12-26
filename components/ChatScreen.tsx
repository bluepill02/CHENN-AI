import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from './auth/SupabaseAuthProvider';
import { useLanguage } from '../services/LanguageService';
import { ChatService, Message } from '../services/ChatService';
import { toast } from 'sonner';
import { Users, MessageCircle, Megaphone, Keyboard, Loader2, Send, ArrowLeft } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { TamilKeyboard } from './TamilKeyboard';
import { LanguageToggle } from './LanguageToggle';
import { ChatMessageSkeleton } from './SkeletonLoaders';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from './ui/dialog';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import SEO from './SEO';

export function ChatScreen() {
  const { user } = useAuth();
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [showTamilKeyboard, setShowTamilKeyboard] = useState(false);
  const { t } = useLanguage();

  // Conversations State
  const [conversations, setConversations] = useState<any[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);

  // Create Group State
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);

  const selectedChatIdRef = useRef<string | null>(null);
  const latestMessagesRequestRef = useRef(0);

  // Fetch conversations on mount
  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user]);

  // Fetch messages when chat is selected
  useEffect(() => {
    if (selectedChat) {
      selectedChatIdRef.current = selectedChat.id;
      setMessages([]);
      loadMessages(selectedChat.id);

      const interval = setInterval(() => {
        loadMessages(selectedChat.id, true);
      }, 5000);

      return () => {
        clearInterval(interval);
      };
    } else {
      selectedChatIdRef.current = null;
    }
  }, [selectedChat?.id]);

  const loadConversations = async () => {
    if (!user) return;
    setLoadingConversations(true);
    try {
      const data = await ChatService.getConversations(user.id);
      setConversations(data);
    } catch (error) {
      console.error('Failed to load conversations', error);
      toast.error('Failed to load chats');
    } finally {
      setLoadingConversations(false);
    }
  };

  const loadMessages = async (chatId: string, silent = false) => {
    const requestId = ++latestMessagesRequestRef.current;
    if (!silent) setLoading(true);
    try {
      const data = await ChatService.getMessages(chatId);
      // Discard stale response if user switched to another chat
      if (
        selectedChatIdRef.current !== chatId ||
        latestMessagesRequestRef.current !== requestId
      ) {
        return;
      }
      setMessages(data);

      // Mark unread messages from other users as read
      if (user) {
        const unreadIds = data
          .filter((m) => !m.is_read && m.sender_id !== user.id)
          .map((m) => m.id);
        if (unreadIds.length > 0) {
          const ok = await ChatService.markAsRead(unreadIds);
          if (ok && selectedChatIdRef.current === chatId) {
            setConversations((prev) =>
              prev.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c))
            );
          }
        }
      }
    } catch (error) {
      console.error('Failed to load messages', error);
    } finally {
      if (!silent && selectedChatIdRef.current === chatId) {
        setLoading(false);
      }
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !user || !selectedChat) return;
    setSending(true);
    try {
      await ChatService.sendMessage(newMessage.trim(), selectedChat.id, user.id);
      setNewMessage('');
      loadMessages(selectedChat.id, true);
    } catch (error) {
      console.error('Failed to send message', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!user || !newGroupName.trim()) return;

    setCreatingGroup(true);
    try {
      await ChatService.createGroup(newGroupName, newGroupDesc, user.id, true); // Defaulting to public for community groups
      toast.success('Group created successfully!');
      setIsCreateGroupOpen(false);
      setNewGroupName('');
      setNewGroupDesc('');
      loadConversations();
    } catch (error) {
      console.error('Failed to create group', error);
      toast.error('Failed to create group');
    } finally {
      setCreatingGroup(false);
    }
  };

  const getConversationIcon = (conversation: any) => {
    if (conversation.is_public || conversation.name) {
      if (conversation.image_url) {
        return (
          <Avatar className="w-10 h-10 border-2 border-white shadow-sm">
            <AvatarImage src={conversation.image_url} />
            <AvatarFallback>{conversation.name?.[0]}</AvatarFallback>
          </Avatar>
        );
      }
      return <Users className="w-10 h-10 text-orange-500 bg-orange-100 p-2 rounded-full" />;
    }
    return (
      <Avatar className="w-10 h-10 border-2 border-white shadow-sm">
        <AvatarImage src={conversation.image_url} />
        <AvatarFallback>{conversation.name?.[0]}</AvatarFallback>
      </Avatar>
    );
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Join Group State
  const [isJoinGroupOpen, setIsJoinGroupOpen] = useState(false);
  const [publicGroups, setPublicGroups] = useState<any[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');

  const fetchPublicGroups = async () => {
    setLoadingGroups(true);
    try {
      const groups = await ChatService.getPublicGroups();
      setPublicGroups(groups);
    } catch (error) {
      console.error('Failed to load public groups', error);
      toast.error('Failed to load groups');
    } finally {
      setLoadingGroups(false);
    }
  };

  const handleJoinGroup = async (group: any) => {
    if (!user) return;
    try {
      await ChatService.joinGroup(group.id, user.id);
      toast.success(`Joined ${group.name}!`);
      setIsJoinGroupOpen(false);
      loadConversations(); // Refresh chat list
    } catch (error) {
      console.error('Failed to join group', error);
      toast.error('Failed to join group');
    }
  };

  const filteredPublicGroups = publicGroups.filter(g =>
    g.name.toLowerCase().includes(groupSearchQuery.toLowerCase()) ||
    (g.description && g.description.toLowerCase().includes(groupSearchQuery.toLowerCase()))
  );

  const quickActions = [
    {
      icon: Users,
      label: 'Join Groups',
      color: 'text-blue-600 bg-blue-100',
      action: () => {
        setIsJoinGroupOpen(true);
        fetchPublicGroups();
      }
    },
    {
      icon: MessageCircle,
      label: 'Start Chat',
      color: 'text-green-600 bg-green-100',
      action: () => toast.info('User search coming soon!')
    },
    {
      icon: Megaphone,
      label: 'Create Group',
      color: 'text-red-600 bg-red-100',
      action: () => setIsCreateGroupOpen(true)
    }
  ];

  // ... (rest of the component)

  return (
    <div className="bg-[#FAF7F2] min-h-screen relative">
      <SEO
        title="Community Chat"
        description="Private and community group chats for Chennai neighborhoods."
        canonical="/chat"
        noindex
      />

      {/* Content */}
      <div className="relative z-10 pb-24 md:pb-8">
        {/* Header */}
        <header className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-orange-950 px-5 sm:px-8 py-6 md:mt-4 md:rounded-3xl shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-white text-2xl sm:text-3xl font-extrabold tracking-tight">{t('chat.title', 'Chat')}</h1>
            <LanguageToggle />
          </div>
          <p className="text-zinc-300 text-sm">{t('chat.subtitle', 'Stay connected with your community')}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-amber-300 text-xs font-medium">💬 {t('chat.keyboard', 'Tamil keyboard supported')}</span>
          </div>
        </header>

        {/* Quick actions */}
        <div className="px-4 sm:px-0 py-4">
          <div className="grid grid-cols-3 gap-3">
            {quickActions.map((action, index) => (
              <Button
                key={index}
                variant="outline"
                className="h-auto p-3 flex-col gap-1.5 bg-white border-stone-200/80 hover:border-orange-300 hover:bg-orange-50/50 rounded-2xl shadow-sm"
                onClick={action.action}
              >
                <action.icon className={`w-5 h-5 ${action.color.split(' ')[0]}`} />
                <span className="text-xs font-semibold text-zinc-700">{action.label}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* Active Chat Room or Conversations List */}
        {selectedChat ? (
          <div className="px-4 sm:px-0">
            <div className="bg-white rounded-2xl border border-stone-200/80 shadow-sm overflow-hidden flex flex-col h-[65vh]">
              {/* Chat Room Header */}
              <div className="px-4 py-3 border-b border-stone-100 flex items-center gap-3 bg-stone-50/60">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Back to chats"
                  onClick={() => setSelectedChat(null)}
                  className="rounded-xl"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                {getConversationIcon(selectedChat)}
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-zinc-900 truncate">{selectedChat.name || 'Chat'}</h2>
                  <p className="text-xs text-zinc-500">
                    {selectedChat.is_public ? 'Public Group' : 'Direct Chat'}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Toggle Tamil keyboard"
                  onClick={() => setShowTamilKeyboard((v) => !v)}
                  className="rounded-xl"
                >
                  <Keyboard className="w-5 h-5 text-orange-600" />
                </Button>
              </div>

              {/* Messages List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF7F2]/60">
                {loading ? (
                  <ChatMessageSkeleton />
                ) : messages.length === 0 ? (
                  <div className="text-center py-10 text-sm text-zinc-500">
                    No messages yet. Say Vanakkam! 🙏
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.sender_id === user?.id;
                    return (
                      <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            isMine
                              ? 'bg-orange-600 text-white rounded-br-sm'
                              : 'bg-white text-zinc-800 border border-stone-200/80 rounded-bl-sm'
                          }`}
                        >
                          {!isMine && msg.profiles?.full_name && (
                            <p className="text-[11px] font-semibold text-orange-600 mb-0.5">
                              {msg.profiles.full_name}
                            </p>
                          )}
                          <p className="leading-relaxed">{msg.content}</p>
                          <p className={`text-[10px] mt-1 ${isMine ? 'text-orange-100' : 'text-zinc-400'}`}>
                            {formatTime(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {showTamilKeyboard && (
                <div className="border-t border-stone-200 p-2 bg-white">
                  <TamilKeyboard
                    onKeyPress={(char: string) => setNewMessage((prev) => prev + char)}
                    onBackspace={() => setNewMessage((prev) => prev.slice(0, -1))}
                    onSpace={() => setNewMessage((prev) => prev + ' ')}
                    onClose={() => setShowTamilKeyboard(false)}
                  />
                </div>
              )}

              {/* Message Input Bar */}
              <div className="p-3 border-t border-stone-100 bg-white flex items-center gap-2">
                <Input
                  placeholder={t('chat.placeholder', 'Type your message...')}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  className="rounded-xl"
                />
                <Button
                  type="button"
                  aria-label="Send message"
                  onClick={sendMessage}
                  disabled={sending || !newMessage.trim()}
                  className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>
        ) : (
        /* Conversations list */
        <div className="px-4 sm:px-0 pb-20">
          <div className="space-y-2.5">
            {loadingConversations ? (
              <div className="text-center py-8 text-zinc-500">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-orange-500" />
                <p className="text-sm">Loading chats...</p>
              </div>
            ) : conversations.length === 0 ? (
              <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-stone-300">
                <p className="text-zinc-500 mb-2 text-sm">No conversations yet.</p>
                <Button variant="link" onClick={() => setIsCreateGroupOpen(true)} className="text-orange-600">
                  Create a Group
                </Button>
              </div>
            ) : (
              conversations.map((conversation) => (
                <Card
                  key={conversation.id}
                  className="p-4 bg-white border border-stone-200/80 shadow-sm hover:border-orange-300 hover:shadow-md transition-all cursor-pointer rounded-2xl"
                  onClick={() => setSelectedChat(conversation)}
                >
                  <div className="flex items-center gap-3">
                    {/* Avatar/Icon */}
                    <div className="relative">
                      {getConversationIcon(conversation)}
                      {conversation.isActive && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                      )}
                    </div>

                    {/* Conversation details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-gray-900 truncate">{conversation.name || 'Unnamed Chat'}</h3>
                          {conversation.is_public && (
                            <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs">
                              Public
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 flex-shrink-0">
                          {conversation.time ? formatTime(conversation.time) : ''}
                        </span>
                      </div>

                      <p className="text-sm text-gray-600 truncate mb-1">{conversation.lastMessage}</p>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {/* Members count if available */}
                        </div>

                        {conversation.unread > 0 && (
                          <div className="w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                            <span className="text-xs text-white">{conversation.unread}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
        )}
      </div>

      {/* Join Group Dialog */}
      <Dialog open={isJoinGroupOpen} onOpenChange={setIsJoinGroupOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Join Community Groups</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <Input
              placeholder="Search groups (e.g. Anna Nagar)"
              value={groupSearchQuery}
              onChange={(e) => setGroupSearchQuery(e.target.value)}
            />

            {loadingGroups ? (
              <div className="text-center py-8">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-500" />
              </div>
            ) : filteredPublicGroups.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No public groups found.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredPublicGroups.map(group => (
                  <div key={group.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div>
                      <h4 className="font-bold text-sm">{group.name}</h4>
                      <p className="text-xs text-gray-500">{group.description}</p>
                    </div>
                    <Button size="sm" onClick={() => handleJoinGroup(group)} className="bg-orange-500 text-white">
                      Join
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Group Dialog */}
      <Dialog open={isCreateGroupOpen} onOpenChange={setIsCreateGroupOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create New Group</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Group Name</Label>
              <Input id="name" value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="e.g. Mylapore Runners" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="desc">Description</Label>
              <Textarea id="desc" value={newGroupDesc} onChange={(e) => setNewGroupDesc(e.target.value)} placeholder="What's this group about?" />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleCreateGroup} disabled={creatingGroup} className="bg-orange-500 hover:bg-orange-600 text-white">
              {creatingGroup ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Group'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}