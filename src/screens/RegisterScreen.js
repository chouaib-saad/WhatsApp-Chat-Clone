// Register Screen - User registration with email verification
import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    TouchableOpacity,
} from 'react-native';
import {
    TextInput,
    Button,
    Text,
    useTheme,
    Snackbar,
} from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { spacing, borderRadius } from '../theme';

export function RegisterScreen({ navigation }) {
    const theme = useTheme();
    const { register } = useAuth();

    const [formData, setFormData] = useState({
        name: '',
        pseudo: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const updateField = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleRegister = async () => {
        const { name, email, phone, password, confirmPassword, pseudo } = formData;

        // Validation
        if (!name || !email || !phone || !password) {
            setError('Please fill in all required fields');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError('Please enter a valid email address');
            return;
        }

        try {
            setLoading(true);
            setError('');
            const result = await register(email.trim(), password, { name, pseudo, phone });
            setSuccess(result.message);

            // Navigate to login after short delay
            setTimeout(() => {
                navigation.navigate('Login');
            }, 2000);
        } catch (err) {
            setError(err.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <LinearGradient
                colors={['#075E54', '#128C7E']}
                style={styles.headerGradient}
            >
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <View style={styles.headerContent}>
                    <Text style={styles.headerTitle}>Create Account</Text>
                    <Text style={styles.headerSubtitle}>Join WhatsApp Chat today</Text>
                </View>
            </LinearGradient>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.formContainer}>
                    {/* Full Name */}
                    <TextInput
                        mode="outlined"
                        label="Full Name *"
                        value={formData.name}
                        onChangeText={(value) => updateField('name', value)}
                        style={styles.input}
                        disabled={loading}
                        left={<TextInput.Icon icon="account" />}
                    />

                    {/* Pseudo/Username */}
                    <TextInput
                        mode="outlined"
                        label="Pseudo (Optional)"
                        value={formData.pseudo}
                        onChangeText={(value) => updateField('pseudo', value)}
                        style={styles.input}
                        disabled={loading}
                        left={<TextInput.Icon icon="at" />}
                    />

                    {/* Email */}
                    <TextInput
                        mode="outlined"
                        label="Email Address *"
                        value={formData.email}
                        onChangeText={(value) => updateField('email', value)}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        style={styles.input}
                        disabled={loading}
                        left={<TextInput.Icon icon="email" />}
                    />

                    {/* Phone */}
                    <TextInput
                        mode="outlined"
                        label="Phone Number *"
                        value={formData.phone}
                        onChangeText={(value) => updateField('phone', value)}
                        keyboardType="phone-pad"
                        style={styles.input}
                        disabled={loading}
                        left={<TextInput.Icon icon="phone" />}
                    />

                    {/* Password */}
                    <TextInput
                        mode="outlined"
                        label="Password *"
                        value={formData.password}
                        onChangeText={(value) => updateField('password', value)}
                        secureTextEntry={!showPassword}
                        style={styles.input}
                        disabled={loading}
                        left={<TextInput.Icon icon="lock" />}
                        right={
                            <TextInput.Icon
                                icon={showPassword ? 'eye-off' : 'eye'}
                                onPress={() => setShowPassword(!showPassword)}
                            />
                        }
                    />

                    {/* Confirm Password */}
                    <TextInput
                        mode="outlined"
                        label="Confirm Password *"
                        value={formData.confirmPassword}
                        onChangeText={(value) => updateField('confirmPassword', value)}
                        secureTextEntry={!showPassword}
                        style={styles.input}
                        disabled={loading}
                        left={<TextInput.Icon icon="lock-check" />}
                    />

                    {/* Password hint */}
                    <Text style={[styles.hint, { color: theme.colors.outline }]}>
                        Password must be at least 6 characters
                    </Text>

                    {/* Register Button */}
                    <Button
                        mode="contained"
                        onPress={handleRegister}
                        loading={loading}
                        disabled={loading}
                        style={styles.registerButton}
                        contentStyle={styles.buttonContent}
                        labelStyle={styles.buttonLabel}
                    >
                        {loading ? 'Creating Account...' : 'Create Account'}
                    </Button>

                    {/* Verification notice */}
                    <View style={[styles.noticeContainer, { backgroundColor: theme.colors.surfaceVariant }]}>
                        <MaterialCommunityIcons
                            name="email-check"
                            size={20}
                            color={theme.colors.primary}
                        />
                        <Text style={[styles.noticeText, { color: theme.colors.onSurfaceVariant }]}>
                            A verification email will be sent to confirm your account
                        </Text>
                    </View>

                    {/* Login Link */}
                    <View style={styles.loginContainer}>
                        <Text style={[styles.loginText, { color: theme.colors.onBackground }]}>
                            Already have an account?{' '}
                        </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                            <Text style={[styles.loginLink, { color: theme.colors.primary }]}>
                                Sign In
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            {/* Error Snackbar */}
            <Snackbar
                visible={!!error}
                onDismiss={() => setError('')}
                duration={4000}
                style={{ backgroundColor: theme.colors.error }}
            >
                {error}
            </Snackbar>

            {/* Success Snackbar */}
            <Snackbar
                visible={!!success}
                onDismiss={() => setSuccess('')}
                duration={4000}
                style={{ backgroundColor: theme.colors.success }}
            >
                {success}
            </Snackbar>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    headerGradient: {
        paddingTop: 50,
        paddingBottom: 30,
        paddingHorizontal: spacing.md,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    headerContent: {
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: spacing.xs,
    },
    headerSubtitle: {
        fontSize: 15,
        color: 'rgba(255, 255, 255, 0.85)',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        paddingBottom: spacing.xl,
    },
    formContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
    },
    input: {
        backgroundColor: '#FFFFFF',
        marginBottom: spacing.md,
    },
    hint: {
        fontSize: 12,
        marginBottom: spacing.lg,
        marginTop: -spacing.sm,
    },
    registerButton: {
        borderRadius: borderRadius.md,
        marginBottom: spacing.md,
    },
    buttonContent: {
        paddingVertical: spacing.sm,
    },
    buttonLabel: {
        fontSize: 16,
        fontWeight: '600',
    },
    noticeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: borderRadius.md,
        marginBottom: spacing.lg,
    },
    noticeText: {
        fontSize: 13,
        marginLeft: spacing.sm,
        flex: 1,
    },
    loginContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
    },
    loginText: {
        fontSize: 15,
    },
    loginLink: {
        fontSize: 15,
        fontWeight: '600',
    },
});

export default RegisterScreen;
