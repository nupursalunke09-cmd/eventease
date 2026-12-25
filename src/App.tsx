import { Link, Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import AdminDashboard from './pages/AdminDashboard';
import { ForgotPasswordPage, LoginPage, SignUpPage } from './pages/AuthPages';
import BookingPage from './pages/BookingPage';
import CustomerDashboard from './pages/CustomerDashboard';
import EventDetailPage from './pages/EventDetailPage';
import EventsPage from './pages/EventsPage';
import HomePage from './pages/HomePage';
import OrganizerDashboard from './pages/OrganizerDashboard';
import PackagesPage from './pages/PackagesPage';
import VendorsPage from './pages/VendorsPage';

function NotFoundPage() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-6 pt-28 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-navy-900">Page Not Found</h1>
      <p className="mt-3 max-w-md text-sm text-navy-600">
        The celebration page you are looking for may have moved. Let us guide you back.
      </p>
      <Link to="/" className="btn-gold mt-7">Return Home</Link>
    </div>
  );
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory-100 text-navy-900">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/packages" element={<PackagesPage />} />
          <Route path="/vendors" element={<VendorsPage />} />
          <Route path="/booking" element={<BookingPage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route
            path="/dashboard/customer"
            element={
              <ProtectedRoute allowedRoles={['customer', 'organizer', 'admin']}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/organizer"
            element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <OrganizerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
