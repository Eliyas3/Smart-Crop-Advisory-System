#include <ESP8266WiFi.h>

const char* WIFI_SSID     = "Eliyas";       
const char* WIFI_PASSWORD = "0123456789";   

// 🔹 Replace with your laptop’s WiFi IPv4 address
const char* SERVER_HOST   = "10.28.20.120";  
const int   SERVER_PORT   = 4000;

const int SOIL_PIN = A0;

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  
  Serial.println("\n✅ WiFi connected!");
  Serial.print("ESP IP: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  float temperature = 27.3;
  float humidity    = 62.5;

  int soilRaw       = analogRead(SOIL_PIN);
  int soilPercent   = map(soilRaw, 1023, 0, 0, 100);

  WiFiClient client;
  if (!client.connect(SERVER_HOST, SERVER_PORT)) {
    Serial.println("❌ Connection to server failed!");
    delay(3000);
    return;
  }

  String body = "{\"temperature\":" + String(temperature,1) +
                ",\"humidity\":" + String(humidity,1) +
                ",\"soil\":" + String(soilPercent) + "}";

  String req =
    String("POST /api/readings HTTP/1.1\r\n") +
    "Host: " + SERVER_HOST + ":" + SERVER_PORT + "\r\n" +
    "Content-Type: application/json\r\n" +
    "Connection: close\r\n" +
    "Content-Length: " + String(body.length()) + "\r\n\r\n" +
    body;

  client.print(req);
  Serial.println("✅ Sent to server: " + body);

  while (client.connected()) {
    while (client.available()) {
      Serial.println(client.readStringUntil('\n'));
    }
  }

  client.stop();
  delay(5000);
}
