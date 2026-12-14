import { Platform } from "react-native";

/**
 * Apply the user's analytics consent choice across Firebase Analytics,
 * Crashlytics, and (when accepted) Microsoft Clarity.
 *
 * Native-only: returns early on web/other platforms. Safe to call when
 * Firebase isn't configured - silently skips if no Firebase apps exist.
 *
 * @param enabled - Whether analytics collection should be enabled.
 */
export async function applyAnalyticsCollection(enabled: boolean): Promise<void> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return;
  try {
    const { getApps } = await import("@react-native-firebase/app");
    const { getAnalytics, setAnalyticsCollectionEnabled } = await import("@react-native-firebase/analytics");
    const { getCrashlytics, setCrashlyticsCollectionEnabled } = await import("@react-native-firebase/crashlytics");
    const { getPerformance } = await import("@react-native-firebase/perf");

    // In React Native, Firebase auto-initializes from google-services.json at native module load.
    // If no apps exist, Firebase isn't available, so skip analytics setup.
    if (getApps().length === 0) return;

    // Test builds never report, even if the tester taps "Allow".
    if (process.env.EXPO_PUBLIC_CUE_TEST_BUILD === "1") enabled = false;

    await setAnalyticsCollectionEnabled(getAnalytics(), enabled);
    await setCrashlyticsCollectionEnabled(getCrashlytics(), enabled);
    getPerformance().dataCollectionEnabled = enabled;

    if (enabled) {
      const clarityKey = process.env.EXPO_PUBLIC_CLARITY_KEY;
      if (clarityKey) {
        const Clarity = await import("@microsoft/react-native-clarity");
        Clarity.initialize(clarityKey, { logLevel: Clarity.LogLevel.None });
      }
    }
  } catch (e) {
    if (__DEV__) console.warn("[Analytics] applyAnalyticsCollection failed:", e);
  }
}
