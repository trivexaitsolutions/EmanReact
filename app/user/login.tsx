import { storeMobileToken } from "../../utils/mobileAuthClient";
import { useI18n } from '../../i18n';
// app/user/login.tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { router, Stack, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { API_URL } from "../../constants/api";

export default function CustomerLoginScreen() {
  const { t, entityText, refreshTranslations } = useI18n();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);
  // Store an absolute timestamp so backgrounding the app cannot reset the 60s cooldown.
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [resendRemaining, setResendRemaining] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const keepFormVisible = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 120);
  };

  // Login Field
  const [loginId, setLoginId] = useState(""); // Isme phone ya email kuch bhi daal sakte hain

  // Register Fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [clientType, setClientType] = useState<"Individual" | "Company">("Individual");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("Warehouse");
  const [gstNumber, setGstNumber] = useState("");

  // OTP Field
  const [otp, setOtp] = useState("");
  const [customerId, setCustomerId] = useState<number | null>(null);

  useEffect(() => {
    if (!isOtpSent) return;
    const tick = () => setResendRemaining(Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isOtpSent, resendAvailableAt]);

  const backToDetails = useCallback(() => {
    setIsOtpSent(false);
    setOtp("");
    setCustomerId(null);
  }, []);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (isOtpSent) { backToDetails(); return true; }
      router.replace("/");
      return true;
    });
    return () => subscription.remove();
  }, [isOtpSent, backToDetails]));

  const handleSendOtp = async () => {
    if (isLoading || (isOtpSent && Date.now() < resendAvailableAt)) return;
    setIsLoading(true);
    try {
      let payload = {};

      if (isRegisterMode) {
        // Naye user ke liye Name, Phone, Email teeno chahiye
        if (!name.trim() || !phone.trim() || !email.trim()) {
          Alert.alert(
            t("Zaroori Hai"),
            t("Kripya Name, Phone aur Email teeno daalein."),
          );
          setIsLoading(false);
          return;
        }
        if (!/^\d{10}$/.test(phone.trim())) {
          Alert.alert(t("Invalid Phone"), t("Please enter a valid 10-digit mobile number."));
          return;
        }
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
          Alert.alert(t("Invalid Email"), t("Please enter a valid email address."));
          return;
        }
        if (clientType === "Company" && !businessName.trim()) {
          Alert.alert(t("Company Details"), t("Company name is required."));
          return;
        }
        payload = {
          name: name.trim().toLocaleUpperCase(),
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          clientType,
          businessName: clientType === "Company" ? businessName.trim().toLocaleUpperCase() : undefined,
          businessType: clientType === "Company" ? businessType : undefined,
          gstNumber: clientType === "Company" ? gstNumber.trim().toUpperCase() : undefined,
        };
      } else {
        // Purane user ke liye sirf loginId (Phone ya Email) chahiye
        if (!loginId.trim()) {
          Alert.alert(
            t("Zaroori Hai"),
            t("Kripya apna Phone Number ya Email daalein."),
          );
          setIsLoading(false);
          return;
        }
        // Reject malformed identifiers before requesting an OTP.
        const isEmail = loginId.includes("@");
        if (isEmail ? !/^\S+@\S+\.\S+$/.test(loginId.trim()) : !/^\d{10}$/.test(loginId.trim())) {
          Alert.alert(t("Error"), t("Please enter a valid phone number or email."));
          return;
        }
        payload = isEmail
          ? { email: loginId.trim().toLowerCase() }
          : { phone: loginId.trim() };
      }

      const response = await axios.post(`${API_URL}/user/send-otp`, payload);

      if (response.data.success) {
        setCustomerId(response.data.customerId);
        setIsOtpSent(true);
        setOtp("");
        setResendAvailableAt(Date.now() + 60_000);
        setResendRemaining(60);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
      } else {
        Alert.alert(t("Error"), response.data?.message || t("Unable to send OTP."));
      }
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.message || "Server se connect nahi ho paya.";
      Alert.alert(t("Error"), errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const getPushToken = async () => {
    let token;
    if (Device.isDevice) {
      // Token sirf asli phone me generate hota hai
      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") {
        console.log("Permission not granted for Push Notifications");
        return null;
      }
      try {
        // Token nikalne ka Expo method
        token = (await Notifications.getExpoPushTokenAsync()).data;
        console.log("Customer Push Token Generated:", token);
      } catch (error) {
        console.log("Token generation error:", error);
      }
    } else {
      console.log("Must use physical device for Push Notifications");
    }
    return token;
  };

  const handleVerifyOtp = async () => {
    if (otp.trim().length !== 6) {
      Alert.alert(t("Error"), t("Sahi OTP daalein."));
      return;
    }

    if (isLoading || !isOtpSent || !customerId) return;
    setIsLoading(true);
    try {
      const expoPushToken = await getPushToken();
      const response = await axios.post(`${API_URL}/user/verify-otp`, {
        customerId,
        otp: otp.trim(),
        pushToken: expoPushToken, // 👈 Naya addition
      });

      if (response.data.success) {
        await storeMobileToken(response.data.accessToken, "user");
        await AsyncStorage.setItem(
          "customerSession",
          JSON.stringify(response.data.customer),
        );
        // Alert.alert("Welcome!", "Aapka login successful ho gaya hai.");
        await AsyncStorage.setItem("activeRole", "user");
        // Check Admin translations on every successful Customer login (non-blocking).
        void refreshTranslations();
        router.replace("/user/dashboard");
      } else {
        Alert.alert(t("Error"), response.data?.message || t("Invalid or expired OTP."));
      }
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.message || "Galat OTP ya expire ho chuka hai.";
      Alert.alert(t("Error"), errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t("E-MAN CUSTOMER")}</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.titleText}>
          {isOtpSent ? t("Verify OTP") : isRegisterMode ? t("Naya Account Banayein") : t("Login Karein")}
        </Text>
        <Text style={styles.subText}>
          {isOtpSent
            ? t("Enter the 6-digit OTP sent to your phone or email.")
            : isRegisterMode
              ? t("Apni details daalein taaki hum aapka account bana sakein.")
              : t("Apna registered Phone Number ya Email daalein.")}
        </Text>

        <View style={styles.form}>
          {!isOtpSent ? (
            <>
          {/* ----- REGISTER FIELDS (Sirf tab dikhenge jab New Login chuna ho) ----- */}
          {isRegisterMode ? (
            <>
              <Text style={{ fontWeight: "700", color: "#334155", marginBottom: 8 }}>{t("Registration Type")}</Text>
              <View style={{ flexDirection: "row", gap: 12, marginBottom: 15 }}>
                {(["Individual", "Company"] as const).map((type) => (
                  <TouchableOpacity key={type} disabled={isOtpSent} onPress={() => setClientType(type)}
                    style={{ flex: 1, padding: 12, borderRadius: 12, alignItems: "center", borderWidth: 1,
                      borderColor: clientType === type ? "#059669" : "#CBD5E1", backgroundColor: clientType === type ? "#D1FAE5" : "#FFFFFF" }}>
                    <Text style={{ color: "#064E3B", fontWeight: "700" }}>{t(type)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.fieldLabel}>{t("Full Name *")}</Text>
              <TextInput
                style={styles.input}
                placeholderTextColor="#6B7280"
                placeholder={t("Full Name")}
                value={name}
                onChangeText={value => setName(value.toLocaleUpperCase())}
                autoCapitalize="characters"
                editable={!isOtpSent}
              />
              {clientType === "Company" && (
                <>
                  <Text style={styles.fieldLabel}>{t("Company Name *")}</Text>
                  <TextInput style={styles.input} placeholderTextColor="#6B7280" placeholder={t("Company Name *")} value={businessName}
                    onChangeText={value => setBusinessName(value.toLocaleUpperCase())}
                    autoCapitalize="characters" editable={!isOtpSent} />
                  <Text style={{ fontWeight: "700", color: "#334155", marginBottom: 8 }}>{t("Industry Type")}</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 15 }}>
                    {["Warehouse", "Construction", "Retail", "Other"].map(type => (
                      <TouchableOpacity key={type} disabled={isOtpSent} onPress={() => setBusinessType(type)}
                        style={{ paddingVertical: 8, paddingHorizontal: 11, borderRadius: 9, borderWidth: 1,
                          borderColor: businessType === type ? "#059669" : "#CBD5E1", backgroundColor: businessType === type ? "#D1FAE5" : "#FFFFFF" }}>
                        <Text style={{ color: "#111827", fontWeight: "600" }}>{t(type)}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text style={styles.fieldLabel}>{t("GST Number (optional)")}</Text>
                  <TextInput style={styles.input} placeholderTextColor="#6B7280" placeholder={t("GST Number (optional)")} value={gstNumber}
                    onChangeText={value => setGstNumber(value.toUpperCase())}
                    maxLength={15} autoCapitalize="characters" editable={!isOtpSent} />
                </>
              )}
              <Text style={styles.fieldLabel}>{t("Phone Number *")}</Text>
              <TextInput
                style={styles.input}
                placeholderTextColor="#6B7280"
                placeholder={t("Phone Number")}
                keyboardType="numeric"
                maxLength={10}
                value={phone}
                onChangeText={setPhone}
                editable={!isOtpSent}
                onFocus={keepFormVisible}
              />
              <Text style={styles.fieldLabel}>{t("Email Address *")}</Text>
              <TextInput
                style={styles.input}
                placeholderTextColor="#6B7280"
                placeholder={t("Email Address")}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                editable={!isOtpSent}
                onFocus={keepFormVisible}
              />
            </>
          ) : (
            /* ----- LOGIN FIELD (Default) ----- */
            <>
            <Text style={styles.fieldLabel}>{t("Registered Phone Number or Email")}</Text>
            <TextInput
              style={styles.input}
              placeholderTextColor="#6B7280"
              placeholder={t("Phone Number / Email")}
              autoCapitalize="none"
              value={loginId}
              onChangeText={setLoginId}
              editable={!isOtpSent} // OTP aane ke baad isko lock kar denge
              onFocus={keepFormVisible}
            />
            </>
          )}


              <TouchableOpacity
                style={[styles.mainButton, styles.sendButton]}
                onPress={handleSendOtp}
                disabled={isLoading}
                accessibilityRole="button"
              >
                {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t("Send OTP")}</Text>}
              </TouchableOpacity>
          {/* ----- TOGGLE BUTTON (Naya Account / Purana Account) ----- */}
          {!isOtpSent && ( // OTP aane ke baad mode change karne ka option chhupa denge
            <TouchableOpacity
              style={styles.toggleContainer}
              onPress={() => {
                setIsRegisterMode(!isRegisterMode);
                setLoginId("");
                setName("");
                setPhone("");
                setEmail("");
              }}
            >
              <Text style={styles.toggleText}>
                {isRegisterMode
                  ? t("Pehle se account hai? Login karein")
                  : t("Naya user? Create Account (New Login)")}
              </Text>
            </TouchableOpacity>
          )}
            </>
          ) : (
            <>
              <Text style={styles.fieldLabel}>{t("OTP (6 digits)")}</Text>
              <TextInput
                style={[styles.input, styles.otpInput]}
                placeholder={t("OTP daalein")}
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                maxLength={6}
                value={otp}
                onChangeText={(value) => setOtp(value.replace(/\D/g, ""))}
                autoFocus
                onFocus={keepFormVisible}
                returnKeyType="done"
                onSubmitEditing={() => void handleVerifyOtp()}
              />
              <View style={styles.resendRow}>
                <TouchableOpacity
                  onPress={handleSendOtp}
                  disabled={isLoading || resendRemaining > 0}
                  accessibilityRole="button"
                  style={[styles.resendButton, (isLoading || resendRemaining > 0) && styles.resendDisabled]}
                >
                  <Text style={[styles.otpActionText, (isLoading || resendRemaining > 0) && styles.disabledText]}>
                    {t("Resend OTP")}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.timerText}>
                  {resendRemaining > 0 ? `00:${String(resendRemaining).padStart(2, "0")}` : t("You can resend OTP now")}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.mainButton, styles.verifyButton]}
                onPress={handleVerifyOtp}
                disabled={isLoading || otp.length !== 6}
                accessibilityRole="button"
              >
                {isLoading ? <ActivityIndicator color="#fff" /> : (
                  <Text style={styles.buttonText}>{t(isRegisterMode ? "Verify & Register" : "Submit")}</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity style={styles.changeIdentifierButton} disabled={isLoading} onPress={backToDetails}>
                <Text style={styles.otpActionText}>{t("Change Email / Phone")}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  keyboardView: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 140 },
  header: {
    backgroundColor: "#0052CC",
    paddingTop: 50,
    paddingBottom: 20,
    alignItems: "center",
    elevation: 4,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  content: { flexGrow: 1, padding: 24, marginTop: 20 },
  titleText: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 10,
  },
  subText: { fontSize: 14, color: "#6B7280", marginBottom: 30, lineHeight: 20 },
  form: { gap: 10 },
  fieldLabel: { color: "#111827", fontSize: 14, fontWeight: "700", marginBottom: 3 },
  resendRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  resendButton: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8, backgroundColor: "#EFF6FF" },
  resendDisabled: { backgroundColor: "#F1F5F9" },
  timerText: { fontSize: 13, color: "#475569", fontWeight: "700" },
  disabledText: { color: "#94A3B8" },
  changeIdentifierButton: { alignSelf: "center", marginTop: 12, padding: 9 },
  otpActionText: { color: "#0052CC", fontSize: 14, fontWeight: "700" },
  input: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#111827",
  },

  // OTP box ki styling
  otpInput: { textAlign: "center", fontSize: 20, letterSpacing: 5 },
  disabledInput: {
    backgroundColor: "#F3F4F6",
    color: "#374151",
    borderColor: "#CBD5E1",
  }, // Band hone par grey dikhega

  mainButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
    elevation: 2,
  },
  sendButton: { backgroundColor: "#3B82F6" }, // Blue color OTP bhejne ke liye
  verifyButton: { backgroundColor: "#10B981" }, // Green color Verify ke liye
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },

  toggleContainer: { marginTop: 20, alignItems: "center", padding: 10 },
  toggleText: { color: "#0052CC", fontSize: 16, fontWeight: "bold" },
});
