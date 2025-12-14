// Avatar Uploader Component - Profile picture upload with progress
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Avatar, ActivityIndicator, useTheme, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { uploadImage, BUCKETS } from '../services/supabase';
import { spacing } from '../theme';

export function AvatarUploader({ currentAvatarUrl, userId, onUploadComplete, size = 100 }) {
    const theme = useTheme();
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);

    const handlePress = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Please allow access to your photos.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
                base64: Platform.OS !== 'web',
                exif: false,
            });

            if (!result.canceled && result.assets && result.assets[0]) {
                const asset = result.assets[0];
                
                // Validate the asset has required properties
                if (!asset.uri) {
                    Alert.alert('Error', 'Could not process the selected image');
                    return;
                }

                setUploading(true);
                setProgress(0);

                const fileName = `avatar_${userId}_${Date.now()}.jpg`;

                // On mobile: use base64 if available, otherwise use uri
                const uploadInput = Platform.OS === 'web'
                    ? asset.uri
                    : (asset.base64 || asset.uri);

                const isBase64 = Platform.OS !== 'web' && !!asset.base64;

                const { url, error } = await uploadImage(
                    uploadInput,
                    BUCKETS.AVATARS,
                    fileName,
                    setProgress,
                    isBase64
                );

                setUploading(false);

                if (error || !url) {
                    Alert.alert('Error', 'Failed to upload image');
                    return;
                }

                onUploadComplete(url);
            }
        } catch (error) {
            setUploading(false);
            console.error('Error picking image:', error);
            
            // Provide more specific error message
            if (error.message?.includes('PhotoPicker')) {
                Alert.alert(
                    'Image Selection Failed', 
                    'There was an issue selecting the image. Please try again or select a different image.'
                );
            } else {
                Alert.alert('Error', 'Failed to pick image. Please try again.');
            }
        }
    };

    return (
        <TouchableOpacity onPress={handlePress} disabled={uploading} activeOpacity={0.8}>
            <View style={styles.container}>
                {currentAvatarUrl ? (
                    <Avatar.Image
                        source={{ uri: currentAvatarUrl }}
                        size={size}
                        style={[styles.avatar, uploading && styles.uploading]}
                    />
                ) : (
                    <Avatar.Icon
                        icon="account"
                        size={size}
                        style={[
                            styles.avatar,
                            { backgroundColor: theme.colors.primary },
                            uploading && styles.uploading,
                        ]}
                    />
                )}

                {/* Camera overlay */}
                <View style={[styles.cameraOverlay, { backgroundColor: theme.colors.primary }]}>
                    <MaterialCommunityIcons name="camera" size={18} color="#FFFFFF" />
                </View>

                {/* Upload progress overlay */}
                {uploading && (
                    <View style={styles.progressOverlay}>
                        <ActivityIndicator size="large" color="#FFFFFF" />
                        <Text style={styles.progressText}>{progress}%</Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'relative',
    },
    avatar: {
        // Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 4,
    },
    uploading: {
        opacity: 0.5,
    },
    cameraOverlay: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFFFFF',
        zIndex: 10,
        elevation: 10,
    },
    progressOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        borderRadius: 999,
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
        marginTop: spacing.xs,
    },
});

export default AvatarUploader;
