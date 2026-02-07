import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ParkingProvider } from "@/contexts/ParkingContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { RevenueCatProvider } from "@/contexts/RevenueCatContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CreditsProvider } from "@/contexts/CreditsContext";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { isAuthenticated, isLoading, session } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // Only welcome and login should redirect authenticated users away
    const inLoginGroup = segments[0] === 'welcome' || segments[0] === 'login';
    // register-vehicle should be accessible whether authenticated or not
    const isRegisterVehicle = segments[0] === 'register-vehicle';

    if (!isAuthenticated && !session && !inLoginGroup && !isRegisterVehicle) {
      router.replace('/welcome');
    } else if ((isAuthenticated || session) && inLoginGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, session, isLoading, segments]);

  return (
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register-vehicle" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <RevenueCatProvider>
            <CreditsProvider>
              <ParkingProvider>
                <GestureHandlerRootView style={{ flex: 1 }}>
                  <RootLayoutNav />
                </GestureHandlerRootView>
              </ParkingProvider>
            </CreditsProvider>
          </RevenueCatProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
