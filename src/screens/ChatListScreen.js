// Chat List Screen - Display all chat threads with dynamic unread counts
import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Pressable, Modal } from 'react-native';
import { Appbar, Avatar, Text, FAB, useTheme, Searchbar, Badge, Button } from 'react-native-paper';
import { ref, onValue, get } from 'firebase/database';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { DeleteConversationDialog } from '../components/DeleteConversationDialog';
import { spacing, borderRadius, shadows } from '../theme';
import { format, isToday, isYesterday } from 'date-fns';

// Memoized Thread Item Component for better performance
const ThreadItem = memo(({ 
    item, 
    participant, 
    unreadCount, 
    userId, 
    theme, 
    onPress, 
    onLongPress,
    formatTimestamp,
    getMessagePreview 
}) => {
    if (!participant) return null;

    const lastMessage = item.lastMessage;
    const isUnread = unreadCount > 0;

    return (
        <Pressable
            style={styles.threadItem}
            onPress={() => onPress(item)}
            onLongPress={() => onLongPress(item, participant)}
            delayLongPress={300}
        >
            {/* Avatar */}
            <View style={styles.avatarContainer}>
                {participant.avatarUrl ? (
                    <Avatar.Image source={{ uri: participant.avatarUrl }} size={55} />
                ) : (
                    <Avatar.Text
                        label={participant.name?.[0]?.toUpperCase() || '?'}
                        size={55}
                        style={{ backgroundColor: theme.colors.primary }}
                    />
                )}
                {item.isGroup && (
                    <View style={[styles.groupBadge, { backgroundColor: theme.colors.secondary }]}>
                        <Text style={styles.groupBadgeText}>G</Text>
                    </View>
                )}
            </View>

            {/* Content */}
            <View style={styles.contentContainer}>
                <View style={styles.headerRow}>
                    <Text
                        style={[
                            styles.name,
                            { color: theme.colors.onBackground },
                            isUnread && styles.unreadName
                        ]}
                        numberOfLines={1}
                    >
                        {participant.name}
                    </Text>
                    <Text
                        style={[
                            styles.timestamp,
                            { color: isUnread ? theme.colors.secondary : theme.colors.outline }
                        ]}
                    >
                        {formatTimestamp(lastMessage?.timestamp)}
                    </Text>
                </View>
                <View style={styles.messageRow}>
                    <View style={styles.messagePreviewContainer}>
                        {lastMessage?.senderId === userId && (
                            <Text style={[styles.messageStatus, { color: theme.colors.info }]}>
                                {lastMessage?.status === 'read' ? '✓✓ ' : '✓ '}
                            </Text>
                        )}
                        <Text
                            style={[
                                styles.messagePreview,
                                { color: theme.colors.outline },
                                isUnread && { color: theme.colors.onBackground, fontWeight: '500' }
                            ]}
                            numberOfLines={1}
                        >
                            {getMessagePreview(lastMessage)}
                        </Text>
                    </View>
                    {isUnread && (
                        <Badge style={[styles.unreadBadge, { backgroundColor: theme.colors.secondary }]}>
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </Badge>
                    )}
                </View>
            </View>
        </Pressable>
    );
});

export function ChatListScreen({ navigation }) {
    const theme = useTheme();
    const { user } = useAuth();
    const [threads, setThreads] = useState([]);
    const [users, setUsers] = useState({});
    const [groups, setGroups] = useState({});
    const [unreadCounts, setUnreadCounts] = useState({});
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showSearch, setShowSearch] = useState(false);

    // Delete conversation dialog state
    const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
    const [selectedThread, setSelectedThread] = useState(null);
    const [selectedContactName, setSelectedContactName] = useState('');

    // Bottom sheet menu state
    const [menuVisible, setMenuVisible] = useState(false);

    useEffect(() => {
        if (!user) return;

        // Fetch all users
        const usersRef = ref(database, DB_PATHS.USERS);
        const unsubscribeUsers = onValue(usersRef, (snapshot) => {
            if (snapshot.exists()) {
                setUsers(snapshot.val());
            }
        });

        // Fetch groups
        const groupsRef = ref(database, DB_PATHS.GROUPS);
        const unsubscribeGroups = onValue(groupsRef, (snapshot) => {
            if (snapshot.exists()) {
                setGroups(snapshot.val());
            }
        });

        // Fetch threads
        const threadsRef = ref(database, DB_PATHS.THREADS);
        const unsubscribeThreads = onValue(threadsRef, (snapshot) => {
            if (snapshot.exists()) {
                const allThreads = snapshot.val();
                const myThreads = Object.values(allThreads)
                    .filter((thread) =>
                        thread.participants && thread.participants.includes(user.id)
                    )
                    .sort((a, b) => {
                        const timeA = a.lastMessage?.timestamp || 0;
                        const timeB = b.lastMessage?.timestamp || 0;
                        return timeB - timeA;
                    });
                setThreads(myThreads);
            } else {
                setThreads([]);
            }
            setLoading(false);
            setRefreshing(false);
        });

        // Fetch all messages to calculate unread counts
        const messagesRef = ref(database, DB_PATHS.MESSAGES);
        const unsubscribeMessages = onValue(messagesRef, (snapshot) => {
            if (snapshot.exists()) {
                const allMessages = snapshot.val();
                const counts = {};

                Object.entries(allMessages).forEach(([threadId, messages]) => {
                    // Count messages that are NOT from current user AND NOT read
                    const unreadCount = Object.values(messages).filter(
                        (msg) => msg.senderId !== user.id && msg.status !== 'read'
                    ).length;
                    counts[threadId] = unreadCount;
                });

                setUnreadCounts(counts);
            }
        });

        return () => {
            unsubscribeUsers();
            unsubscribeGroups();
            unsubscribeThreads();
            unsubscribeMessages();
        };
    }, [user]);

    const formatTimestamp = useCallback((timestamp) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        if (isToday(date)) {
            return format(date, 'HH:mm');
        } else if (isYesterday(date)) {
            return 'Yesterday';
        }
        return format(date, 'dd/MM/yyyy');
    }, []);

    const getOtherParticipant = useCallback((thread) => {
        if (thread.isGroup) {
            return groups[thread.id] || { name: 'Group', avatarUrl: null };
        }
        const otherUserId = thread.participants?.find((id) => id !== user?.id);
        return otherUserId ? users[otherUserId] : null;
    }, [groups, users, user?.id]);

    const getMessagePreview = useCallback((message) => {
        if (!message) return 'No messages yet';
        switch (message.type) {
            case 'image':
                return '📷 Photo';
            case 'voice':
                return '🎤 Voice message';
            case 'file':
                return '📎 File';
            case 'location':
                return '📍 Location';
            default:
                return message.content?.substring(0, 35) + (message.content?.length > 35 ? '...' : '');
        }
    }, []);

    const handleThreadPress = useCallback((thread) => {
        const otherUser = getOtherParticipant(thread);
        if (otherUser) {
            navigation.navigate('ChatThread', {
                contact: otherUser,
                threadId: thread.id,
                isGroup: thread.isGroup || false
            });
        }
    }, [getOtherParticipant, navigation]);

    const handleThreadLongPress = useCallback((thread, participant) => {
        setSelectedThread(thread);
        setSelectedContactName(participant?.name || 'Unknown');
        setMenuVisible(true);
    }, []);

    const handleDeleteConversation = useCallback(() => {
        setMenuVisible(false);
        setDeleteDialogVisible(true);
    }, []);

    const filteredThreads = useMemo(() => {
        return threads.filter((thread) => {
            if (!searchQuery) return true;
            const participant = getOtherParticipant(thread);
            return participant?.name?.toLowerCase().includes(searchQuery.toLowerCase());
        });
    }, [threads, searchQuery, getOtherParticipant]);

    const renderItem = useCallback(({ item }) => {
        const participant = getOtherParticipant(item);
        return (
            <ThreadItem
                item={item}
                participant={participant}
                unreadCount={unreadCounts[item.id] || 0}
                userId={user?.id}
                theme={theme}
                onPress={handleThreadPress}
                onLongPress={handleThreadLongPress}
                formatTimestamp={formatTimestamp}
                getMessagePreview={getMessagePreview}
            />
        );
    }, [getOtherParticipant, unreadCounts, user?.id, theme, handleThreadPress, handleThreadLongPress, formatTimestamp, getMessagePreview]);

    const keyExtractor = useCallback((item) => item.id, []);

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            {/* App Bar */}
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }} elevated>
                <Appbar.Content
                    title="Chats"
                    titleStyle={styles.headerTitle}
                />
                <Appbar.Action
                    icon="magnify"
                    iconColor="#FFFFFF"
                    onPress={() => setShowSearch(!showSearch)}
                />
                <Appbar.Action
                    icon="account-group"
                    iconColor="#FFFFFF"
                    onPress={() => navigation.navigate('CreateGroup')}
                />
            </Appbar.Header>

            {/* Search Bar */}
            {showSearch && (
                <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
                    <Searchbar
                        placeholder="Search chats..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        style={[styles.searchbar, { backgroundColor: theme.colors.surfaceVariant }]}
                        inputStyle={styles.searchInput}
                    />
                </View>
            )}

            {/* Chat List */}
            <FlatList
                data={filteredThreads}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => setRefreshing(true)}
                        colors={[theme.colors.primary]}
                    />
                }
                contentContainerStyle={[
                    styles.listContent,
                    filteredThreads.length === 0 && styles.emptyListContent
                ]}
                ListEmptyComponent={
                    !loading && (
                        <View style={styles.emptyContainer}>
                            <Text style={[styles.emptyIcon]}>💬</Text>
                            <Text style={[styles.emptyTitle, { color: theme.colors.onBackground }]}>
                                No conversations yet
                            </Text>
                            <Text style={[styles.emptySubtitle, { color: theme.colors.outline }]}>
                                Start a new chat with your contacts!
                            </Text>
                        </View>
                    )
                }
                removeClippedSubviews={true}
                maxToRenderPerBatch={10}
                updateCellsBatchingPeriod={50}
                windowSize={10}
                initialNumToRender={10}
                getItemLayout={(data, index) => ({
                    length: 73,
                    offset: 73 * index,
                    index,
                })}
            />

            {/* Bottom Sheet Context Menu */}
            <Modal
                visible={menuVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setMenuVisible(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setMenuVisible(false)}
                >
                    <View style={[styles.bottomSheet, { backgroundColor: theme.colors.surface }]}>
                        <View style={styles.bottomSheetHeader}>
                            <Text style={[styles.bottomSheetTitle, { color: theme.colors.onSurface }]}>
                                {selectedContactName}
                            </Text>
                        </View>
                        <TouchableOpacity
                            style={styles.bottomSheetItem}
                            onPress={handleDeleteConversation}
                        >
                            <MaterialCommunityIcons name="delete" size={24} color={theme.colors.error} />
                            <Text style={[styles.bottomSheetItemText, { color: theme.colors.error }]}>
                                Delete Conversation
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.bottomSheetItem}
                            onPress={() => setMenuVisible(false)}
                        >
                            <MaterialCommunityIcons name="close" size={24} color={theme.colors.outline} />
                            <Text style={[styles.bottomSheetItemText, { color: theme.colors.outline }]}>
                                Cancel
                            </Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Modal>

            {/* Delete Conversation Dialog */}
            <DeleteConversationDialog
                visible={deleteDialogVisible}
                onDismiss={() => setDeleteDialogVisible(false)}
                thread={selectedThread}
                contactName={selectedContactName}
            />

            {/* FAB for new chat */}
            <FAB
                icon="message-plus"
                style={[styles.fab, { backgroundColor: theme.colors.secondary }]}
                color="#FFFFFF"
                onPress={() => navigation.navigate('Contacts')}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerTitle: {
        color: '#FFFFFF',
        fontSize: 22,
        fontWeight: '700',
    },
    searchContainer: {
        padding: spacing.sm,
    },
    searchbar: {
        elevation: 0,
        borderRadius: borderRadius.lg,
    },
    searchInput: {
        fontSize: 14,
    },
    listContent: {
        paddingVertical: spacing.xs,
    },
    emptyListContent: {
        flexGrow: 1,
    },
    threadItem: {
        flexDirection: 'row',
        padding: spacing.md,
        paddingVertical: spacing.sm + 4,
        borderBottomWidth: 0.5,
        borderBottomColor: '#E5E5E5',
    },
    avatarContainer: {
        position: 'relative',
    },
    groupBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 20,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    groupBadgeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '700',
    },
    contentContainer: {
        flex: 1,
        marginLeft: spacing.md,
        justifyContent: 'center',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    name: {
        fontSize: 16,
        fontWeight: '500',
        flex: 1,
    },
    unreadName: {
        fontWeight: '700',
    },
    timestamp: {
        fontSize: 12,
        marginLeft: spacing.sm,
    },
    messageRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    messagePreviewContainer: {
        flexDirection: 'row',
        flex: 1,
    },
    messageStatus: {
        fontSize: 14,
    },
    messagePreview: {
        fontSize: 14,
        flex: 1,
    },
    unreadBadge: {
        marginLeft: spacing.sm,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    emptyIcon: {
        fontSize: 64,
        marginBottom: spacing.md,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '600',
        marginBottom: spacing.sm,
    },
    emptySubtitle: {
        fontSize: 14,
        textAlign: 'center',
    },
    fab: {
        position: 'absolute',
        right: spacing.md,
        bottom: spacing.md,
        ...shadows.medium,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    bottomSheet: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: spacing.lg,
        paddingBottom: spacing.xl,
    },
    bottomSheetHeader: {
        alignItems: 'center',
        marginBottom: spacing.md,
        paddingBottom: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    bottomSheetTitle: {
        fontSize: 16,
        fontWeight: '600',
    },
    bottomSheetItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
    },
    bottomSheetItemText: {
        fontSize: 16,
        marginLeft: spacing.md,
    },
});

export default ChatListScreen;
