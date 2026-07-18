import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { CargoLogo } from '../components/CargoLogo';
import { Screen } from '../components/Screen';
import {
  AiIllustration,
  RouteIllustration,
  TrackIllustration,
} from '../components/onboarding/OnboardingIllustrations';

const slides = [
  {
    Illustration: TrackIllustration,
    title: 'Track every vehicle in real time',
    body: 'Live GPS, ETA accuracy and driver telemetry across your entire fleet — no manual check-ins.',
  },
  {
    Illustration: RouteIllustration,
    title: 'AI-optimized routes, every morning',
    body: 'Our routing engine reads traffic, weather and load constraints to cut fuel costs and idle time.',
  },
  {
    Illustration: AiIllustration,
    title: 'An AI assistant for your operations',
    body: 'Ask questions in plain English. Get answers, alerts and actions across your entire fleet.',
  },
] as const;

export function OnboardingScreen() {
  const { colors } = useTheme();
  const { completeOnboarding } = useAuth();
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const isLast = index === slides.length - 1;
  const Illustration = slide.Illustration;

  return (
    <Screen>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.topBar}>
          <CargoLogo size="sm" variant="circle" />
          <View style={styles.skipSlot}>
            {!isLast && (
              <TouchableOpacity onPress={completeOnboarding} hitSlop={8}>
                <Text style={[styles.skipText, { color: colors['muted-foreground'] }]}>Skip</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Illustration />

          <View style={styles.textBlock}>
            <Text style={[styles.title, { color: colors.foreground }]}>{slide.title}</Text>
            <Text style={[styles.body, { color: colors['muted-foreground'] }]}>{slide.body}</Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.dots}>
            {slides.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === index
                    ? { backgroundColor: colors.primary, width: 28, height: 6 }
                    : { backgroundColor: colors.border, width: 6, height: 6 },
                ]}
              />
            ))}
          </View>

          <TouchableOpacity
            onPress={isLast ? completeOnboarding : () => setIndex(index + 1)}
            style={[styles.cta, { backgroundColor: colors.primary }]}
            activeOpacity={0.9}
          >
            <Text style={[styles.ctaText, { color: colors['primary-foreground'] }]}>
              {isLast ? 'Get started' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 20,
  },
  skipSlot: {
    minWidth: 48,
    alignItems: 'flex-end',
  },
  skipText: {
    fontSize: 15,
    fontWeight: '500',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    gap: 28,
    paddingBottom: 16,
  },
  textBlock: {
    gap: 12,
    paddingRight: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
  },
  footer: {
    gap: 22,
    paddingTop: 8,
    paddingBottom: 12,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    borderRadius: 3,
  },
  cta: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
