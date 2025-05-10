const mqtt = require('mqtt');
const client = mqtt.connect('mqtt://localhost:1883');

const SENSOR_ID = '2';
const DATA_TOPIC = `sensor/${SENSOR_ID}/data`;
const CMD_TOPIC = `sensor/${SENSOR_ID}/cmd`;
const ALL_CMD_TOPIC = `sensor/all/cmd`;

client.on('connect', () => {
  console.log(`Sensor ${SENSOR_ID} connected`);
  client.subscribe([CMD_TOPIC, ALL_CMD_TOPIC]);

  // Send mock data every second
  setInterval(() => {
    const payload = JSON.stringify({
      id: SENSOR_ID,
      temperature: (20 + Math.random() * 10).toFixed(2),
      humidity: (30 + Math.random() * 20).toFixed(2),
      timestamp: Date.now()
    });
    client.publish(DATA_TOPIC, payload);
    console.log(`Published data: ${payload}`);
  }, 1000);
});

client.on('message', (topic, message) => {
  console.log(`[${topic}] Received command: ${message.toString()}`);
});
