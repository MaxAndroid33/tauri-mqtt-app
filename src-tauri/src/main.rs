#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use rumqttc::{AsyncClient, MqttOptions, QoS, Event, Incoming};
use std::sync::Arc;
use tauri::{Emitter, Manager, State};
use tokio::sync::Mutex;

struct AppState {
    mqtt: Arc<Mutex<AsyncClient>>,
}

#[tokio::main]
async fn main() {
    let mqttoptions = MqttOptions::new("tauri-client", "localhost", 1883);
    let (client, mut eventloop) = AsyncClient::new(mqttoptions, 10);
    let mqtt_client = Arc::new(Mutex::new(client));

    let mqtt_for_eventloop = mqtt_client.clone(); // Clone for event loop
    let app_state = AppState {
        mqtt: mqtt_client.clone(),
    };

    tauri::Builder::default()
        .manage(app_state)
        .setup(move |app| {
            let app_handle = app.handle().clone();

            tokio::spawn(async move {
                // Subscribe to topic (NOT async)
                if let Err(e) = mqtt_for_eventloop
                    .lock()
                    .await
                    .subscribe("sensor/+/data", QoS::AtMostOnce)
                    .await
                {
                    eprintln!("Failed to subscribe to topic: {:?}", e);
                }

                // Poll for MQTT messages
                loop {
                    match eventloop.poll().await {
                        Ok(Event::Incoming(Incoming::Publish(p))) => {
                            let topic = p.topic.clone();
                            let payload = String::from_utf8_lossy(&p.payload).to_string();

                            let _ = app_handle.emit("sensor-data", (topic, payload));
                        }
                        Err(e) => {
                            eprintln!("MQTT error: {:?}", e);
                        }
                        _ => {}
                    }
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![send_command])
        .run(tauri::generate_context!())
        .expect("error while running tauri app");
}

#[tauri::command]
async fn send_command(
    topic: String,
    message: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let client = state.mqtt.lock().await;
    client
        .publish(topic, QoS::AtLeastOnce, false, message)
        .await
        .map_err(|e| format!("Failed to publish message: {:?}", e))?;
    Ok(())
}
