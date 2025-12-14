// Typing Indicator Component - Animated dots
import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { spacing, borderRadius } from '../theme';

export function TypingIndicator({ name }) {
    const theme = useTheme();
    const dot1 = useRef(new Animated.Value(0)).current;
    const dot2 = useRef(new Animated.Value(0)).current;
    const dot3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animateDot = (dot, delay) => {
            return Animated.loop(
                Animated.sequence([
                    Animated.delay(delay),
                    Animated.timing(dot, { toValue: 1, duration: 300, useNativeDriver: true }),
                    Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
                ])
            );
        };

        const anim1 = animateDot(dot1, 0);
        const anim2 = animateDot(dot2, 150);
        const anim3 = animateDot(dot3, 300);

        anim1.start();
        anim2.start();
        anim3.start();

        return () => {
            anim1.stop();
            anim2.stop();
            anim3.stop();
        };
    }, []);

    const getDotStyle = (anim) => ({
        transform: [
            {
                translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -6],
                }),
            },
        ],
    });

    return (
        <View style={styles.container}>
            <View style={[styles.bubble, { backgroundColor: theme.dark ? '#1F2C34' : '#FFFFFF' }]}>
                {name && (
                    <Text style={[styles.name, { color: theme.colors.primary }]} numberOfLines={1}>
                        {name}
                    </Text>
                )}
                <View style={styles.dotsContainer}>
                    <Animated.View
                        style={[styles.dot, { backgroundColor: theme.colors.outline }, getDotStyle(dot1)]}
                    />
                    <Animated.View
                        style={[styles.dot, { backgroundColor: theme.colors.outline }, getDotStyle(dot2)]}
                    />
                    <Animated.View
                        style={[styles.dot, { backgroundColor: theme.colors.outline }, getDotStyle(dot3)]}
                    />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'flex-start',
        marginHorizontal: spacing.sm,
        marginVertical: spacing.xs,
    },
    bubble: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 1,
    },
    name: {
        fontSize: 12,
        fontWeight: '600',
        marginBottom: spacing.xs,
    },
    dotsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 20,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginHorizontal: 3,
    },
});

export default TypingIndicator;
