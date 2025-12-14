// Delete Contact Dialog - Confirmation dialog for contact deletion
import React, { useState } from 'react';
import { Platform } from 'react-native';
import { Dialog, Portal, Text, Button, useTheme } from 'react-native-paper';
import { ref, remove } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { spacing } from '../theme';

export function DeleteContactDialog({ visible, onDismiss, contact }) {
    const theme = useTheme();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleDismiss = () => {
        if (!loading) {
            setError('');
            onDismiss();
        }
    };

    const handleDelete = async () => {
        if (!contact) return;

        setLoading(true);
        setError('');

        try {
            await remove(ref(database, `${DB_PATHS.USERS}/${contact.id}`));
            setLoading(false);
            onDismiss();
        } catch (err) {
            setLoading(false);
            console.error('Error deleting contact:', err);
            setError(err.message || 'Failed to delete contact');
        }
    };

    return (
        <Portal>
            <Dialog
                visible={visible}
                onDismiss={handleDismiss}
                style={Platform.OS === 'web' ? { maxWidth: 400, alignSelf: 'center' } : {}}
            >
                <Dialog.Title>Delete Contact</Dialog.Title>
                <Dialog.Content>
                    <Text variant="bodyMedium">
                        Are you sure you want to delete {contact?.name}?
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.outline, marginTop: spacing.sm }}>
                        This will remove the contact from your list.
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

export default DeleteContactDialog;
