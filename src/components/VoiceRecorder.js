// Voice Recorder Component - Record and send voice messages
// Using expo-audio (not deprecated expo-av)
import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Alert } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import {
    useAudioRecorder,
    useAudioRecorderState,
    AudioModule,
    RecordingPresets,
    setAudioModeAsync
} from 'expo-audio';
import { spacing } from '../theme';

export function VoiceRecorder({ onSend, onCancel }) {
    const theme = useTheme();
    const pulseAnim = useRef(new Animated.Value(1)).current;

    // Use new expo-audio hooks
    const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
    const recorderState = useAudioRecorderState(audioRecorder, 100); // Poll every 100ms

    // Request permissions and start recording on mount
    useEffect(() => {
        const initRecording = async () => {
            try {
                // Request permission
                const status = await AudioModule.requestRecordingPermissionsAsync();
                if (!status.granted) {
                    Alert.alert('Permission Required', 'Please allow microphone access to record voice messages.');
                    onCancel();
                    return;
                }

                // Set audio mode for recording
                await setAudioModeAsync({
                    playsInSilentMode: true,
                    allowsRecording: true,
                });

                // Prepare and start recording
                await audioRecorder.prepareToRecordAsync();
                audioRecorder.record();
            } catch (error) {
                console.error('Failed to start recording:', error);
                Alert.alert('Recording Error', 'Could not start recording. Please try again.');
                onCancel();
            }
        };

        initRecording();

        // Cleanup on unmount
        return () => {
            if (recorderState.isRecording) {
                audioRecorder.stop();
            }
        };
    }, []);

    // Pulse animation when recording
    useEffect(() => {
        if (recorderState.isRecording) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.2, duration: 500, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
                ])
            ).start();
        } else {
            pulseAnim.setValue(1);
        }
    }, [recorderState.isRecording]);

    const handleSend = async () => {
        try {
            await audioRecorder.stop();
            const uri = audioRecorder.uri;
            if (uri) {
                // Duration is in milliseconds from recorderState
                onSend(uri, recorderState.durationMillis || 0);
            } else {
                Alert.alert('Error', 'No recording found');
                onCancel();
            }
        } catch (error) {
            console.error('Error stopping recording:', error);
            onCancel();
        }
    };

    const handleCancel = async () => {
        try {
            if (recorderState.isRecording) {
                await audioRecorder.stop();
            }
        } catch (error) {
            console.error('Error canceling recording:', error);
        }
        onCancel();
    };

    const formatDuration = (ms) => {
        const seconds = Math.floor((ms || 0) / 1000);
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.content}>
                {/* Cancel Button */}
                <IconButton
                    icon="delete"
                    size={24}
                    iconColor={theme.colors.error}
                    onPress={handleCancel}
                />

                {/* Recording indicator */}
                <View style={styles.recordingInfo}>
                    <Animated.View
                        style={[
                            styles.recordingDot,
                            { backgroundColor: theme.colors.error, transform: [{ scale: pulseAnim }] },
                        ]}
                    />
                    <Text style={[styles.durationText, { color: theme.colors.onSurface }]}>
                        {formatDuration(recorderState.durationMillis)}
                    </Text>

                    {/* Waveform visualization */}
                    <View style={styles.waveform}>
                        {[...Array(30)].map((_, i) => (
                            <Animated.View
                                key={i}
                                style={[
                                    styles.waveformBar,
                                    {
                                        height: recorderState.isRecording ? 4 + Math.random() * 20 : 4,
                                        backgroundColor: theme.colors.primary,
                                    },
                                ]}
                            />
                        ))}
                    </View>
                </View>

                {/* Send Button */}
                <IconButton
                    icon="send"
                    size={24}
                    iconColor="#FFFFFF"
                    containerColor={theme.colors.primary}
                    onPress={handleSend}
                />
            </View>

            <Text style={[styles.hint, { color: theme.colors.outline }]}>
                Tap 🗑️ to cancel or ➤ to send
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: spacing.md,
        borderTopWidth: 1,
        borderTopColor: '#E5E5E5',
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    recordingInfo: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: spacing.sm,
    },
    recordingDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: spacing.sm,
    },
    durationText: {
        fontSize: 16,
        fontWeight: '600',
        marginRight: spacing.md,
        minWidth: 50,
    },
    waveform: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        height: 24,
    },
    waveformBar: {
        width: 3,
        marginHorizontal: 1,
        borderRadius: 2,
    },
    hint: {
        fontSize: 12,
        textAlign: 'center',
        marginTop: spacing.sm,
    },
});

export default VoiceRecorder;
