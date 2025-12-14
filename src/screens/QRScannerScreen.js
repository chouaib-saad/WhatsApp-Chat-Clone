// QR Scanner Screen - Scan QR codes to add contacts using Camera
import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Text, Button, useTheme, Appbar, ActivityIndicator } from 'react-native-paper';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ref, get } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { spacing } from '../theme';

export function QRScannerScreen({ navigation }) {
    const theme = useTheme();
    const { user } = useAuth();

    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    // Web not supported
    if (Platform.OS === 'web') {
        return (
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                    <Appbar.BackAction color="#FFFFFF" onPress={() => navigation.goBack()} />
                    <Appbar.Content title="Scan QR Code" titleStyle={styles.headerTitle} />
                </Appbar.Header>
                <View style={styles.centerContent}>
                    <Text style={styles.webError}>📱</Text>
                    <Text style={[styles.errorText, { color: theme.colors.onBackground }]}>
                        QR scanning requires a mobile device
                    </Text>
                    <Text style={[styles.subText, { color: theme.colors.outline }]}>
                        Please use the mobile app to scan QR codes
                    </Text>
                    <Button
                        mode="contained"
                        onPress={() => navigation.goBack()}
                        style={{ marginTop: spacing.lg }}
                    >
                        Go Back
                    </Button>
                </View>
            </View>
        );
    }

    // Loading permission
    if (!permission) {
        return (
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                    <Appbar.BackAction color="#FFFFFF" onPress={() => navigation.goBack()} />
                    <Appbar.Content title="Scan QR Code" titleStyle={styles.headerTitle} />
                </Appbar.Header>
                <View style={styles.centerContent}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                    <Text style={{ marginTop: spacing.md, color: theme.colors.outline }}>
                        Loading camera...
                    </Text>
                </View>
            </View>
        );
    }

    // Permission denied
    if (!permission.granted) {
        return (
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                    <Appbar.BackAction color="#FFFFFF" onPress={() => navigation.goBack()} />
                    <Appbar.Content title="Scan QR Code" titleStyle={styles.headerTitle} />
                </Appbar.Header>
                <View style={styles.centerContent}>
                    <Text style={styles.permissionIcon}>📷</Text>
                    <Text style={[styles.errorText, { color: theme.colors.onBackground }]}>
                        Camera Permission Required
                    </Text>
                    <Text style={[styles.subText, { color: theme.colors.outline }]}>
                        Please allow camera access to scan QR codes
                    </Text>
                    <Button
                        mode="contained"
                        onPress={requestPermission}
                        style={{ marginTop: spacing.lg }}
                    >
                        Grant Permission
                    </Button>
                </View>
            </View>
        );
    }

    const handleBarCodeScanned = async ({ type, data }) => {
        if (scanned || processing) return;

        setScanned(true);
        setProcessing(true);
        setError('');

        try {
            // Parse QR data
            const parsedData = JSON.parse(data);

            if (parsedData.type !== 'whatsapp_contact') {
                setError('Invalid QR code. This is not a WhatsApp Chat contact.');
                setProcessing(false);
                return;
            }

            if (parsedData.id === user?.id) {
                setError("You can't add yourself as a contact!");
                setProcessing(false);
                return;
            }

            // Verify user exists in database
            const userRef = ref(database, `${DB_PATHS.USERS}/${parsedData.id}`);
            const snapshot = await get(userRef);

            if (snapshot.exists()) {
                const foundUser = snapshot.val();
                setResult({
                    success: true,
                    user: foundUser,
                });
            } else {
                setError('User not found in database');
            }
        } catch (err) {
            console.error('Error parsing QR code:', err);
            setError('Invalid QR code format');
        } finally {
            setProcessing(false);
        }
    };

    const handleStartChat = () => {
        if (result?.user) {
            navigation.replace('ChatThread', { contact: result.user });
        }
    };

    const handleScanAgain = () => {
        setScanned(false);
        setResult(null);
        setError('');
    };

    // Success result
    if (result?.success) {
        return (
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
                    <Appbar.BackAction color="#FFFFFF" onPress={() => navigation.goBack()} />
                    <Appbar.Content title="Contact Found" titleStyle={styles.headerTitle} />
                </Appbar.Header>
                <View style={styles.centerContent}>
                    <Text style={styles.successIcon}>✅</Text>
                    <Text style={[styles.successTitle, { color: theme.colors.onBackground }]}>
                        Contact Found!
                    </Text>
                    <View style={[styles.userCard, { backgroundColor: theme.colors.primaryContainer }]}>
                        <Text style={[styles.userName, { color: theme.colors.onPrimaryContainer }]}>
                            {result.user.name}
                        </Text>
                        <Text style={[styles.userEmail, { color: theme.colors.outline }]}>
                            {result.user.email}
                        </Text>
                    </View>
                    <View style={styles.buttonRow}>
                        <Button
                            mode="outlined"
                            onPress={handleScanAgain}
                            style={styles.button}
                        >
                            Scan Another
                        </Button>
                        <Button
                            mode="contained"
                            onPress={handleStartChat}
                            style={styles.button}
                        >
                            Start Chat
                        </Button>
                    </View>
                </View>
            </View>
        );
    }

    // Scanner view
    return (
        <View style={[styles.container, { backgroundColor: '#000' }]}>
            <Appbar.Header style={{ backgroundColor: 'transparent', position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 }}>
                <Appbar.BackAction color="#FFFFFF" onPress={() => navigation.goBack()} />
                <Appbar.Content title="Scan QR Code" titleStyle={styles.headerTitle} />
            </Appbar.Header>

            <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                barcodeScannerSettings={{
                    barcodeTypes: ['qr'],
                }}
                onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            />

            {/* Scan overlay */}
            <View style={styles.overlay}>
                <View style={styles.scanFrame} />
                <Text style={styles.scanInstruction}>
                    Point camera at a QR code
                </Text>
            </View>

            {/* Error message */}
            {error && (
                <View style={[styles.errorContainer, { backgroundColor: theme.colors.errorContainer }]}>
                    <Text style={{ color: theme.colors.onErrorContainer }}>{error}</Text>
                    <Button
                        mode="text"
                        onPress={handleScanAgain}
                        textColor={theme.colors.error}
                        compact
                    >
                        Try Again
                    </Button>
                </View>
            )}

            {/* Processing indicator */}
            {processing && (
                <View style={styles.processingContainer}>
                    <ActivityIndicator size="large" color="#FFFFFF" />
                    <Text style={styles.processingText}>Processing...</Text>
                </View>
            )}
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
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    permissionIcon: {
        fontSize: 64,
        marginBottom: spacing.md,
    },
    webError: {
        fontSize: 64,
        marginBottom: spacing.md,
    },
    errorText: {
        fontSize: 18,
        fontWeight: '600',
        textAlign: 'center',
    },
    subText: {
        fontSize: 14,
        textAlign: 'center',
        marginTop: spacing.sm,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanFrame: {
        width: 250,
        height: 250,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        borderRadius: 20,
        backgroundColor: 'transparent',
    },
    scanInstruction: {
        color: '#FFFFFF',
        fontSize: 16,
        marginTop: spacing.lg,
        textAlign: 'center',
    },
    errorContainer: {
        position: 'absolute',
        bottom: 100,
        left: spacing.lg,
        right: spacing.lg,
        padding: spacing.md,
        borderRadius: 12,
        alignItems: 'center',
    },
    processingContainer: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    processingText: {
        color: '#FFFFFF',
        marginTop: spacing.md,
        fontSize: 16,
    },
    successIcon: {
        fontSize: 64,
        marginBottom: spacing.md,
    },
    successTitle: {
        fontSize: 24,
        fontWeight: '700',
        marginBottom: spacing.lg,
    },
    userCard: {
        padding: spacing.lg,
        borderRadius: 16,
        alignItems: 'center',
        width: '100%',
        maxWidth: 300,
    },
    userName: {
        fontSize: 20,
        fontWeight: '600',
    },
    userEmail: {
        fontSize: 14,
        marginTop: spacing.xs,
    },
    buttonRow: {
        flexDirection: 'row',
        marginTop: spacing.xl,
        gap: spacing.md,
    },
    button: {
        minWidth: 130,
    },
});

export default QRScannerScreen;
