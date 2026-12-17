import { useI18n } from '../../i18n';
// app/user/history.tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Stack, router } from "expo-router";
import {
  Calendar,
  ChevronLeft,
  Clock,
  Wallet,
  Users,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { API_URL } from "../../constants/api";
import { formatBookingRupees } from "../../utils/bookingMoney";

export default function BookingHistory() {
  const { t, entityText } = useI18n();
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const session = await AsyncStorage.getItem("customerSession");
      if (session) {
        const parsedData = JSON.parse(session);
        const response = await axios.get(
          `${API_URL}/user/booking-history/${parsedData.id}`,
        );
        if (response.data.success) {
          setHistory(response.data.history);
        }
      }
    } catch (error) {
      console.log("Error fetching history", error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderBookingItem = ({ item }: any) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.7}
      onPress={() => {
        // 🚀 SMART ROUTING LOGIC YAHAN HAI
        if (item.status === "COMPLETED" || item.status === "CANCELLED") {
          router.push({
            pathname: "/user/booking-details",
            params: { id: item.id },
          });
        } else {
          // ASSIGNED ya IN_PROGRESS ke liye naya page khulega
          router.push({
            pathname: "/user/active-booking",
            params: { id: item.id },
          });
        }
      }}
    >
      <View style={styles.cardHeader}>
        <View style={styles.dateContainer}>
          <Calendar color="#6B7280" size={16} />
          <Text style={styles.dateText}>
            {new Date(item.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                item.status === "COMPLETED" ? "#ECFDF5" : "#FEF3C7",
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: item.status === "COMPLETED" ? "#059669" : "#D97706" },
            ]}
          >
            {t(String(item.status || "").replace(/_/g, " "))}
          </Text>
        </View>
      </View>

      <Text style={styles.nakaName}>
        {item.naka?.id ? entityText("NAKA", item.naka) : (item.naka?.name || t("General Booking"))}
      </Text>

      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Users color="#6B7280" size={18} />
          <Text style={styles.detailValue}>
            {item.workerCount || item.workers?.length}{t(" Workers")}</Text>
        </View>
        <View style={styles.detailItem}>
          <Wallet color="#6B7280" size={18} />
          <Text style={styles.detailValue}>{formatBookingRupees(item.totalAmount ?? item.amount)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace("/user/dashboard")} style={styles.backBtn}>
          <ChevronLeft color="#000" size={28} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("Booking History")}</Text>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color="#000" style={{ flex: 1 }} />
      ) : history.length > 0 ? (
        <FlatList
          data={history}
          keyExtractor={(item: any) => item.id.toString()}
          renderItem={renderBookingItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyState}>
          <Clock color="#D1D5DB" size={60} />
          <Text style={styles.emptyText}>{t("Abhi tak koi bookings nahi ki hain.")}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    paddingTop: 50,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderColor: "#E5E7EB",
  },
  backBtn: { marginRight: 15 },
  headerTitle: { fontSize: 20, fontWeight: "900", color: "#111827" },
  listContent: { padding: 20 },
  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dateContainer: { flexDirection: "row", alignItems: "center" },
  dateText: {
    marginLeft: 6,
    color: "#6B7280",
    fontWeight: "600",
    fontSize: 13,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
  nakaName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 15,
  },
  detailsRow: { flexDirection: "row", justifyContent: "space-between" },
  detailItem: { flexDirection: "row", alignItems: "center" },
  detailValue: {
    marginLeft: 8,
    fontSize: 15,
    color: "#4B5563",
    fontWeight: "700",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyText: {
    marginTop: 15,
    fontSize: 16,
    color: "#9CA3AF",
    textAlign: "center",
    fontWeight: "600",
  },
});
