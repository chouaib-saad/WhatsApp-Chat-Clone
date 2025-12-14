// Contacts Screen - Contact list with simplified add contact
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Appbar, FAB, useTheme, Text, Searchbar, Portal } from 'react-native-paper';
import { ref, onValue } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { ContactListItem } from '../components/ContactListItem';
import { DeleteContactDialog } from '../components/DeleteContactDialog';
import { AddContactDialog } from '../components/AddContactDialog';
import { spacing, shadows } from '../theme';

export function ContactsScreen({ navigation }) {
    const theme = useTheme();
    const { user } = useAuth();
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showSearch, setShowSearch] = useState(false);

    // Delete dialog state
    const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
    const [selectedContact, setSelectedContact] = useState(null);

    // Add contact dialog state
    const [addDialogVisible, setAddDialogVisible] = useState(false);

    // Feedback toast
    const [feedback, setFeedback] = useState({ visible: false, message: '' });

    const showFeedback = (message) => {
        setFeedback({ visible: true, message });
        setTimeout(() => setFeedback({ visible: false, message: '' }), 2500);
    };

    useEffect(() => {
        if (!user) return;

        const usersRef = ref(database, DB_PATHS.USERS);
        const unsubscribe = onValue(usersRef, (snapshot) => {
            if (snapshot.exists()) {
                const usersData = snapshot.val();
                const usersList = Object.values(usersData).filter(
                    (u) => u.id !== user.id
                );
                // Sort alphabetically
                usersList.sort((a, b) => a.name?.localeCompare(b.name));
                setContacts(usersList);
            } else {
                setContacts([]);
            }
            setLoading(false);
            setRefreshing(false);
        });

        return () => unsubscribe();
    }, [user]);

    const handleDelete = (contact) => {
        setSelectedContact(contact);
        setDeleteDialogVisible(true);
    };

    const handleContactPress = (contact) => {
        navigation.navigate('ChatThread', { contact });
    };

    const handleAddSuccess = (foundUser) => {
        showFeedback(`${foundUser.name} found! Starting chat...`);
        navigation.navigate('ChatThread', { contact: foundUser });
    };

    const filteredContacts = contacts.filter((contact) =>
        contact.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contact.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={[styles.emptyTitle, { color: theme.colors.onBackground }]}>
                No contacts yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: theme.colors.outline }]}>
                Add your first contact to start chatting!
            </Text>
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            {/* Header */}
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }} elevated>
                <Appbar.Content title="Contacts" titleStyle={styles.headerTitle} />
                <Appbar.Action
                    icon="magnify"
                    iconColor="#FFFFFF"
                    onPress={() => setShowSearch(!showSearch)}
                />
                <Appbar.Action
                    icon="qrcode-scan"
                    iconColor="#FFFFFF"
                    onPress={() => navigation.navigate('QRScanner')}
                />
            </Appbar.Header>

            {/* Search Bar */}
            {showSearch && (
                <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
                    <Searchbar
                        placeholder="Search contacts..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        style={[styles.searchbar, { backgroundColor: theme.colors.surfaceVariant }]}
                    />
                </View>
            )}

            {/* Contact List */}
            <FlatList
                data={filteredContacts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <ContactListItem
                        contact={item}
                        onPress={() => handleContactPress(item)}
                        onDelete={() => handleDelete(item)}
                    />
                )}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => setRefreshing(true)}
                        colors={[theme.colors.primary]}
                    />
                }
                ListEmptyComponent={!loading ? renderEmpty : null}
                contentContainerStyle={[
                    styles.listContent,
                    filteredContacts.length === 0 && styles.emptyListContent,
                ]}
                ItemSeparatorComponent={() => (
                    <View style={[styles.separator, { backgroundColor: theme.colors.divider }]} />
                )}
            />

            {/* Feedback Toast */}
            {feedback.visible && (
                <View style={[styles.toast, { backgroundColor: theme.colors.inverseSurface }]}>
                    <Text style={{ color: theme.colors.inverseOnSurface }}>{feedback.message}</Text>
                </View>
            )}

            {/* Delete Contact Dialog */}
            <DeleteContactDialog
                visible={deleteDialogVisible}
                onDismiss={() => setDeleteDialogVisible(false)}
                contact={selectedContact}
            />

            {/* Add Contact Dialog (simplified - email only) */}
            <AddContactDialog
                visible={addDialogVisible}
                onDismiss={() => setAddDialogVisible(false)}
                onSuccess={handleAddSuccess}
            />

            {/* FAB for adding contact by email */}
            <FAB
                icon="account-plus"
                label="Add by Email"
                style={[styles.fab, { backgroundColor: theme.colors.secondary }]}
                color="#FFFFFF"
                onPress={() => setAddDialogVisible(true)}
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
    },
    listContent: {
        paddingBottom: 100,
    },
    emptyListContent: {
        flexGrow: 1,
    },
    separator: {
        height: 0.5,
        marginLeft: 80,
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
    toast: {
        position: 'absolute',
        bottom: 80,
        alignSelf: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: 24,
    },
});

export default ContactsScreen;
