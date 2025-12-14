// Chat Thread Screen - Real-time messaging with reactions, message actions, and blocking
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    TouchableOpacity,
    Modal,
    Image,
    ImageBackground,
} from 'react-native';
import { Appbar, Avatar, useTheme, Text, IconButton, Menu, Button } from 'react-native-paper';
import { ref, onValue, push, set, update, remove } from 'firebase/database';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { ChatBubble } from '../components/ChatBubble';
import { Composer } from '../components/Composer';
import { TypingIndicator } from '../components/TypingIndicator';
import { BackgroundPicker } from '../components/BackgroundPicker';
import { MessageReactionPicker } from '../components/MessageReactionPicker';
import { ConfirmDialog, useConfirmDialog } from '../components/ConfirmDialog';
import { spacing, getBackgroundStyle } from '../theme';

export function ChatThreadScreen({ route, navigation }) {
    const theme = useTheme();
    const { user } = useAuth();
    const { contact, threadId: passedThreadId, isGroup } = route.params;

    const [messages, setMessages] = useState([]);
    const [isContactTyping, setIsContactTyping] = useState(false);
    const [realtimeContact, setRealtimeContact] = useState(contact);
    const [background, setBackground] = useState('default');
    const [customWallpaper, setCustomWallpaper] = useState(null);
    const [showBackgroundPicker, setShowBackgroundPicker] = useState(false);
    const [menuVisible, setMenuVisible] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);

    // Reaction picker state
    const [reactionPickerVisible, setReactionPickerVisible] = useState(false);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [pickerPosition, setPickerPosition] = useState({ x: 0, y: 0 });

    // Edit mode state
    const [editingMessage, setEditingMessage] = useState(null);

    // Blocking state
    const [isBlockedByContact, setIsBlockedByContact] = useState(false);
    const [hasBlockedContact, setHasBlockedContact] = useState(false);

    // Confirm dialog hook
    const { dialogProps, showDialog, hideDialog } = useConfirmDialog();

    // Toast/snackbar for copy feedback
    const [copyFeedback, setCopyFeedback] = useState(false);

    const flatListRef = useRef(null);

    // Generate or use passed thread ID
    const threadId = passedThreadId || [user?.id, contact.id].sort().join('_');

    // Listen to blocking status
    useEffect(() => {
        if (!user || isGroup) return;

        const blockedByContactRef = ref(database, `${DB_PATHS.USERS}/${contact.id}/${DB_PATHS.BLOCKED_USERS}/${user.id}`);
        const unsubscribeBlockedByContact = onValue(blockedByContactRef, (snapshot) => {
            setIsBlockedByContact(snapshot.exists() && snapshot.val() === true);
        });

        const hasBlockedRef = ref(database, `${DB_PATHS.USERS}/${user.id}/${DB_PATHS.BLOCKED_USERS}/${contact.id}`);
        const unsubscribeHasBlocked = onValue(hasBlockedRef, (snapshot) => {
            setHasBlockedContact(snapshot.exists() && snapshot.val() === true);
        });

        return () => {
            unsubscribeBlockedByContact();
            unsubscribeHasBlocked();
        };
    }, [user, contact.id, isGroup]);

    useEffect(() => {
        if (!user) return;

        if (!isGroup) {
            const contactRef = ref(database, `${DB_PATHS.USERS}/${contact.id}`);
            const unsubscribeContact = onValue(contactRef, (snapshot) => {
                if (snapshot.exists()) {
                    setRealtimeContact(snapshot.val());
                }
            });
            return () => unsubscribeContact();
        }
    }, [user, contact.id, isGroup]);

    useEffect(() => {
        if (!user) return;

        const messagesRef = ref(database, `${DB_PATHS.MESSAGES}/${threadId}`);
        const unsubscribeMessages = onValue(messagesRef, (snapshot) => {
            if (snapshot.exists()) {
                const messagesData = snapshot.val();
                const messagesList = Object.entries(messagesData).map(([id, data]) => ({
                    id,
                    ...data,
                }));
                setMessages(messagesList.sort((a, b) => a.timestamp - b.timestamp));

                messagesList.forEach((msg) => {
                    if (msg.senderId !== user.id && msg.status !== 'read') {
                        update(ref(database, `${DB_PATHS.MESSAGES}/${threadId}/${msg.id}`), {
                            status: 'read',
                        });
                    }
                });
            } else {
                setMessages([]);
            }
        });

        const typingRef = ref(database, `${DB_PATHS.TYPING}/${threadId}/${contact.id}`);
        const unsubscribeTyping = onValue(typingRef, (snapshot) => {
            if (snapshot.exists()) {
                const typingData = snapshot.val();
                const isTyping = typingData.isTyping && (Date.now() - typingData.timestamp < 3000);
                setIsContactTyping(isTyping);
            } else {
                setIsContactTyping(false);
            }
        });

        const threadRef = ref(database, `${DB_PATHS.THREADS}/${threadId}`);
        const unsubscribeBackground = onValue(threadRef, (snapshot) => {
            if (snapshot.exists()) {
                const threadData = snapshot.val();
                if (threadData.background) setBackground(threadData.background);
                if (threadData.customWallpaper) setCustomWallpaper(threadData.customWallpaper);
            }
        });

        return () => {
            unsubscribeMessages();
            unsubscribeTyping();
            unsubscribeBackground();
        };
    }, [user, contact.id, threadId]);

    // Block/Unblock functions
    const blockContact = () => {
        if (!user) return;

        showDialog({
            title: 'Block Contact',
            message: `Are you sure you want to block ${realtimeContact.name}? They won't be able to send you messages.`,
            confirmText: 'Block',
            confirmColor: 'error',
            onConfirm: async () => {
                try {
                    await set(
                        ref(database, `${DB_PATHS.USERS}/${user.id}/${DB_PATHS.BLOCKED_USERS}/${contact.id}`),
                        true
                    );
                } catch (error) {
                    console.error('Error blocking contact:', error);
                }
            },
        });
    };

    const unblockContact = async () => {
        if (!user) return;

        try {
            await remove(
                ref(database, `${DB_PATHS.USERS}/${user.id}/${DB_PATHS.BLOCKED_USERS}/${contact.id}`)
            );
        } catch (error) {
            console.error('Error unblocking contact:', error);
        }
    };

    const sendMessage = async (content, type = 'text', metadata = {}) => {
        if (!user || isBlockedByContact) return;

        try {
            const messagesRef = ref(database, `${DB_PATHS.MESSAGES}/${threadId}`);
            const newMessageRef = push(messagesRef);

            const message = {
                id: newMessageRef.key,
                threadId,
                senderId: user.id,
                senderName: user.name,
                type,
                content,
                timestamp: Date.now(),
                status: 'sent',
                ...metadata,
            };

            await set(newMessageRef, message);

            await update(ref(database, `${DB_PATHS.THREADS}/${threadId}`), {
                id: threadId,
                participants: isGroup ? contact.members : [user.id, contact.id],
                lastMessage: message,
                unreadCount: 1,
                isGroup: isGroup || false,
            });

            await handleTypingEnd();
        } catch (error) {
            console.error('Error sending message:', error);
        }
    };

    const handleTypingStart = async () => {
        if (!user || isBlockedByContact) return;
        try {
            await set(ref(database, `${DB_PATHS.TYPING}/${threadId}/${user.id}`), {
                isTyping: true,
                timestamp: Date.now(),
                userId: user.id,
                userName: user.name,
            });
        } catch (error) {
            console.error('Error setting typing:', error);
        }
    };

    const handleTypingEnd = async () => {
        if (!user) return;
        try {
            await remove(ref(database, `${DB_PATHS.TYPING}/${threadId}/${user.id}`));
        } catch (error) {
            console.error('Error clearing typing:', error);
        }
    };

    const handleMessageLongPress = (message, event) => {
        setSelectedMessage(message);
        const { pageX, pageY } = event.nativeEvent;
        setPickerPosition({ x: pageX, y: pageY });
        setReactionPickerVisible(true);
    };

    const handleReactionSelect = async (emoji) => {
        if (!selectedMessage || !user) return;

        try {
            const messageRef = ref(database, `${DB_PATHS.MESSAGES}/${threadId}/${selectedMessage.id}/reactions/${emoji}`);
            const currentReactions = selectedMessage.reactions?.[emoji] || [];

            if (currentReactions.includes(user.id)) {
                const newReactions = currentReactions.filter(id => id !== user.id);
                if (newReactions.length === 0) {
                    await remove(messageRef);
                } else {
                    await set(messageRef, newReactions);
                }
            } else {
                await set(messageRef, [...currentReactions, user.id]);
            }
        } catch (error) {
            console.error('Error adding reaction:', error);
        }
    };

    const handleCopy = async () => {
        if (selectedMessage?.content) {
            await Clipboard.setStringAsync(selectedMessage.content);
            setCopyFeedback(true);
            setTimeout(() => setCopyFeedback(false), 2000);
        }
    };

    const handleEdit = () => {
        if (selectedMessage) {
            setEditingMessage(selectedMessage);
        }
    };

    const handleEditComplete = async (messageId, newContent) => {
        try {
            await update(ref(database, `${DB_PATHS.MESSAGES}/${threadId}/${messageId}`), {
                content: newContent,
                edited: true,
                editedAt: Date.now(),
            });
            setEditingMessage(null);
        } catch (error) {
            console.error('Error editing message:', error);
        }
    };

    const handleCancelEdit = () => {
        setEditingMessage(null);
    };

    const handleDelete = () => {
        if (!selectedMessage) return;

        showDialog({
            title: 'Delete Message',
            message: 'Are you sure you want to delete this message?',
            confirmText: 'Delete',
            confirmColor: 'error',
            onConfirm: async () => {
                try {
                    await remove(ref(database, `${DB_PATHS.MESSAGES}/${threadId}/${selectedMessage.id}`));
                } catch (error) {
                    console.error('Error deleting message:', error);
                }
            },
        });
    };

    const handleBackgroundChange = async (backgroundId, customUri = null) => {
        try {
            const updateData = { background: backgroundId };

            // If custom wallpaper, save the URI too
            if (backgroundId === 'custom' && customUri) {
                updateData.customWallpaper = customUri;
                setCustomWallpaper(customUri);
            }

            await update(ref(database, `${DB_PATHS.THREADS}/${threadId}`), updateData);
            setShowBackgroundPicker(false);
        } catch (error) {
            console.error('Error updating background:', error);
        }
    };

    const getPresenceStatus = () => {
        if (isContactTyping) return 'typing...';
        if (realtimeContact.presence === 'online') return 'online';
        return 'offline';
    };

    const backgroundStyle = getBackgroundStyle(background, theme.dark, customWallpaper);

    const renderMessage = useCallback(({ item }) => (
        <ChatBubble
            message={item}
            isSent={item.senderId === user?.id}
            onLongPress={(event) => handleMessageLongPress(item, event)}
            onImagePress={item.type === 'image' ? () => setSelectedImage(item.content) : undefined}
        />
    ), [user?.id, handleMessageLongPress]);

    const keyExtractor = useCallback((item) => item.id, []);

    const renderBlockedBanner = () => {
        if (isBlockedByContact) {
            return (
                <View style={[styles.blockedBanner, { backgroundColor: theme.colors.errorContainer }]}>
                    <MaterialCommunityIcons name="block-helper" size={20} color={theme.colors.error} />
                    <Text style={[styles.blockedText, { color: theme.colors.onErrorContainer }]}>
                        You can no longer send messages to this conversation
                    </Text>
                </View>
            );
        }

        if (hasBlockedContact) {
            return (
                <View style={[styles.blockedBanner, { backgroundColor: theme.colors.surfaceVariant }]}>
                    <MaterialCommunityIcons name="block-helper" size={20} color={theme.colors.outline} />
                    <Text style={[styles.blockedText, { color: theme.colors.onSurfaceVariant }]}>
                        You blocked this contact
                    </Text>
                    <Button
                        mode="text"
                        onPress={unblockContact}
                        textColor={theme.colors.primary}
                        compact
                    >
                        Unblock
                    </Button>
                </View>
            );
        }

        return null;
    };

    const ChatBackground = backgroundStyle.type === 'gradient' ? (
        <LinearGradient colors={backgroundStyle.colors} style={styles.backgroundImage} />
    ) : backgroundStyle.type === 'wallpaper' ? (
        <Image source={{ uri: backgroundStyle.uri }} style={styles.backgroundImage} resizeMode="cover" />
    ) : (
        <View style={[styles.backgroundImage, { backgroundColor: backgroundStyle.backgroundColor }]} />
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            {/* Header */}
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                <Appbar.BackAction color="#FFFFFF" onPress={() => navigation.goBack()} />
                <TouchableOpacity style={styles.headerContent} onPress={() => { }}>
                    {realtimeContact.avatarUrl ? (
                        <Avatar.Image source={{ uri: realtimeContact.avatarUrl }} size={40} />
                    ) : (
                        <Avatar.Text label={realtimeContact.name?.[0] || '?'} size={40} />
                    )}
                    <View style={styles.headerText}>
                        <Text style={styles.headerTitle} numberOfLines={1}>{realtimeContact.name}</Text>
                        <Text style={styles.headerSubtitle}>{getPresenceStatus()}</Text>
                    </View>
                </TouchableOpacity>
                <Menu
                    visible={menuVisible}
                    onDismiss={() => setMenuVisible(false)}
                    anchor={
                        <Appbar.Action
                            icon="dots-vertical"
                            iconColor="#FFFFFF"
                            onPress={() => setMenuVisible(true)}
                        />
                    }
                >
                    <Menu.Item
                        leadingIcon="palette"
                        onPress={() => { setMenuVisible(false); setShowBackgroundPicker(true); }}
                        title="Change Background"
                    />
                    {!isGroup && (
                        hasBlockedContact ? (
                            <Menu.Item
                                leadingIcon="account-check"
                                onPress={() => { setMenuVisible(false); unblockContact(); }}
                                title="Unblock Contact"
                            />
                        ) : (
                            <Menu.Item
                                leadingIcon="block-helper"
                                onPress={() => { setMenuVisible(false); blockContact(); }}
                                title="Block Contact"
                                titleStyle={{ color: theme.colors.error }}
                            />
                        )
                    )}
                </Menu>
            </Appbar.Header>

            {/* Chat Area */}
            <KeyboardAvoidingView
                style={styles.keyboardAvoid}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
            >
                <View style={styles.chatContainer}>
                    {ChatBackground}
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={keyExtractor}
                        renderItem={renderMessage}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                        onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
                        style={styles.messagesList}
                        contentContainerStyle={styles.messagesContent}
                        showsVerticalScrollIndicator={false}
                        removeClippedSubviews={true}
                        maxToRenderPerBatch={15}
                        updateCellsBatchingPeriod={50}
                        windowSize={21}
                        initialNumToRender={20}
                    />
                    {isContactTyping && <TypingIndicator name={realtimeContact.name} />}
                </View>

                {/* Blocked Banner or Composer */}
                {isBlockedByContact ? (
                    renderBlockedBanner()
                ) : (
                    <View style={styles.composerContainer}>
                        {hasBlockedContact && renderBlockedBanner()}
                        <Composer
                            onSend={(content, type = 'text', metadata = {}) => sendMessage(content, type, metadata)}
                            onTypingStart={handleTypingStart}
                            onTypingEnd={handleTypingEnd}
                            threadId={threadId}
                            editingMessage={editingMessage}
                            onEditComplete={handleEditComplete}
                            onCancelEdit={handleCancelEdit}
                            disabled={hasBlockedContact}
                        />
                    </View>
                )}
            </KeyboardAvoidingView>

            {/* Copy Feedback Toast */}
            {copyFeedback && (
                <View style={[styles.toast, { backgroundColor: theme.colors.inverseSurface }]}>
                    <Text style={{ color: theme.colors.inverseOnSurface }}>Copied to clipboard</Text>
                </View>
            )}

            {/* Confirm Dialog */}
            <ConfirmDialog {...dialogProps} />

            {/* Reaction Picker */}
            <MessageReactionPicker
                visible={reactionPickerVisible}
                onDismiss={() => setReactionPickerVisible(false)}
                onReactionSelect={handleReactionSelect}
                onCopy={handleCopy}
                onEdit={handleEdit}
                onDelete={handleDelete}
                message={selectedMessage}
                isSent={selectedMessage?.senderId === user?.id}
                position={pickerPosition}
            />

            {/* Background Picker Modal */}
            <BackgroundPicker
                visible={showBackgroundPicker}
                onDismiss={() => setShowBackgroundPicker(false)}
                onSelect={handleBackgroundChange}
                selectedBackground={background}
                customWallpaper={customWallpaper}
            />

            {/* Image Viewer Modal */}
            <Modal visible={!!selectedImage} transparent animationType="fade">
                <View style={styles.imageViewerContainer}>
                    <TouchableOpacity style={styles.closeButton} onPress={() => setSelectedImage(null)}>
                        <IconButton icon="close" iconColor="#FFFFFF" size={28} />
                    </TouchableOpacity>
                    {selectedImage && (
                        <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
                    )}
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        ...(Platform.OS === 'web' && { height: '100vh', maxHeight: '100vh' }),
    },
    headerContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: spacing.sm,
    },
    headerText: {
        marginLeft: spacing.sm,
        flex: 1,
    },
    headerTitle: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '600',
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 13,
    },
    keyboardAvoid: {
        flex: 1,
        ...(Platform.OS === 'web' && { display: 'flex', flexDirection: 'column', overflow: 'hidden' }),
    },
    chatContainer: {
        flex: 1,
        position: 'relative',
        overflow: 'hidden',
    },
    backgroundImage: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
    },
    messagesList: {
        flex: 1,
    },
    messagesContent: {
        paddingVertical: spacing.sm,
        flexGrow: 1,
    },
    composerContainer: {
        flexShrink: 0,
        ...(Platform.OS === 'web' && { position: 'relative', bottom: 0, left: 0, right: 0 }),
    },
    blockedBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        gap: spacing.sm,
    },
    blockedText: {
        fontSize: 14,
        flex: 1,
        textAlign: 'center',
    },
    toast: {
        position: 'absolute',
        bottom: 100,
        alignSelf: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: 24,
    },
    imageViewerContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.95)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButton: {
        position: 'absolute',
        top: 50,
        right: 10,
        zIndex: 10,
    },
    fullImage: {
        width: '100%',
        height: '80%',
    },
});

export default ChatThreadScreen;
