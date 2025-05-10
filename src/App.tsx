import { invoke } from "@tauri-apps/api/core";
import "./App.css";

import { listen } from '@tauri-apps/api/event'
import { useEffect, useState } from 'react'

 function App() {
  const [messages, setMessages] = useState<{ topic: string, payload: string }[]>([]);
  const [command, setCommand] = useState('');
  const [target, setTarget] = useState('sensor/1/cmd');

  useEffect(() => {
    listen<[string, string]>('sensor-data', (event) => {
      const [topic, payload] = event.payload;
      setMessages(prev => [...prev, { topic, payload }]);
    });
  }, []);

  const sendCommand = async () => {
    await invoke('send_command', { topic: target, message: command });
  }
    const sendCommandToAll = async () => {
  await invoke('send_command', {
    topic: 'sensor/all/cmd',
    message: 'restart',
  });
};
  return (
    <div style={{ padding: 20 }}>
      <h1>Sensor Dashboard</h1>

      <div>
        <input
          type="text"
          value={target}
          onChange={e => setTarget(e.target.value)}
          placeholder="Target topic"
        />
        <input
          type="text"
          value={command}
          onChange={e => setCommand(e.target.value)}
          placeholder="Command message"
        />
        <button onClick={sendCommandToAll}>Send TO ALL</button>
        <button onClick={sendCommand}>Send</button>
      </div>

      <div>
        <h2>Live Data</h2>
        <ul>
          {messages.map((msg, idx) => (
            <li key={idx}><strong>{msg.topic}:</strong> {msg.payload}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default App;
