// Create Group Screen - Modern styled group creation
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, TextInput as RNTextInput } from 'react-native';
import {
    Appbar,
    Button,
    Avatar,
    Checkbox,
    Text,
    useTheme,
    Chip,
    Snackbar,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ref, onValue, push, set } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { spacing, borderRadius } from '../theme';

export function CreateGroupScreen({ navigation }) {
    const theme = useTheme();
    const { user } = useAuth();

    const [groupName, setGroupName] = useState('');
    const [contacts, setContacts] = useState([]);
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!user) return;

        const usersRef = ref(database, DB_PATHS.USERS);
        const unsubscribe = onValue(usersRef, (snapshot) => {
            if (snapshot.exists()) {
                const usersData = snapshot.val();
                const usersList = Object.values(usersData).filter(
                    (u) => u.id !== user.id
                );
                setContacts(usersList);
            }
        });

        return () => unsubscribe();
    }, [user]);

    const toggleMember = (contactId) => {
        setSelectedMembers((prev) =>
            prev.includes(contactId)
                ? prev.filter((id) => id !== contactId)
                : [...prev, contactId]
        );
    };

    const handleCreateGroup = async () => {
        if (!groupName.trim()) {
            setError('Please enter a group name');
            return;
        }

        if (selectedMembers.length < 3) {
            setError('Please select at least 3 members');
            return;
        }

        try {
            setLoading(true);

            // Create group
            const groupsRef = ref(database, DB_PATHS.GROUPS);
            const newGroupRef = push(groupsRef);
            const groupId = newGroupRef.key;

            const allMembers = [user.id, ...selectedMembers];

            const groupData = {
                id: groupId,
                name: groupName.trim(),
                members: allMembers,
                createdBy: user.id,
                createdAt: Date.now(),
                avatarUrl: null,
            };

            await set(newGroupRef, groupData);

            // Create thread for this group
            await set(ref(database, `${DB_PATHS.THREADS}/${groupId}`), {
                id: groupId,
                participants: allMembers,
                isGroup: true,
                groupName: groupName.trim(),
                lastMessage: null,
                unreadCount: 0,
                background: 'default',
            });

            navigation.goBack();
        } catch (error) {
            console.error('Error creating group:', error);
            setError('Failed to create group');
        } finally {
            setLoading(false);
        }
    };

    const renderContact = ({ item }) => {
        const isSelected = selectedMembers.includes(item.id);

        return (
            <TouchableOpacity
                style={[
                    styles.contactItem,
                    { backgroundColor: isSelected ? theme.colors.primaryContainer : 'transparent' },
                ]}
                onPress={() => toggleMember(item.id)}
                activeOpacity={0.7}
            >
                {item.avatarUrl ? (
                    <Avatar.Image source={{ uri: item.avatarUrl }} size={50} />
                ) : (
                    <Avatar.Text
                        label={item.name?.[0]?.toUpperCase() || '?'}
                        size={50}
                        style={{ backgroundColor: theme.colors.primary }}
                    />
                )}
                <View style={styles.contactInfo}>
                    <Text style={[styles.contactName, { color: theme.colors.onBackground }]}>
                        {item.name}
                    </Text>
                    <Text style={[styles.contactStatus, { color: theme.colors.outline }]}>
                        {item.status || 'Available'}
                    </Text>
                </View>
                <Checkbox
                    status={isSelected ? 'checked' : 'unchecked'}
                    onPress={() => toggleMember(item.id)}
                    color={theme.colors.primary}
                />
            </TouchableOpacity>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            {/* Header */}
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                <Appbar.BackAction color="#FFFFFF" onPress={() => navigation.goBack()} />
                <Appbar.Content title="New Group" titleStyle={styles.headerTitle} />
            </Appbar.Header>

            {/* Group Name Input - Modern flat style */}
            <View style={[styles.inputSection, { borderBottomColor: theme.colors.outlineVariant }]}>
                <Avatar.Icon
                    icon="account-group"
                    size={60}
                    style={{ backgroundColor: theme.colors.primary }}
                />
                <View style={styles.inputContainer}>
                    <Text style={[styles.inputLabel, { color: theme.colors.outline }]}>
                        Group Name
                    </Text>
                    <RNTextInput
                        value={groupName}
                        onChangeText={setGroupName}
                        placeholder="Enter group name..."
                        placeholderTextColor={theme.colors.outline}
                        style={[styles.groupNameInput, { color: theme.colors.onBackground }]}
                    />
                </View>
            </View>

            {/* Selected Members */}
            {selectedMembers.length > 0 && (
                <View style={[styles.selectedContainer, { borderBottomColor: theme.colors.outlineVariant }]}>
                    <Text style={[styles.selectedTitle, { color: theme.colors.primary }]}>
                        {selectedMembers.length} member{selectedMembers.length > 1 ? 's' : ''} selected
                    </Text>
                    <FlatList
                        horizontal
                        data={selectedMembers}
                        keyExtractor={(item) => item}
                        renderItem={({ item }) => {
                            const contact = contacts.find((c) => c.id === item);
                            if (!contact) return null;
                            return (
                                <Chip
                                    style={[styles.memberChip, { backgroundColor: theme.colors.primaryContainer }]}
                                    textStyle={{ color: theme.colors.onPrimaryContainer }}
                                    onClose={() => toggleMember(item)}
                                    closeIconAccessibilityLabel="Remove"
                                    avatar={
                                        contact.avatarUrl ? (
                                            <Avatar.Image source={{ uri: contact.avatarUrl }} size={24} />
                                        ) : (
                                            <Avatar.Text
                                                label={contact.name?.[0]}
                                                size={24}
                                                style={{ backgroundColor: theme.colors.primary }}
                                            />
                                        )
                                    }
                                >
                                    {contact.name?.split(' ')[0]}
                                </Chip>
                            );
                        }}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipsContainer}
                    />
                </View>
            )}

            {/* Contacts List */}
            <View style={styles.sectionHeader}>
                <MaterialCommunityIcons name="account-multiple-plus" size={18} color={theme.colors.primary} />
                <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>
                    Add Members
                </Text>
            </View>

            <FlatList
                data={contacts}
                keyExtractor={(item) => item.id}
                renderItem={renderContact}
                contentContainerStyle={styles.listContent}
                ItemSeparatorComponent={() => (
                    <View style={[styles.separator, { backgroundColor: theme.colors.outlineVariant }]} />
                )}
            />

            {/* Create Button */}
            <View style={[styles.buttonContainer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outlineVariant }]}>
                <Button
                    mode="contained"
                    onPress={handleCreateGroup}
                    loading={loading}
                    disabled={loading || !groupName.trim() || selectedMembers.length < 3}
                    style={styles.createButton}
                    contentStyle={styles.buttonContent}
                    icon="check"
                >
                    Create Group
                </Button>
            </View>

            {/* Error Snackbar */}
            <Snackbar
                visible={!!error}
                onDismiss={() => setError('')}
                duration={3000}
                style={{ backgroundColor: theme.colors.error }}
            >
                {error}
            </Snackbar>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerTitle: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: '600',
    },
    inputSection: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.lg,
        borderBottomWidth: 1,
    },
    inputContainer: {
        flex: 1,
        marginLeft: spacing.md,
    },
    inputLabel: {
        fontSize: 12,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    groupNameInput: {
        fontSize: 18,
        padding: 0,
        margin: 0,
        fontWeight: '500',
    },
    selectedContainer: {
        padding: spacing.md,
        borderBottomWidth: 1,
    },
    selectedTitle: {
        fontSize: 13,
        marginBottom: spacing.sm,
        fontWeight: '600',
    },
    chipsContainer: {
        paddingVertical: spacing.xs,
    },
    memberChip: {
        marginRight: spacing.sm,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        paddingBottom: spacing.sm,
        gap: spacing.sm,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    listContent: {
        paddingBottom: 100,
    },
    contactItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
    },
    contactInfo: {
        flex: 1,
        marginLeft: spacing.md,
    },
    contactName: {
        fontSize: 16,
        fontWeight: '500',
    },
    contactStatus: {
        fontSize: 13,
        marginTop: 2,
    },
    separator: {
        height: 0.5,
        marginLeft: 80,
    },
    buttonContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: spacing.md,
        borderTopWidth: 1,
    },
    createButton: {
        borderRadius: borderRadius.md,
    },
    buttonContent: {
        paddingVertical: spacing.xs,
    },
});

export default CreateGroupScreen;
