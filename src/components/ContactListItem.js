// Contact List Item Component - Contact card with actions
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Avatar, Text, IconButton, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { spacing } from '../theme';

export function ContactListItem({ contact, onPress, onDelete }) {
    const theme = useTheme();

    const getPresenceColor = () => {
        return contact.presence === 'online' ? theme.colors.success : theme.colors.outline;
    };

    return (
        <TouchableOpacity
            style={[styles.container, { backgroundColor: theme.colors.surface }]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            {/* Avatar with presence indicator */}
            <View style={styles.avatarContainer}>
                {contact.avatarUrl ? (
                    <Avatar.Image source={{ uri: contact.avatarUrl }} size={55} />
                ) : (
                    <Avatar.Text
                        label={contact.name?.[0]?.toUpperCase() || '?'}
                        size={55}
                        style={{ backgroundColor: theme.colors.primary }}
                    />
                )}
                <View
                    style={[
                        styles.presenceIndicator,
                        { backgroundColor: getPresenceColor(), borderColor: theme.colors.surface },
                    ]}
                />
            </View>

            {/* Contact info */}
            <View style={styles.infoContainer}>
                <Text style={[styles.name, { color: theme.colors.onSurface }]} numberOfLines={1}>
                    {contact.name}
                </Text>
                <Text style={[styles.status, { color: theme.colors.outline }]} numberOfLines={1}>
                    {contact.status || 'Hey there! I am using WhatsApp Chat'}
                </Text>
            </View>

            {/* Actions */}
            <View style={styles.actionsContainer}>
                {/* Chat icon */}
                <IconButton
                    icon="message-text"
                    size={22}
                    iconColor={theme.colors.primary}
                    onPress={onPress}
                />
                {/* Delete icon */}
                <IconButton
                    icon="delete"
                    size={22}
                    iconColor={theme.colors.error}
                    onPress={onDelete}
                />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
    },
    avatarContainer: {
        position: 'relative',
    },
    presenceIndicator: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 14,
        height: 14,
        borderRadius: 7,
        borderWidth: 2,
    },
    infoContainer: {
        flex: 1,
        marginLeft: spacing.md,
    },
    name: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 2,
    },
    status: {
        fontSize: 14,
    },
    actionsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});

export default ContactListItem;
