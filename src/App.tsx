import React, { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SettingsProvider } from "./context/SettingsContext";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { HomePage } from "./pages/HomePage";
import { TourismPage } from "./pages/TourismPage";
import { AttractionDetailPage } from "./pages/AttractionDetailPage";
import { EventsPage } from "./pages/EventsPage";
import { EventDetailPage } from "./pages/EventDetailPage";
import { DirectoryPage } from "./pages/DirectoryPage";
import { DirectoryDetailPage } from "./pages/DirectoryDetailPage";
import { ServicesPage } from "./pages/ServicesPage";
import { ServiceDetailPage } from "./pages/ServiceDetailPage";
import { NewsPage } from "./pages/NewsPage";
import { GalleryPage } from "./pages/GalleryPage";
import { TrackPage } from "./pages/TrackPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { AccountPage } from "./pages/AccountPage";
import { NotFoundPage, PrivacyPage, SitemapPage, TermsPage } from "./pages/LegalPages";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminAttractionsPage } from "./pages/admin/AdminAttractionsPage";
import { AdminEventsPage } from "./pages/admin/AdminEventsPage";
import { AdminBookingsPage } from "./pages/admin/AdminBookingsPage";
import { AdminDirectoryPage } from "./pages/admin/AdminDirectoryPage";
import { AdminServicesPage } from "./pages/admin/AdminServicesPage";
import { AdminNewsPage } from "./pages/admin/AdminNewsPage";
import { AdminCommunityPage } from "./pages/admin/AdminCommunityPage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { AdminSettingsPage } from "./pages/admin/AdminSettingsPage";

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Admin routes (dedicated sidebar layout) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="attractions" element={<AdminAttractionsPage />} />
              <Route path="events" element={<AdminEventsPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="directory" element={<AdminDirectoryPage />} />
              <Route path="services" element={<AdminServicesPage />} />
              <Route path="news" element={<AdminNewsPage />} />
              <Route path="community" element={<AdminCommunityPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            {/* Public & resident portal routes */}
            <Route
              path="*"
              element={
                <Layout>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/tourism" element={<TourismPage />} />
                    <Route path="/tourism/:id" element={<AttractionDetailPage />} />
                    <Route path="/events" element={<EventsPage />} />
                    <Route path="/events/:id" element={<EventDetailPage />} />
                    <Route path="/directory" element={<DirectoryPage />} />
                    <Route path="/directory/:id" element={<DirectoryDetailPage />} />
                    <Route path="/services" element={<ServicesPage />} />
                    <Route path="/services/:slug" element={<ServiceDetailPage />} />
                    <Route path="/news" element={<NewsPage />} />
                    <Route path="/gallery" element={<GalleryPage />} />
                    <Route path="/track" element={<TrackPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route
                      path="/account"
                      element={
                        <ProtectedRoute>
                          <AccountPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/sitemap" element={<SitemapPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Layout>
              }
            />
          </Routes>
        </BrowserRouter>
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;
