import { usePathname, router } from "expo-router";
import { useEffect } from "react";
import { Alert, BackHandler, Platform } from "react-native";

// Only navigates: never cancels an active duty, changes availability, or starts a new booking.
export const CUSTOMER_HOME = "/user/dashboard" as const;
export const WORKER_HOME = "/worker/dashboard" as const;

export function navigateBookingBack(step: number, totalSteps?: number) {
  if (step <= 1) router.replace(CUSTOMER_HOME);
  else if (step === 2) router.replace("/user/book-worker-step1");
  else if (step === 4 && totalSteps === 4) router.replace("/user/book-worker-select-workers");
  else router.replace("/user/book-worker-step2");
}

export default function RoleBackHandler() {
  const pathname = usePathname();
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      // Auth and system pages may register their own focused handlers.
      if (pathname === CUSTOMER_HOME || pathname === WORKER_HOME) {
        Alert.alert("Exit E-MAN?", "Do you want to close the app?", [
          { text: "Cancel", style: "cancel" },
          { text: "Exit", onPress: () => BackHandler.exitApp() },
        ]);
        return true;
      }
      const routes: Record<string, string> = {
        "/user/active-booking": CUSTOMER_HOME,
        "/user/history": CUSTOMER_HOME,
        "/user/profile": CUSTOMER_HOME,
        "/user/booking-details": "/user/history",
        "/user/rating": CUSTOMER_HOME,
        "/user/create-booking": CUSTOMER_HOME,
        "/user/book-worker-step1": CUSTOMER_HOME,
        "/user/book-worker-step2": "/user/book-worker-step1",
        "/user/book-worker-step3": "/user/book-worker-step2",
        "/user/book-worker-select-workers": "/user/book-worker-step2",
        "/worker/available": WORKER_HOME,
        "/worker/active-duty": WORKER_HOME,
        "/worker/duty-in-progress": WORKER_HOME,
        "/worker/cancelled-duty": WORKER_HOME,
        "/worker/history": WORKER_HOME,
        "/worker/wallet": WORKER_HOME,
        "/worker/profile": WORKER_HOME,
        "/worker/booking-details": "/worker/history",
        "/worker/rate-client": WORKER_HOME,
      };
      const destination = routes[pathname];
      if (destination) {
        router.replace(destination as any);
        return true;
      }
      if (pathname === "/user/payment-return") return true; // Payment status recovery in progress.
      return false;
    });
    return () => subscription.remove();
  }, [pathname]);
  return null;
}
