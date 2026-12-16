import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/app-layout";
import { UserProvider, useUser } from "@/store/user";
import AppointmentPage from "@/pages/appointment";
import ApprovalPage from "@/pages/approval";
import ApprovalDetailPage from "@/pages/approval-detail";
import PassPage from "@/pages/pass";
import AccountPage from "@/pages/account";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import ReserveFormPage from "@/pages/reserve-form";
import DemoPage from "@/pages/demo";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { loggedIn } = useUser();
  if (!loggedIn) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/demo" element={<DemoPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppLayout>
              <AppointmentPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/approval"
        element={
          <RequireAuth>
            <AppLayout>
              <ApprovalPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/approval/detail"
        element={
          <RequireAuth>
            <AppLayout>
              <ApprovalDetailPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/pass"
        element={
          <RequireAuth>
            <AppLayout>
              <PassPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/account"
        element={
          <RequireAuth>
            <AppLayout>
              <AccountPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route
        path="/reserve/form"
        element={
          <RequireAuth>
            <AppLayout>
              <ReserveFormPage />
            </AppLayout>
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </HashRouter>
  );
}
