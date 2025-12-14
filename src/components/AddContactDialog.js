// Simplified Add Contact Dialog - Add by email only
import React, { useState } from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { Dialog, Portal, Text, Button, TextInput, useTheme, ActivityIndicator } from 'react-native-paper';
import { ref, get, query, orderByChild, equalTo } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { spacing } from '../theme';

export function AddContactDialog({ visible, onDismiss, onSuccess }) {
    const theme = useTheme();
    const { user } = useAuth();

    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [foundUser, setFoundUser] = useState(null);

    const handleDismiss = () => {
        if (!loading) {
            setEmail('');
            setError('');
            setFoundUser(null);
            onDismiss();
        }
    };

    const handleSearch = async () => {
        if (!email.trim()) {
            setError('Please enter an email address');
            return;
        }

        if (email.toLowerCase() === user?.email?.toLowerCase()) {
            setError('You cannot add yourself as a contact');
            return;
        }

        setLoading(true);
        setError('');
        setFoundUser(null);

        try {
            // Search for user by email in Firebase
            const usersRef = ref(database, DB_PATHS.USERS);
            const snapshot = await get(usersRef);

            if (snapshot.exists()) {
                const users = snapshot.val();
                const found = Object.values(users).find(
                    (u) => u.email?.toLowerCase() === email.toLowerCase().trim()
                );

                if (found) {
                    setFoundUser(found);
                } else {
                    setError('No user found with this email');
                }
            } else {
                setError('No user found with this email');
            }
        } catch (err) {
            console.error('Error searching for user:', err);
            setError('Failed to search for user');
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        if (foundUser) {
            onSuccess?.(foundUser);
            handleDismiss();
        }
    };

    return (
        <Portal>
            <Dialog
                visible={visible}
                onDismiss={handleDismiss}
                style={Platform.OS === 'web' ? { maxWidth: 400, alignSelf: 'center' } : {}}
            >
                <Dialog.Title>Add Contact</Dialog.Title>
                <Dialog.Content>
                    <Text variant="bodyMedium" style={{ marginBottom: spacing.md }}>
                        Enter the email address of the person you want to add:
                    </Text>

                    <TextInput
                        mode="outlined"
                        label="Email Address"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        disabled={loading || !!foundUser}
                        left={<TextInput.Icon icon="email" />}
                        error={!!error}
                    />

                    {error ? (
                        <Text style={{ color: theme.colors.error, marginTop: spacing.sm }}>
                            {error}
                        </Text>
                    ) : null}

                    {loading && (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="small" color={theme.colors.primary} />
                            <Text style={{ marginLeft: spacing.sm, color: theme.colors.outline }}>
                                Searching...
                            </Text>
                        </View>
                    )}

                    {foundUser && (
                        <View style={[styles.foundContainer, { backgroundColor: theme.colors.primaryContainer }]}>
                            <Text style={[styles.foundTitle, { color: theme.colors.primary }]}>
                                User Found!
                            </Text>
                            <Text style={{ color: theme.colors.onPrimaryContainer }}>
                                {foundUser.name}
                            </Text>
                            <Text style={{ color: theme.colors.outline, fontSize: 12 }}>
                                {foundUser.email}
                            </Text>
                        </View>
                    )}
                </Dialog.Content>
                <Dialog.Actions>
                    <Button onPress={handleDismiss} disabled={loading}>
                        Cancel
                    </Button>
                    {foundUser ? (
                        <Button onPress={handleAdd} mode="contained">
                            Add Contact
                        </Button>
                    ) : (
                        <Button onPress={handleSearch} loading={loading} disabled={loading}>
                            Search
                        </Button>
                    )}
                </Dialog.Actions>
            </Dialog>
        </Portal>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
    },
    foundContainer: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: 12,
    },
    foundTitle: {
        fontWeight: '600',
        marginBottom: spacing.xs,
    },
});

export default AddContactDialog;
