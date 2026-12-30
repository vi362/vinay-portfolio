import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminDashboardPage } from './admin/pages/AdminDashboardPage';
import { AdminLoginPage } from './admin/pages/AdminLoginPage';
import { CareerPilotApp } from './careerpilot/CareerPilotApp';
import { CPAdminApp } from './careerpilot/admin/CPAdminApp';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { BlogDetailPage } from './pages/BlogDetailPage';
import { LearningDetailPage } from './pages/LearningDetailPage';
import { PortfolioPage } from './pages/PortfolioPage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<PortfolioPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/learning/:id" element={<LearningDetailPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/careerpilot/admin/*" element={<CPAdminApp />} />
              <Route path="/careerpilot/*" element={<CareerPilotApp />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
