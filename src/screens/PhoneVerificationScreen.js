// Phone Verification Screen - SMS OTP with custom logo
import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, Platform, KeyboardAvoidingView, Alert } from 'react-native';
import { Text, useTheme, ActivityIndicator } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ref, update } from 'firebase/database';
import { database, DB_PATHS } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { spacing, borderRadius } from '../theme';
import { LinearGradient } from 'expo-linear-gradient';

const CODE_LENGTH = 6;
const TUNISIA_CODE = '+216';

export function PhoneVerificationScreen() {
    const theme = useTheme();
    const navigation = useNavigation();
    const route = useRoute();
    const { user } = useAuth();

    // Get phone and ensure +216 prefix
    const rawPhone = route.params?.phone || user?.phone || '';
    const phoneNumber = rawPhone.startsWith('+') ? rawPhone : `${TUNISIA_CODE}${rawPhone.replace(/^0/, '')}`;
    const maskedPhone = phoneNumber.replace(/\d(?=\d{4})/g, '*');

    const [code, setCode] = useState(['', '', '', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [sendingCode, setSendingCode] = useState(true);
    const [error, setError] = useState('');
    const [timer, setTimer] = useState(270);
    const [canResend, setCanResend] = useState(false);
    const [generatedCode, setGeneratedCode] = useState('');

    const inputRefs = useRef([]);

    useEffect(() => {
        sendOTP();
    }, []);

    useEffect(() => {
        if (timer > 0 && !sendingCode) {
            const interval = setInterval(() => {
                setTimer(prev => prev - 1);
            }, 1000);
            return () => clearInterval(interval);
        } else if (timer === 0) {
            setCanResend(true);
        }
    }, [timer, sendingCode]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const sendOTP = async () => {
        setSendingCode(true);
        setError('');

        try {
            // Generate 6-digit code
            const demoCode = Math.floor(100000 + Math.random() * 900000).toString();
            setGeneratedCode(demoCode);

            // Show code in alert (Demo mode - in production would use Firebase Phone Auth)
            Alert.alert(
                '📱 Verification Code',
                `Your code: ${demoCode}\n\nSent to: ${phoneNumber}\n\n⚠️ Demo Mode: Real SMS requires a development build with Firebase Phone Auth.`,
                [{ text: 'OK' }]
            );

            setSendingCode(false);
            setTimer(270);
            setCanResend(false);

            setTimeout(() => inputRefs.current[0]?.focus(), 100);

        } catch (err) {
            console.error('Error sending OTP:', err);
            setError('Failed to send verification code. Please try again.');
            setSendingCode(false);
        }
    };

    const handleCodeChange = (value, index) => {
        if (!/^\d*$/.test(value)) return;

        const newCode = [...code];
        newCode[index] = value;
        setCode(newCode);
        setError('');

        if (value && index < CODE_LENGTH - 1) {
            inputRefs.current[index + 1]?.focus();
        }

        if (newCode.every(digit => digit !== '') && newCode.join('').length === CODE_LENGTH) {
            verifyCode(newCode.join(''));
        }
    };

    const handleKeyPress = (e, index) => {
        if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const verifyCode = async (fullCode) => {
        setLoading(true);
        setError('');

        try {
            if (fullCode === generatedCode) {
                await update(ref(database, `${DB_PATHS.USERS}/${user.id}`), {
                    phoneVerified: true,
                    phoneVerifiedAt: Date.now(),
                    phone: phoneNumber,
                });

                Alert.alert(
                    '✅ Success!',
                    'Your phone number has been verified.',
                    [{ text: 'OK', onPress: () => navigation.goBack() }]
                );
            } else {
                setError('Invalid verification code. Please try again.');
                setCode(['', '', '', '', '', '']);
                inputRefs.current[0]?.focus();
            }
        } catch (err) {
            console.error('Verification error:', err);
            setError('Verification failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleResend = () => {
        setCode(['', '', '', '', '', '']);
        sendOTP();
    };

    if (sendingCode) {
        return (
            <LinearGradient colors={['#128C7E', '#075E54']} style={[styles.container, styles.centerContent]}>
                <ActivityIndicator size="large" color="#FFFFFF" />
                <Text style={styles.sendingText}>Sending verification code...</Text>
            </LinearGradient>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            {/* Green Header */}
            <LinearGradient colors={['#128C7E', '#075E54']} style={styles.headerGradient}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
                </TouchableOpacity>

                {/* Logo - Same style as splash screen */}
                <View style={styles.logoContainer}>
                    <View style={styles.logoCircle}>
                        <MaterialCommunityIcons name="phone" size={36} color="#FFFFFF" />
                    </View>
                </View>

                <Text style={styles.appName}>WhatsApp Chat</Text>
                <Text style={styles.subtitle}>Phone Verification</Text>
            </LinearGradient>

            {/* Content */}
            <View style={styles.content}>
                <Text style={styles.title}>Enter verification code sent to</Text>
                <Text style={styles.phoneNumber}>{maskedPhone}</Text>

                {/* OTP Input */}
                <View style={styles.codeContainer}>
                    {code.map((digit, index) => (
                        <TextInput
                            key={index}
                            ref={(r) => (inputRefs.current[index] = r)}
                            style={[
                                styles.codeInput,
                                { borderColor: error ? '#D32F2F' : (digit ? '#25D366' : '#CCCCCC') }
                            ]}
                            value={digit}
                            onChangeText={(value) => handleCodeChange(value.slice(-1), index)}
                            onKeyPress={(e) => handleKeyPress(e, index)}
                            keyboardType="number-pad"
                            maxLength={1}
                            selectTextOnFocus
                        />
                    ))}
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                {!canResend && (
                    <Text style={styles.timerText}>
                        Code expires in <Text style={styles.timerValue}>{formatTime(timer)}</Text>
                    </Text>
                )}

                {canResend && (
                    <TouchableOpacity onPress={handleResend} style={styles.resendButton}>
                        <MaterialCommunityIcons name="refresh" size={18} color="#128C7E" />
                        <Text style={styles.resendText}>Resend Code</Text>
                    </TouchableOpacity>
                )}

                {loading && (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#25D366" />
                        <Text style={styles.loadingText}>Verifying...</Text>
                    </View>
                )}
            </View>

            {/* Footer */}
            <View style={styles.footer}>
                <MaterialCommunityIcons name="shield-check" size={18} color="#128C7E" />
                <Text style={styles.footerText}>Your phone number will be verified securely</Text>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
    centerContent: { justifyContent: 'center', alignItems: 'center' },
    sendingText: { marginTop: spacing.md, color: '#FFFFFF', fontSize: 16 },
    headerGradient: { paddingTop: Platform.OS === 'ios' ? 50 : 30, paddingBottom: 30, alignItems: 'center' },
    backButton: { position: 'absolute', left: 16, top: Platform.OS === 'ios' ? 50 : 30, width: 40, height: 40, justifyContent: 'center' },
    logoContainer: { marginBottom: spacing.md },
    logoCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    appName: { fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
    subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
    content: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
    title: { fontSize: 16, color: '#333333', textAlign: 'center' },
    phoneNumber: { fontSize: 18, fontWeight: '700', color: '#333333', marginBottom: spacing.xl },
    codeContainer: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: spacing.lg },
    codeInput: { width: 45, height: 55, borderWidth: 2, borderRadius: borderRadius.md, fontSize: 24, fontWeight: '700', textAlign: 'center', color: '#333333', backgroundColor: '#FFFFFF' },
    errorText: { color: '#D32F2F', fontSize: 14, marginBottom: spacing.md, textAlign: 'center' },
    timerText: { fontSize: 14, color: '#666666' },
    timerValue: { fontWeight: '700', color: '#128C7E' },
    resendButton: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, padding: spacing.md, gap: 6, backgroundColor: '#E8F5E9', borderRadius: 20, paddingHorizontal: 20 },
    resendText: { color: '#128C7E', fontSize: 15, fontWeight: '600' },
    loadingContainer: { marginTop: spacing.xl, alignItems: 'center' },
    loadingText: { marginTop: spacing.sm, color: '#128C7E', fontSize: 14 },
    footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.sm },
    footerText: { fontSize: 13, color: '#666666' },
});

export default PhoneVerificationScreen;
