// Delete Account Dialog - Password confirmation dialog for account deletion
import React, { useState } from 'react';
import { Platform } from 'react-native';
import { Dialog, Portal, Text, Button, TextInput, useTheme } from 'react-native-paper';
import { ref, get, update } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { spacing } from '../theme';

export function DeleteAccountDialog({ visible, onDismiss }) {
    const theme = useTheme();
    const { user, deleteAccount } = useAuth();

    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleDismiss = () => {
        if (!loading) {
            setPassword('');
            setError('');
            onDismiss();
        }
    };

    const handleDelete = async () => {
        if (!password) {
            setError('Please enter your password');
            return;
        }

        setLoading(true);
        setError('');

        try {
            // First, update all messages from this user to show "Deleted User"
            const messagesRef = ref(database, DB_PATHS.MESSAGES);
            const messagesSnapshot = await get(messagesRef);

            if (messagesSnapshot.exists()) {
                const allThreads = messagesSnapshot.val();
                const updates = {};

                Object.entries(allThreads).forEach(([threadId, messages]) => {
                    Object.entries(messages).forEach(([messageId, message]) => {
                        if (message.senderId === user.id) {
                            updates[`${DB_PATHS.MESSAGES}/${threadId}/${messageId}/senderName`] = 'Deleted User';
                            updates[`${DB_PATHS.MESSAGES}/${threadId}/${messageId}/senderDeleted`] = true;
                        }
                    });
                });

                if (Object.keys(updates).length > 0) {
                    await update(ref(database), updates);
                }
            }

            // Now delete the account with password re-authentication
            await deleteAccount(password);
            // If successful, user will be logged out automatically
        } catch (err) {
            setLoading(false);
            console.error('Error deleting account:', err);
            if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
                setError('Incorrect password. Please try again.');
            } else {
                setError(err.message || 'Failed to delete account');
            }
        }
    };

    return (
        <Portal>
            <Dialog
                visible={visible}
                onDismiss={handleDismiss}
                style={Platform.OS === 'web' ? { maxWidth: 400, alignSelf: 'center' } : {}}
            >
                <Dialog.Title>Delete Account</Dialog.Title>
                <Dialog.Content>
                    <Text variant="bodyMedium" style={{ marginBottom: spacing.md }}>
                        This action is PERMANENT and cannot be undone. All your data will be deleted.
                    </Text>
                    <Text variant="bodyMedium" style={{ marginBottom: spacing.md, fontWeight: '600' }}>
                        Enter your password to confirm:
                    </Text>
                    <TextInput
                        mode="outlined"
                        label="Password"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        error={!!error}
                        disabled={loading}
                        left={<TextInput.Icon icon="lock" />}
                    />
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
                        Delete Forever
                    </Button>
                </Dialog.Actions>
            </Dialog>
        </Portal>
    );
}

export default DeleteAccountDialog;
