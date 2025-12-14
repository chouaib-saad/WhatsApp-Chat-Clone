// QR Code Display Component - Generates user QR code for contact sharing
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Text, useTheme, Button } from 'react-native-paper';
import QRCode from 'react-native-qrcode-svg';
import { spacing } from '../theme';

export function QRCodeDisplay({ user, size = 200 }) {
    const theme = useTheme();

    if (!user) return null;

    // Encode user data in QR code
    const qrData = JSON.stringify({
        type: 'whatsapp_contact',
        email: user.email,
        name: user.name,
        id: user.id,
    });

    return (
        <View style={styles.container}>
            <View style={[styles.qrContainer, { backgroundColor: '#FFFFFF' }]}>
                <QRCode
                    value={qrData}
                    size={size}
                    backgroundColor="#FFFFFF"
                    color="#000000"
                />
            </View>
            <Text style={[styles.instruction, { color: theme.colors.outline }]}>
                Let others scan this QR code to add you as a contact
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        padding: spacing.md,
    },
    qrContainer: {
        padding: spacing.lg,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    instruction: {
        marginTop: spacing.md,
        fontSize: 13,
        textAlign: 'center',
    },
});

export default QRCodeDisplay;
