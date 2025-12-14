// Composer Component - Message input with media options and location sharing
import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, TextInput as RNTextInput, Alert, Animated, Platform } from 'react-native';
import { IconButton, useTheme, ProgressBar, Text, Menu } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as Location from 'expo-location';
import { uploadImage, uploadFile, uploadVoiceMessage, BUCKETS } from '../services/supabase';
import { VoiceRecorder } from './VoiceRecorder';
import { spacing, borderRadius } from '../theme';

export function Composer({ onSend, onTypingStart, onTypingEnd, threadId, disabled = false, editingMessage = null, onEditComplete, onCancelEdit }) {
    const theme = useTheme();
    const [text, setText] = useState('');
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
    const [menuVisible, setMenuVisible] = useState(false);
    const [locationLoading, setLocationLoading] = useState(false);
    const typingTimeoutRef = useRef(null);
    const inputRef = useRef(null);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    // Handle edit mode - pre-fill text when editing starts
    useEffect(() => {
        if (editingMessage) {
            setText(editingMessage.content || '');
            inputRef.current?.focus();
        }
    }, [editingMessage]);

    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
        };
    }, []);

    const handleTextChange = (value) => {
        setText(value);

        if (value.length > 0) {
            onTypingStart?.();
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
            typingTimeoutRef.current = setTimeout(() => {
                onTypingEnd?.();
            }, 1500);
        } else {
            onTypingEnd?.();
        }
    };

    const handleSend = () => {
        if (text.trim().length > 0) {
            // Animate send button
            Animated.sequence([
                Animated.timing(scaleAnim, { toValue: 0.8, duration: 100, useNativeDriver: true }),
                Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
            ]).start();

            if (editingMessage) {
                // Edit mode - update existing message
                onEditComplete?.(editingMessage.id, text.trim());
            } else {
                // Normal send
                onSend(text.trim());
            }
            setText('');
            onTypingEnd?.();
        }
    };

    const handleCancelEdit = () => {
        setText('');
        onCancelEdit?.();
    };

    const handleImagePick = async () => {
        setMenuVisible(false);
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Please allow access to your photos.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                quality: 0.8,
                base64: Platform.OS !== 'web',
            });

            if (!result.canceled && result.assets[0]) {
                setUploading(true);
                setUploadProgress(0);

                const fileName = `chat_${threadId}_${Date.now()}.jpg`;

                const uploadInput = Platform.OS === 'web'
                    ? result.assets[0].uri
                    : result.assets[0].base64;

                const { url, error } = await uploadImage(
                    uploadInput,
                    BUCKETS.CHAT_IMAGES,
                    fileName,
                    setUploadProgress,
                    Platform.OS !== 'web'
                );

                setUploading(false);

                if (error || !url) {
                    Alert.alert('Error', 'Failed to upload image');
                    return;
                }

                onSend(url, 'image');
            }
        } catch (error) {
            setUploading(false);
            console.error('Error picking image:', error);
            Alert.alert('Error', 'Failed to pick image');
        }
    };

    const handleFilePick = async () => {
        setMenuVisible(false);
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
                copyToCacheDirectory: true,
            });

            if (result.type === 'success' || result.assets?.[0]) {
                const file = result.assets?.[0] || result;
                setUploading(true);
                setUploadProgress(0);

                const fileName = `file_${threadId}_${Date.now()}_${file.name}`;
                const { url, error } = await uploadFile(
                    file.uri,
                    BUCKETS.FILES,
                    fileName,
                    file.mimeType,
                    setUploadProgress
                );

                setUploading(false);

                if (error || !url) {
                    Alert.alert('Error', 'Failed to upload file');
                    return;
                }

                onSend(url, 'file', { fileName: file.name, fileSize: formatFileSize(file.size) });
            }
        } catch (error) {
            setUploading(false);
            console.error('Error picking file:', error);
        }
    };

    const handleShareLocation = async () => {
        setMenuVisible(false);

        if (Platform.OS === 'web') {
            Alert.alert('Not Supported', 'Location sharing is only available on mobile devices.');
            return;
        }

        try {
            setLocationLoading(true);

            // Request permission
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Please allow location access to share your location.');
                setLocationLoading(false);
                return;
            }

            // Get current location
            const location = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
            });

            const { latitude, longitude } = location.coords;
            const mapsUrl = `https://maps.google.com/?q=${latitude},${longitude}`;

            // Send as location message
            onSend(mapsUrl, 'location', { latitude, longitude });
            setLocationLoading(false);

        } catch (error) {
            setLocationLoading(false);
            console.error('Error getting location:', error);
            Alert.alert('Error', 'Failed to get your location. Please try again.');
        }
    };

    const handleVoiceSend = async (uri, duration) => {
        try {
            setUploading(true);
            setUploadProgress(0);

            const fileName = `voice_${threadId}_${Date.now()}.m4a`;
            const { url, error } = await uploadVoiceMessage(uri, fileName, setUploadProgress);

            setUploading(false);
            setShowVoiceRecorder(false);

            if (error || !url) {
                Alert.alert('Error', 'Failed to upload voice message');
                return;
            }

            onSend(url, 'voice', { duration: formatDuration(duration) });
        } catch (error) {
            setUploading(false);
            console.error('Error uploading voice:', error);
        }
    };

    const formatFileSize = (bytes) => {
        if (!bytes) return '';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const formatDuration = (ms) => {
        const seconds = Math.floor(ms / 1000);
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    if (showVoiceRecorder) {
        return (
            <VoiceRecorder
                onSend={handleVoiceSend}
                onCancel={() => setShowVoiceRecorder(false)}
            />
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
            {/* Editing Indicator */}
            {editingMessage && (
                <View style={[styles.editingContainer, { backgroundColor: theme.colors.primaryContainer }]}>
                    <MaterialCommunityIcons name="pencil" size={16} color={theme.colors.primary} />
                    <View style={styles.editingInfo}>
                        <Text style={[styles.editingLabel, { color: theme.colors.primary }]}>Editing message</Text>
                        <Text style={[styles.editingPreview, { color: theme.colors.onPrimaryContainer }]} numberOfLines={1}>
                            {editingMessage.content}
                        </Text>
                    </View>
                    <IconButton
                        icon="close"
                        size={20}
                        iconColor={theme.colors.primary}
                        onPress={handleCancelEdit}
                    />
                </View>
            )}

            {/* Upload Progress */}
            {uploading && (
                <View style={styles.progressContainer}>
                    <ProgressBar progress={uploadProgress / 100} color={theme.colors.primary} />
                    <Text style={[styles.progressText, { color: theme.colors.outline }]}>
                        Uploading... {uploadProgress}%
                    </Text>
                </View>
            )}

            {/* Location Loading */}
            {locationLoading && (
                <View style={[styles.progressContainer, { backgroundColor: theme.colors.primaryContainer }]}>
                    <Text style={[styles.progressText, { color: theme.colors.primary }]}>
                        📍 Getting your location...
                    </Text>
                </View>
            )}

            <View style={styles.inputContainer}>
                {/* Attachment Menu */}
                <Menu
                    visible={menuVisible}
                    onDismiss={() => setMenuVisible(false)}
                    anchor={
                        <IconButton
                            icon="plus"
                            size={24}
                            iconColor={theme.colors.primary}
                            onPress={() => setMenuVisible(true)}
                            disabled={disabled || uploading || locationLoading}
                        />
                    }
                    anchorPosition="top"
                >
                    <Menu.Item
                        leadingIcon="image"
                        onPress={handleImagePick}
                        title="Photo"
                    />
                    <Menu.Item
                        leadingIcon="file-document"
                        onPress={handleFilePick}
                        title="Document"
                    />
                    <Menu.Item
                        leadingIcon="map-marker"
                        onPress={handleShareLocation}
                        title="Share Location"
                    />
                </Menu>

                {/* Text Input */}
                <View style={[styles.inputWrapper, { backgroundColor: theme.dark ? '#2A3942' : '#FFFFFF' }]}>
                    <RNTextInput
                        ref={inputRef}
                        style={[styles.input, { color: theme.colors.onSurface }]}
                        placeholder="Type a message..."
                        placeholderTextColor={theme.colors.outline}
                        value={text}
                        onChangeText={handleTextChange}
                        multiline
                        maxLength={1000}
                        editable={!disabled && !uploading && !locationLoading}
                    />
                </View>

                {/* Send or Voice Button */}
                {text.trim().length > 0 ? (
                    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                        <IconButton
                            icon="send"
                            size={24}
                            iconColor="#FFFFFF"
                            containerColor={theme.colors.primary}
                            onPress={handleSend}
                            disabled={disabled || uploading}
                        />
                    </Animated.View>
                ) : (
                    <IconButton
                        icon="microphone"
                        size={24}
                        iconColor={theme.colors.primary}
                        onPress={() => setShowVoiceRecorder(true)}
                        disabled={disabled || uploading || locationLoading}
                    />
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderTopWidth: 1,
        borderTopColor: '#E5E5E5',
    },
    progressContainer: {
        padding: spacing.sm,
        backgroundColor: '#F5F5F5',
    },
    progressText: {
        fontSize: 12,
        marginTop: spacing.xs,
        textAlign: 'center',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: spacing.xs,
        paddingVertical: spacing.sm,
    },
    inputWrapper: {
        flex: 1,
        borderRadius: borderRadius.xl,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        maxHeight: 120,
        marginHorizontal: spacing.xs,
    },
    input: {
        fontSize: 16,
        maxHeight: 100,
        paddingTop: spacing.sm,
        paddingBottom: spacing.sm,
    },
    editingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    editingInfo: {
        flex: 1,
        marginLeft: spacing.sm,
    },
    editingLabel: {
        fontSize: 12,
        fontWeight: '600',
    },
    editingPreview: {
        fontSize: 13,
        marginTop: 2,
    },
});

export default Composer;
