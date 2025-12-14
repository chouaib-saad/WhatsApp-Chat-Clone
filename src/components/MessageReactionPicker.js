// Message Reaction Picker - WhatsApp-style reaction picker with actions
import React from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, Pressable, Dimensions } from 'react-native';
import { Text, useTheme, Surface } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { spacing, borderRadius } from '../theme';

const REACTIONS = [
    { emoji: '👍', name: 'like' },
    { emoji: '❤️', name: 'love' },
    { emoji: '😂', name: 'haha' },
    { emoji: '😮', name: 'wow' },
    { emoji: '😢', name: 'sad' },
    { emoji: '🙏', name: 'pray' },
];

export function MessageReactionPicker({
    visible,
    onDismiss,
    onReactionSelect,
    onCopy,
    onEdit,
    onDelete,
    message,
    isSent,
    position = { x: 0, y: 0 }
}) {
    const theme = useTheme();
    const screenWidth = Dimensions.get('window').width;

    // Calculate picker position
    const pickerWidth = 280;
    let left = position.x - pickerWidth / 2;
    if (left < 10) left = 10;
    if (left + pickerWidth > screenWidth - 10) left = screenWidth - pickerWidth - 10;

    const handleReaction = (emoji) => {
        onReactionSelect?.(emoji);
        onDismiss();
    };

    const handleAction = (action) => {
        switch (action) {
            case 'copy':
                onCopy?.();
                break;
            case 'edit':
                onEdit?.();
                break;
            case 'delete':
                onDelete?.();
                break;
        }
        onDismiss();
    };

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onDismiss}
        >
            <Pressable style={styles.overlay} onPress={onDismiss}>
                <Pressable
                    style={[
                        styles.container,
                        {
                            left,
                            top: position.y - 120,
                            backgroundColor: theme.dark ? '#1F2C34' : '#FFFFFF',
                        }
                    ]}
                    onPress={(e) => e.stopPropagation()}
                >
                    {/* Reactions Row */}
                    <View style={styles.reactionsRow}>
                        {REACTIONS.map((reaction) => (
                            <TouchableOpacity
                                key={reaction.name}
                                style={styles.reactionButton}
                                onPress={() => handleReaction(reaction.emoji)}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.reactionEmoji}>{reaction.emoji}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Divider */}
                    <View style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

                    {/* Action Buttons */}
                    <View style={styles.actionsRow}>
                        {/* Copy - only for text messages */}
                        {message?.type === 'text' && (
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={() => handleAction('copy')}
                            >
                                <MaterialCommunityIcons
                                    name="content-copy"
                                    size={20}
                                    color={theme.colors.onSurface}
                                />
                                <Text style={[styles.actionText, { color: theme.colors.onSurface }]}>
                                    Copy
                                </Text>
                            </TouchableOpacity>
                        )}

                        {/* Edit - only for sender's text messages */}
                        {isSent && message?.type === 'text' && (
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={() => handleAction('edit')}
                            >
                                <MaterialCommunityIcons
                                    name="pencil"
                                    size={20}
                                    color={theme.colors.onSurface}
                                />
                                <Text style={[styles.actionText, { color: theme.colors.onSurface }]}>
                                    Edit
                                </Text>
                            </TouchableOpacity>
                        )}

                        {/* Delete - only for sender */}
                        {isSent && (
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={() => handleAction('delete')}
                            >
                                <MaterialCommunityIcons
                                    name="delete"
                                    size={20}
                                    color={theme.colors.error}
                                />
                                <Text style={[styles.actionText, { color: theme.colors.error }]}>
                                    Delete
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    container: {
        position: 'absolute',
        borderRadius: borderRadius.lg,
        paddingVertical: spacing.sm,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
        minWidth: 280,
    },
    reactionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
    },
    reactionButton: {
        padding: spacing.xs,
        borderRadius: borderRadius.full,
    },
    reactionEmoji: {
        fontSize: 28,
    },
    divider: {
        height: 1,
        marginVertical: spacing.xs,
        marginHorizontal: spacing.sm,
    },
    actionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
    },
    actionButton: {
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
    },
    actionText: {
        fontSize: 12,
        marginTop: 4,
    },
});

export default MessageReactionPicker;
