// Chat Bubble Component - Message display with voice playback and reactions
import React from 'react';
import { View, StyleSheet, Image, Pressable, TouchableOpacity, Linking } from 'react-native';
import { Text, useTheme, IconButton } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { spacing, borderRadius } from '../theme';

// Voice Message Player Component
function VoiceMessagePlayer({ audioUrl, duration, isSent, theme }) {
    const player = useAudioPlayer(audioUrl);
    const status = useAudioPlayerStatus(player);

    const isPlaying = status?.playing || false;
    const currentTime = status?.currentTime || 0;
    const audioDuration = status?.duration || 0;

    const hasFinished = audioDuration > 0 && currentTime >= audioDuration - 0.1;

    const handlePlayPause = () => {
        if (isPlaying) {
            player.pause();
        } else {
            if (hasFinished) {
                player.seekTo(0);
            }
            player.play();
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const progress = audioDuration > 0 ? currentTime / audioDuration : 0;

    return (
        <View style={styles.voiceContainer}>
            <IconButton
                icon={isPlaying ? "pause-circle" : "play-circle"}
                size={32}
                iconColor={theme.colors.primary}
                style={styles.playButton}
                onPress={handlePlayPause}
            />
            <View style={styles.waveform}>
                {[...Array(20)].map((_, i) => {
                    const barProgress = i / 20;
                    const isActive = barProgress <= progress;
                    return (
                        <View
                            key={i}
                            style={[
                                styles.waveformBar,
                                {
                                    height: 8 + Math.sin(i * 0.5) * 12 + 8,
                                    backgroundColor: isActive
                                        ? theme.colors.primary
                                        : isSent ? 'rgba(37, 211, 102, 0.4)' : theme.colors.outline,
                                },
                            ]}
                        />
                    );
                })}
            </View>
            <Text style={[styles.duration, { color: theme.colors.outline }]}>
                {isPlaying ? formatTime(currentTime) : (duration || '0:00')}
            </Text>
        </View>
    );
}

// Reactions Display Component
function ReactionsDisplay({ reactions, theme, isSent }) {
    if (!reactions || Object.keys(reactions).length === 0) return null;

    // Count total reactions and get unique emojis
    const reactionEntries = Object.entries(reactions).filter(([_, users]) => users && users.length > 0);
    if (reactionEntries.length === 0) return null;

    const totalCount = reactionEntries.reduce((sum, [_, users]) => sum + users.length, 0);

    return (
        <View style={[
            styles.reactionsContainer,
            { backgroundColor: theme.dark ? '#1F2C34' : '#FFFFFF' },
            isSent ? styles.reactionsRight : styles.reactionsLeft
        ]}>
            {reactionEntries.map(([emoji, users]) => (
                <Text key={emoji} style={styles.reactionEmoji}>{emoji}</Text>
            ))}
            {totalCount > 1 && (
                <Text style={[styles.reactionCount, { color: theme.colors.outline }]}>
                    {totalCount}
                </Text>
            )}
        </View>
    );
}

export function ChatBubble({ message, isSent, onLongPress, onImagePress, onLayout }) {
    const theme = useTheme();

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'sent':
                return <MaterialCommunityIcons name="check" size={14} color={theme.colors.outline} />;
            case 'delivered':
                return <MaterialCommunityIcons name="check-all" size={14} color={theme.colors.outline} />;
            case 'read':
                return <MaterialCommunityIcons name="check-all" size={14} color={theme.colors.info} />;
            default:
                return <MaterialCommunityIcons name="clock-outline" size={12} color={theme.colors.outline} />;
        }
    };

    const handleFilePress = async () => {
        if (message.content) {
            try {
                const supported = await Linking.canOpenURL(message.content);
                if (supported) {
                    await Linking.openURL(message.content);
                } else {
                    console.log("Can't open URL:", message.content);
                }
            } catch (error) {
                console.error('Error opening file:', error);
            }
        }
    };

    const handleLocationPress = async () => {
        if (message.content) {
            try {
                await Linking.openURL(message.content);
            } catch (error) {
                console.error('Error opening location:', error);
            }
        }
    };

    const bubbleColor = isSent
        ? theme.dark ? '#005C4B' : '#DCF8C6'
        : theme.dark ? '#1F2C34' : '#FFFFFF';

    const textColor = theme.dark ? '#E9EDEF' : '#111B21';

    const renderContent = () => {
        switch (message.type) {
            case 'image':
                return (
                    <TouchableOpacity onPress={onImagePress} activeOpacity={0.9}>
                        <Image
                            source={{ uri: message.content }}
                            style={styles.image}
                            resizeMode="cover"
                        />
                    </TouchableOpacity>
                );

            case 'voice':
                return (
                    <VoiceMessagePlayer
                        audioUrl={message.content}
                        duration={message.duration}
                        isSent={isSent}
                        theme={theme}
                    />
                );

            case 'file':
                return (
                    <TouchableOpacity onPress={handleFilePress} activeOpacity={0.7}>
                        <View style={styles.fileContainer}>
                            <MaterialCommunityIcons
                                name={message.fileName?.endsWith('.pdf') ? 'file-pdf-box' : 'file-document'}
                                size={40}
                                color={theme.colors.error}
                            />
                            <View style={styles.fileInfo}>
                                <Text style={[styles.fileName, { color: textColor }]} numberOfLines={1}>
                                    {message.fileName || 'File'}
                                </Text>
                                <Text style={[styles.fileSize, { color: theme.colors.outline }]}>
                                    {message.fileSize || 'Tap to open'}
                                </Text>
                            </View>
                            <MaterialCommunityIcons
                                name="download"
                                size={24}
                                color={theme.colors.primary}
                            />
                        </View>
                    </TouchableOpacity>
                );

            case 'location':
                return (
                    <TouchableOpacity onPress={handleLocationPress} activeOpacity={0.7}>
                        <View style={styles.locationContainer}>
                            <View style={[styles.locationIcon, { backgroundColor: theme.colors.error }]}>
                                <MaterialCommunityIcons
                                    name="map-marker"
                                    size={32}
                                    color="#FFFFFF"
                                />
                            </View>
                            <View style={styles.locationInfo}>
                                <Text style={[styles.locationTitle, { color: textColor }]}>
                                    📍 Shared Location
                                </Text>
                                <Text style={[styles.locationSubtitle, { color: theme.colors.primary }]}>
                                    Tap to open in Maps
                                </Text>
                            </View>
                        </View>
                    </TouchableOpacity>
                );

            default:
                return (
                    <Text style={[styles.content, { color: textColor }]}>
                        {message.content}
                    </Text>
                );
        }
    };

    return (
        <Pressable
            onLongPress={onLongPress}
            delayLongPress={300}
            onLayout={onLayout}
        >
            <View style={[styles.container, isSent ? styles.sentContainer : styles.receivedContainer]}>
                <View style={[styles.bubble, { backgroundColor: bubbleColor }]}>
                    {/* Sender name for received messages */}
                    {!isSent && message.senderName && (
                        <Text style={[styles.senderName, { color: theme.colors.primary }]}>
                            {message.senderName}
                        </Text>
                    )}

                    {/* Message content */}
                    {renderContent()}

                    {/* Footer with time and status */}
                    <View style={styles.footer}>
                        {message.edited && (
                            <Text style={[styles.editedText, { color: theme.colors.outline }]}>
                                edited
                            </Text>
                        )}
                        <Text style={[styles.timestamp, { color: theme.colors.outline }]}>
                            {formatTime(message.timestamp)}
                        </Text>
                        {isSent && <View style={styles.statusIcon}>{getStatusIcon(message.status)}</View>}
                    </View>
                </View>

                {/* Reactions Display */}
                <ReactionsDisplay reactions={message.reactions} theme={theme} isSent={isSent} />
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        marginVertical: spacing.xxs + 1,
        marginHorizontal: spacing.sm,
    },
    sentContainer: {
        alignItems: 'flex-end',
    },
    receivedContainer: {
        alignItems: 'flex-start',
    },
    bubble: {
        maxWidth: '80%',
        minWidth: 80,
        borderRadius: borderRadius.md,
        padding: spacing.sm,
        paddingBottom: spacing.xs,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 1,
    },
    senderName: {
        fontSize: 13,
        fontWeight: '600',
        marginBottom: spacing.xs,
    },
    content: {
        fontSize: 15,
        lineHeight: 20,
        marginBottom: spacing.xs,
    },
    image: {
        width: 220,
        height: 220,
        borderRadius: borderRadius.sm,
        marginBottom: spacing.xs,
    },
    voiceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 200,
        paddingVertical: spacing.xs,
    },
    playButton: {
        margin: 0,
    },
    waveform: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        height: 32,
        marginHorizontal: spacing.xs,
    },
    waveformBar: {
        width: 3,
        marginHorizontal: 1,
        borderRadius: 2,
    },
    duration: {
        fontSize: 12,
        marginLeft: spacing.xs,
    },
    fileContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 180,
        paddingVertical: spacing.xs,
    },
    fileInfo: {
        flex: 1,
        marginLeft: spacing.sm,
    },
    fileName: {
        fontSize: 14,
        fontWeight: '500',
    },
    fileSize: {
        fontSize: 12,
        marginTop: 2,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: spacing.xxs,
    },
    editedText: {
        fontSize: 11,
        fontStyle: 'italic',
        marginRight: spacing.xs,
    },
    timestamp: {
        fontSize: 11,
    },
    statusIcon: {
        marginLeft: spacing.xs,
    },
    reactionsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: 12,
        marginTop: -8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
        elevation: 3,
    },
    reactionsLeft: {
        alignSelf: 'flex-start',
        marginLeft: spacing.sm,
    },
    reactionsRight: {
        alignSelf: 'flex-end',
        marginRight: spacing.sm,
    },
    reactionEmoji: {
        fontSize: 14,
        marginHorizontal: 1,
    },
    reactionCount: {
        fontSize: 12,
        marginLeft: 4,
    },
    locationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.sm,
        minWidth: 200,
    },
    locationIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationInfo: {
        marginLeft: spacing.md,
        flex: 1,
    },
    locationTitle: {
        fontSize: 15,
        fontWeight: '600',
    },
    locationSubtitle: {
        fontSize: 13,
        marginTop: 2,
    },
});

export default ChatBubble;
