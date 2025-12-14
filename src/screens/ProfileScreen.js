// Profile Screen - User profile with QR Code for contact sharing
import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TextInput as RNTextInput, Modal, TouchableOpacity } from 'react-native';
import {
    Appbar,
    Button,
    Divider,
    useTheme,
    Text,
    IconButton,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { AvatarUploader } from '../components/AvatarUploader';
import { ConfirmDialog, useConfirmDialog } from '../components/ConfirmDialog';
import { DeleteAccountDialog } from '../components/DeleteAccountDialog';
import { QRCodeDisplay } from '../components/QRCodeDisplay';
import { spacing, borderRadius } from '../theme';

export function ProfileScreen() {
    const theme = useTheme();
    const navigation = useNavigation();
    const { user, logout, updateUserProfile } = useAuth();

    const [editing, setEditing] = useState(false);
    const [showQRCode, setShowQRCode] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        pseudo: user?.pseudo || '',
        phone: user?.phone || '',
        status: user?.status || 'Hey there! I am using WhatsApp Chat',
    });

    const { dialogProps, showDialog } = useConfirmDialog();
    const [feedback, setFeedback] = useState({ visible: false, message: '' });

    const showFeedback = (message) => {
        setFeedback({ visible: true, message });
        setTimeout(() => setFeedback({ visible: false, message: '' }), 2500);
    };

    const handleSave = async () => {
        if (!user) return;
        try {
            await updateUserProfile(user.id, formData);
            setEditing(false);
            showFeedback('Profile updated successfully!');
        } catch (error) {
            console.error('Error updating profile:', error);
            showFeedback('Failed to update profile');
        }
    };

    const handleCancel = () => {
        setFormData({
            name: user?.name || '',
            pseudo: user?.pseudo || '',
            phone: user?.phone || '',
            status: user?.status || '',
        });
        setEditing(false);
    };

    const handleAvatarUpload = async (url) => {
        if (!user) return;
        try {
            await updateUserProfile(user.id, { avatarUrl: url });
            showFeedback('Profile picture updated!');
        } catch (error) {
            console.error('Error updating avatar:', error);
            showFeedback('Failed to update profile picture');
        }
    };

    const handleLogout = () => {
        showDialog({
            title: 'Sign Out',
            message: 'Are you sure you want to sign out?',
            confirmText: 'Sign Out',
            confirmColor: 'error',
            onConfirm: logout,
        });
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                <Appbar.Content title="Profile" titleStyle={styles.headerTitle} />
                {editing ? (
                    <>
                        <Appbar.Action icon="close" iconColor="#FFFFFF" onPress={handleCancel} />
                        <Appbar.Action icon="check" iconColor="#FFFFFF" onPress={handleSave} />
                    </>
                ) : (
                    <Appbar.Action icon="pencil" iconColor="#FFFFFF" onPress={() => setEditing(true)} />
                )}
            </Appbar.Header>

            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.avatarSection}>
                    <AvatarUploader
                        currentAvatarUrl={user?.avatarUrl}
                        userId={user?.id || ''}
                        onUploadComplete={handleAvatarUpload}
                        size={120}
                    />
                    <View style={styles.nameRow}>
                        <Text style={[styles.userName, { color: theme.colors.onBackground }]}>
                            {user?.name}
                        </Text>
                        {user?.phoneVerified && (
                            <View style={styles.verifiedBadge}>
                                <MaterialCommunityIcons name="check-decagram" size={22} color="#25D366" />
                            </View>
                        )}
                    </View>
                    <Text style={[styles.userEmail, { color: theme.colors.outline }]}>
                        {user?.email}
                    </Text>
                    {user?.phoneVerified && (
                        <View style={styles.verifiedHint}>
                            <MaterialCommunityIcons name="shield-check" size={14} color="#25D366" />
                            <Text style={styles.verifiedHintText}>Verified Account</Text>
                        </View>
                    )}
                </View>

                <Divider />

                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>
                        Share Profile
                    </Text>
                    <View style={styles.qrActions}>
                        <TouchableOpacity
                            style={[styles.qrActionButton, { backgroundColor: '#E8F5E9' }]}
                            onPress={() => setShowQRCode(true)}
                        >
                            <MaterialCommunityIcons name="qrcode" size={32} color="#2E7D32" />
                            <Text style={[styles.qrActionText, { color: '#1B5E20' }]}>My QR Code</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.qrActionButton, { backgroundColor: '#E8F5E9' }]}
                            onPress={() => navigation.navigate('QRScanner')}
                        >
                            <MaterialCommunityIcons name="qrcode-scan" size={32} color="#2E7D32" />
                            <Text style={[styles.qrActionText, { color: '#1B5E20' }]}>Scan QR Code</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <Divider />

                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>
                        Account Information
                    </Text>

                    <View style={[styles.inputContainer, { borderBottomColor: theme.colors.outlineVariant }]}>
                        <MaterialCommunityIcons name="account" size={22} color={theme.colors.outline} />
                        <View style={styles.inputContent}>
                            <Text style={[styles.inputLabel, { color: theme.colors.outline }]}>Full Name</Text>
                            <RNTextInput
                                value={formData.name}
                                onChangeText={(v) => setFormData({ ...formData, name: v })}
                                editable={editing}
                                style={[styles.inputText, { color: theme.colors.onBackground }]}
                            />
                        </View>
                    </View>

                    <View style={[styles.inputContainer, { borderBottomColor: theme.colors.outlineVariant }]}>
                        <MaterialCommunityIcons name="at" size={22} color={theme.colors.outline} />
                        <View style={styles.inputContent}>
                            <Text style={[styles.inputLabel, { color: theme.colors.outline }]}>Pseudo</Text>
                            <RNTextInput
                                value={formData.pseudo}
                                onChangeText={(v) => setFormData({ ...formData, pseudo: v })}
                                editable={editing}
                                style={[styles.inputText, { color: theme.colors.onBackground }]}
                            />
                        </View>
                    </View>

                    <View style={[styles.inputContainer, { borderBottomColor: theme.colors.outlineVariant }]}>
                        <MaterialCommunityIcons name="phone" size={22} color={theme.colors.outline} />
                        <View style={styles.inputContent}>
                            <View style={styles.phoneLabelRow}>
                                <Text style={[styles.inputLabel, { color: theme.colors.outline }]}>Phone</Text>
                                {user?.phoneVerified ? (
                                    <View style={styles.verifiedTag}>
                                        <MaterialCommunityIcons name="check-circle" size={12} color="#25D366" />
                                        <Text style={styles.verifiedTagText}>Verified</Text>
                                    </View>
                                ) : (
                                    <View style={styles.notVerifiedTag}>
                                        <MaterialCommunityIcons name="alert-circle-outline" size={12} color="#F57C00" />
                                        <Text style={styles.notVerifiedTagText}>Not Verified</Text>
                                    </View>
                                )}
                            </View>
                            <View style={styles.phoneRow}>
                                <RNTextInput
                                    value={formData.phone}
                                    onChangeText={(v) => setFormData({ ...formData, phone: v })}
                                    editable={editing}
                                    keyboardType="phone-pad"
                                    style={[styles.inputText, { color: theme.colors.onBackground, flex: 1 }]}
                                />
                                {!user?.phoneVerified && formData.phone && (
                                    <TouchableOpacity
                                        style={styles.verifyButton}
                                        onPress={() => showDialog({
                                            title: 'Verify Phone Number',
                                            message: `Would you like to verify your phone number?\n\n+216 ${formData.phone.replace(/^0/, '')}\n\nA verification code will be sent to this number.`,
                                            confirmText: 'Verify',
                                            confirmColor: 'primary',
                                            onConfirm: () => navigation.navigate('PhoneVerification', { phone: formData.phone }),
                                        })}
                                    >
                                        <Text style={styles.verifyButtonText}>Verify</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    </View>

                    <View style={[styles.inputContainer, { borderBottomColor: theme.colors.outlineVariant }]}>
                        <MaterialCommunityIcons name="information" size={22} color={theme.colors.outline} />
                        <View style={styles.inputContent}>
                            <Text style={[styles.inputLabel, { color: theme.colors.outline }]}>Status</Text>
                            <RNTextInput
                                value={formData.status}
                                onChangeText={(v) => setFormData({ ...formData, status: v })}
                                editable={editing}
                                style={[styles.inputText, { color: theme.colors.onBackground }]}
                            />
                        </View>
                    </View>

                    <View style={[styles.inputContainer, { borderBottomColor: 'transparent' }]}>
                        <MaterialCommunityIcons name="email" size={22} color={theme.colors.outline} />
                        <View style={styles.inputContent}>
                            <Text style={[styles.inputLabel, { color: theme.colors.outline }]}>Email</Text>
                            <Text style={[styles.inputText, { color: theme.colors.outline }]}>
                                {user?.email || ''}
                            </Text>
                        </View>
                    </View>
                </View>

                <Divider />

                <View style={styles.section}>
                    <Button
                        mode="contained"
                        onPress={handleLogout}
                        style={styles.logoutButton}
                        contentStyle={styles.buttonContent}
                        icon="logout"
                    >
                        Sign Out
                    </Button>
                    <Button
                        mode="outlined"
                        onPress={() => setShowDeleteDialog(true)}
                        style={[styles.deleteButton, { borderColor: theme.colors.error }]}
                        contentStyle={styles.buttonContent}
                        textColor={theme.colors.error}
                        icon="delete-forever"
                    >
                        Delete Account
                    </Button>
                </View>
            </ScrollView>

            {feedback.visible && (
                <View style={[styles.toast, { backgroundColor: theme.colors.inverseSurface }]}>
                    <Text style={{ color: theme.colors.inverseOnSurface }}>{feedback.message}</Text>
                </View>
            )}

            <Modal
                visible={showQRCode}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowQRCode(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: theme.colors.onSurface }]}>My QR Code</Text>
                            <IconButton
                                icon="close"
                                size={24}
                                iconColor={theme.colors.onSurface}
                                onPress={() => setShowQRCode(false)}
                            />
                        </View>
                        <QRCodeDisplay user={user} size={220} />
                        <Text style={[styles.modalSubtitle, { color: theme.colors.outline }]}>{user?.name}</Text>
                        <Text style={[styles.modalEmail, { color: theme.colors.outline }]}>{user?.email}</Text>
                    </View>
                </View>
            </Modal>

            <ConfirmDialog {...dialogProps} />
            <DeleteAccountDialog visible={showDeleteDialog} onDismiss={() => setShowDeleteDialog(false)} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
    avatarSection: { alignItems: 'center', padding: spacing.xl },
    userName: { fontSize: 22, fontWeight: '700', marginTop: spacing.md },
    userEmail: { fontSize: 14, marginTop: spacing.xs },
    section: { padding: spacing.md },
    sectionTitle: { fontSize: 14, fontWeight: '600', marginBottom: spacing.md, textTransform: 'uppercase', letterSpacing: 0.5 },
    qrActions: { flexDirection: 'row', justifyContent: 'space-around', gap: spacing.md },
    qrActionButton: { flex: 1, alignItems: 'center', padding: spacing.lg, borderRadius: 16 },
    qrActionText: { marginTop: spacing.sm, fontSize: 13, fontWeight: '600' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, marginHorizontal: spacing.xs },
    inputContent: { flex: 1, marginLeft: spacing.md },
    inputLabel: { fontSize: 12, marginBottom: 2 },
    inputText: { fontSize: 16, padding: 0, margin: 0 },
    logoutButton: { marginBottom: spacing.md, borderRadius: borderRadius.md },
    deleteButton: { borderRadius: borderRadius.md },
    buttonContent: { paddingVertical: spacing.xs },
    toast: { position: 'absolute', bottom: 30, alignSelf: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 24 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: '85%', maxWidth: 350, borderRadius: 20, padding: spacing.lg, alignItems: 'center' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: spacing.md },
    modalTitle: { fontSize: 20, fontWeight: '700' },
    modalSubtitle: { fontSize: 18, fontWeight: '600', marginTop: spacing.md },
    modalEmail: { fontSize: 14, marginTop: spacing.xs },
    nameRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
    verifiedBadge: { marginLeft: 6 },
    verifiedHint: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    verifiedHintText: { fontSize: 12, color: '#25D366', fontWeight: '600', marginLeft: 4 },
    phoneLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    phoneRow: { flexDirection: 'row', alignItems: 'center' },
    verifiedTag: { flexDirection: 'row', alignItems: 'center' },
    verifiedTagText: { fontSize: 11, color: '#25D366', fontWeight: '600', marginLeft: 2 },
    notVerifiedTag: { flexDirection: 'row', alignItems: 'center' },
    notVerifiedTagText: { fontSize: 11, color: '#F57C00', fontWeight: '600', marginLeft: 2 },
    verifyButton: { backgroundColor: '#25D366', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
    verifyButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});

export default ProfileScreen;
