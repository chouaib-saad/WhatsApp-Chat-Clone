// Loading Progress Component - Reusable progress indicator
import React from 'react';
import { View, StyleSheet, Modal } from 'react-native';
import { ActivityIndicator, Text, ProgressBar, useTheme } from 'react-native-paper';
import { spacing, borderRadius } from '../theme';

export function LoadingProgress({
    visible,
    progress = null,
    message = 'Loading...',
    overlay = true
}) {
    const theme = useTheme();

    const content = (
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
            {progress !== null ? (
                <>
                    <ProgressBar
                        progress={progress / 100}
                        color={theme.colors.primary}
                        style={styles.progressBar}
                    />
                    <Text style={[styles.progressText, { color: theme.colors.onSurface }]}>
                        {Math.round(progress)}%
                    </Text>
                </>
            ) : (
                <ActivityIndicator size="large" color={theme.colors.primary} />
            )}
            <Text style={[styles.message, { color: theme.colors.onSurfaceVariant }]}>
                {message}
            </Text>
        </View>
    );

    if (overlay) {
        return (
            <Modal visible={visible} transparent animationType="fade">
                <View style={styles.overlay}>
                    {content}
                </View>
            </Modal>
        );
    }

    return visible ? content : null;
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        padding: spacing.xl,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        minWidth: 200,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 8,
    },
    progressBar: {
        width: 150,
        height: 6,
        borderRadius: 3,
    },
    progressText: {
        fontSize: 18,
        fontWeight: '600',
        marginTop: spacing.sm,
    },
    message: {
        fontSize: 14,
        marginTop: spacing.md,
    },
});

export default LoadingProgress;
