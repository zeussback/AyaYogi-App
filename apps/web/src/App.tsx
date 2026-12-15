import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StaffDashboardPage } from './pages/StaffDashboardPage';
import { StaffLoginPage } from './pages/StaffLoginPage';
import { TableOrderPage } from './pages/TableOrderPage';
import { TableSelectionPage } from './pages/TableSelectionPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<TableSelectionPage />} />
        <Route path="/masa" element={<TableOrderPage />} />
        <Route path="/admin" element={<StaffDashboardPage />} />
        <Route path="/admin/giris" element={<StaffLoginPage />} />
        <Route path="/staff" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
