import {Routes, Route, Navigate} from "react-router-dom"
import Shell from "./components/Shell"
import Landing from "./routes/Landing"
import Dashboard from "./routes/Dashboard"
import VaultDetail from "./routes/VaultDetail"
import ServiceGrid from "./routes/ServiceGrid"

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/vault/:address" element={<VaultDetail />} />
        <Route path="/services" element={<ServiceGrid />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  )
}
