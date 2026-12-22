import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import * as Location from "expo-location";

export default function HomeScreen() {
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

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

        <Text style={styles.time}>
          Last Refreshed: {lastUpdated}
        </Text>
      </View>

      {/* Dummy Button */}
      <TouchableOpacity
        style={styles.button}
        onPress={() => console.log("Manual button pressed")}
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