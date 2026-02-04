import createContextHook from '@nkzw/create-context-hook';
import { useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeColors {
    background: string;
    surface: string;
    surfaceSecondary: string;
    text: string;
    textSecondary: string;
    textTertiary: string;
    border: string;
    borderLight: string;
    primary: string;
    primaryLight: string;
    success: string;
    successLight: string;
    warning: string;
    warningLight: string;
    error: string;
    errorLight: string;
}

const lightColors: ThemeColors = {
    background: '#F9FAFB',
    surface: '#FFFFFF',
    surfaceSecondary: '#F3F4F6',
    text: '#111827',
    textSecondary: '#6B7280',
    textTertiary: '#9CA3AF',
    border: '#E5E7EB',
    borderLight: '#F3F4F6',
    primary: '#2563EB',
    primaryLight: '#EFF6FF',
    success: '#059669',
    successLight: '#D1FAE5',
    warning: '#F59E0B',
    warningLight: '#FEF3C7',
    error: '#EF4444',
    errorLight: '#FEE2E2',
};

const darkColors: ThemeColors = {
    background: '#0A0A0B',      // True dark background
    surface: '#161618',          // Elevated surface
    surfaceSecondary: '#1C1C1F', // Cards and sections
    text: '#FAFAFA',             // High contrast white text
    textSecondary: '#A1A1AA',    // Zinc-400 for secondary
    textTertiary: '#71717A',     // Zinc-500 for tertiary
    border: '#27272A',           // Subtle borders
    borderLight: '#18181B',      // Very subtle borders
    primary: '#60A5FA',          // Brighter blue for dark mode
    primaryLight: '#1E3A5F',     // Dark blue for backgrounds
    success: '#34D399',          // Brighter green
    successLight: '#052E16',     // Dark green background
    warning: '#FCD34D',          // Brighter yellow
    warningLight: '#422006',     // Dark yellow/orange background
    error: '#FB7185',            // Brighter red/pink
    errorLight: '#4C0519',       // Dark red background
};

const THEME_STORAGE_KEY = '@parkindia_theme';

export const [ThemeProvider, useTheme] = createContextHook(() => {
    const systemColorScheme = useColorScheme();
    const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
            if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
                setThemeModeState(savedTheme as ThemeMode);
            }
        } catch (error) {
            console.error('Failed to load theme:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const setThemeMode = async (mode: ThemeMode) => {
        try {
            await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
            setThemeModeState(mode);
        } catch (error) {
            console.error('Failed to save theme:', error);
        }
    };

    const isDark = themeMode === 'dark' || (themeMode === 'system' && systemColorScheme === 'dark');
    const colors = isDark ? darkColors : lightColors;

    return {
        themeMode,
        setThemeMode,
        isDark,
        colors,
        isLoading,
    };
});
