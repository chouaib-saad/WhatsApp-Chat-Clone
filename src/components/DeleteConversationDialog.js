// Delete Conversation Dialog - Confirmation for conversation deletion
import React, { useState } from 'react';
import { Platform } from 'react-native';
import { Dialog, Portal, Text, Button, useTheme } from 'react-native-paper';
import { ref, remove, update } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { spacing } from '../theme';

export function DeleteConversationDialog({ visible, onDismiss, thread, contactName }) {
    const theme = useTheme();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleDismiss = () => {
        if (!loading) {
            setError('');
            onDismiss();
        }
    };

    const handleDelete = async () => {
        if (!thread || !user) return;

        setLoading(true);
        setError('');

        try {
            // Remove the current user from participants (delete on their side only)
            const updatedParticipants = thread.participants?.filter(id => id !== user.id) || [];

            if (updatedParticipants.length === 0) {
                // If no participants left, delete the entire thread and messages
                await remove(ref(database, `${DB_PATHS.THREADS}/${thread.id}`));
                await remove(ref(database, `${DB_PATHS.MESSAGES}/${thread.id}`));
            } else {
                // Just remove current user from participants
                await update(ref(database, `${DB_PATHS.THREADS}/${thread.id}`), {
                    participants: updatedParticipants,
                });
            }

            setLoading(false);
            onDismiss();
        } catch (err) {
            setLoading(false);
            console.error('Error deleting conversation:', err);
            setError(err.message || 'Failed to delete conversation');
        }
    };

    return (
        <Portal>
            <Dialog
                visible={visible}
                onDismiss={handleDismiss}
                style={Platform.OS === 'web' ? { maxWidth: 400, alignSelf: 'center' } : {}}
            >
                <Dialog.Title>Delete Conversation</Dialog.Title>
                <Dialog.Content>
                    <Text variant="bodyMedium">
                        Are you sure you want to delete your conversation with {contactName}?
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.outline, marginTop: spacing.sm }}>
                        This will only delete the conversation on your side. The other person will still have their copy.
                    </Text>
                    {error ? (
                        <Text style={{ color: theme.colors.error, marginTop: spacing.sm }}>
                            {error}
                        </Text>
                    ) : null}
                </Dialog.Content>
                <Dialog.Actions>
                    <Button onPress={handleDismiss} disabled={loading}>
                        Cancel
                    </Button>
                    <Button
                        onPress={handleDelete}
                        textColor={theme.colors.error}
                        loading={loading}
                        disabled={loading}
                    >
                        Delete
                    </Button>
                </Dialog.Actions>
            </Dialog>
        </Portal>
    );
}

export default DeleteConversationDialog;
