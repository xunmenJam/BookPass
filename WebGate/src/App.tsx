import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/app-layout";
import { DeviceProvider, useDevice } from "@/store/device";
import HomePage from "@/pages/home";
import CheckPage from "@/pages/check";
import RecordsPage from "@/pages/records";
import SettingsPage from "@/pages/settings";
import LoginPage from "@/pages/login";
import DemoPage from "@/pages/demo";

function RequireDevice({ children }: { children: React.ReactNode }) {
  const { sn } = useDevice();
  if (!sn) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function GateRoute({ children }: { children: React.ReactNode }) {
  return (
    <RequireDevice>
      <AppLayout>{children}</AppLayout>
    </RequireDevice>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/demo" element={<DemoPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<GateRoute><HomePage /></GateRoute>} />
      <Route path="/check" element={<GateRoute><CheckPage /></GateRoute>} />
      <Route path="/records" element={<GateRoute><RecordsPage /></GateRoute>} />
      <Route path="/settings" element={<GateRoute><SettingsPage /></GateRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <DeviceProvider>
        <AppRoutes />
      </DeviceProvider>
    </HashRouter>
  );
}
