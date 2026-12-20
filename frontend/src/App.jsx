import { useState } from "react";

export default function App() {
  const [message, setMessage] = useState("Click the button to check the backend.");

  async function checkBackend() {
    try {
      const response = await fetch("/api");
      const data = await response.json();
      setMessage(JSON.stringify(data, null, 2));
    } catch {
      setMessage("Backend is not reachable. Check the backend Pod and Service.");
    }
  }

  return (
    <main style={{ fontFamily: "Arial", margin: "48px auto", maxWidth: 700 }}>
      <h1>GISFY Demo Application</h1>
      <p>React frontend + Node.js backend + PostgreSQL</p>
      <button onClick={checkBackend}>Check backend</button>
      <pre>{message}</pre>
    </main>
  );
}
