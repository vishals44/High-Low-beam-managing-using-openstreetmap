import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import * as Location from "expo-location";

// your computer's IP address, same as in the Login and Register screens
const API = "http://10.165.8.98:3000";;

export default function HomeScreen({ route }) {
  const { user_id } = route.params; // sent by LoginScreen
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const busy = useRef(false); // stops slow requests from piling up
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const send = async (path, body = {}) => {
    try {
      const response = await fetch(`${API}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id, ...body }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return null;
      }
      setError("");
      return data;
    } catch (e) {
      console.log(e);
      setError("Cannot connect to server");
      return null;
    }
  };

  const handleManual = async () => {
    const data = await send("/manual");
    if (data) setResult({ beam: "LOW", reason: data.message });
  };

  const getLocation = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== "granted") {
      console.log("Location permission denied");
      return;
    }

    let location = await Location.getCurrentPositionAsync({});

    const lat = location.coords.latitude;
    const lon = location.coords.longitude;

    setLatitude(lat);
    setLongitude(lon);

    const time = new Date().toLocaleTimeString();
    setLastUpdated(time);

    if (busy.current) return;
    busy.current = true;
    const data = await send("/analyze", { latitude: lat, longitude: lon });
    if (data) setResult(data);
    busy.current = false;
  };

  useEffect(() => {
    // first fetch
    getLocation();

    // auto refresh every 10 seconds
    const interval = setInterval(() => {
      getLocation();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>GPS Coordinates</Text>

      <View style={styles.card}>
        <Text style={styles.text}>Latitude = {latitude}</Text>
        <Text style={styles.text}>Longitude = {longitude}</Text>

        <Text style={styles.text}>Beam = {result?.beam}</Text>
        <Text style={styles.text}>Reason = {result?.reason}</Text>
        <Text style={styles.text}>Road = {result?.place_name}</Text>
        {error ? <Text style={styles.text}>{error}</Text> : null}

        <Text style={styles.time}>
          Last Refreshed: {lastUpdated}
        </Text>
      </View>

      {/* Manual override */}
      <TouchableOpacity
        style={styles.button}
        onPress={handleManual}
      >
        <Text style={styles.buttonText}>Manual</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
    paddingTop: 80,
    alignItems: "center",
  },
  title: {
    fontSize: 26,
    color: "#4DA6FF",
    marginBottom: 20,
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.1)",
    padding: 25,
    borderRadius: 15,
    width: "85%",
  },
  text: {
    fontSize: 18,
    color: "white",
    marginBottom: 10,
  },
  time: {
    marginTop: 10,
    color: "#aaa",
    fontSize: 14,
  },
  button: {
    marginTop: 30,
    backgroundColor: "#ff4d4d",
    padding: 15,
    borderRadius: 10,
    width: 200,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});