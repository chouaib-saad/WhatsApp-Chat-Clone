// Cross-platform Confirmation Dialog - Works on both mobile and web
import React from 'react';
import { Platform } from 'react-native';
import { Dialog, Portal, Text, Button, useTheme } from 'react-native-paper';

export function ConfirmDialog({
    visible,
    onDismiss,
    onConfirm,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    confirmColor, // 'error' for destructive actions
    loading = false,
}) {
    const theme = useTheme();

    const handleConfirm = () => {
        onConfirm?.();
    };

    return (
        <Portal>
            <Dialog
                visible={visible}
                onDismiss={onDismiss}
                style={{
                    borderRadius: 16,
                    ...(Platform.OS === 'web' && { maxWidth: 400, alignSelf: 'center' }),
                }}
            >
                <Dialog.Title>{title}</Dialog.Title>
                <Dialog.Content>
                    <Text variant="bodyMedium">{message}</Text>
                </Dialog.Content>
                <Dialog.Actions>
                    <Button onPress={onDismiss} disabled={loading}>
                        {cancelText}
                    </Button>
                    <Button
                        onPress={handleConfirm}
                        textColor={confirmColor === 'error' ? theme.colors.error : undefined}
                        loading={loading}
                        disabled={loading}
                    >
                        {confirmText}
                    </Button>
                </Dialog.Actions>
            </Dialog>
        </Portal>
    );
}

// Hook for easier usage with state management
export function useConfirmDialog() {
    const [dialogState, setDialogState] = React.useState({
        visible: false,
        title: '',
        message: '',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        confirmColor: undefined,
        onConfirm: () => { },
    });

    const showDialog = (options) => {
        setDialogState({
            visible: true,
            title: options.title || '',
            message: options.message || '',
            confirmText: options.confirmText || 'Confirm',
            cancelText: options.cancelText || 'Cancel',
            confirmColor: options.confirmColor,
            onConfirm: options.onConfirm || (() => { }),
        });
    };

    const hideDialog = () => {
        setDialogState(prev => ({ ...prev, visible: false }));
    };

    const handleConfirm = () => {
        dialogState.onConfirm();
        hideDialog();
    };

    return {
        dialogProps: {
            visible: dialogState.visible,
            onDismiss: hideDialog,
            onConfirm: handleConfirm,
            title: dialogState.title,
            message: dialogState.message,
            confirmText: dialogState.confirmText,
            cancelText: dialogState.cancelText,
            confirmColor: dialogState.confirmColor,
        },
        showDialog,
        hideDialog,
    };
}

export default ConfirmDialog;
