import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import GlobalNav from './components/GlobalNav';
import Home from './pages/Home';
import Explore from './pages/Explore';
import CourseDetail from './pages/CourseDetail';
import LearningView from './pages/LearningView';
import CreatorStudio from './pages/CreatorStudio';
import CourseEditor from './pages/CourseEditor';
import DesignSystem from './pages/DesignSystem';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import Landing from './pages/Landing';
import AdminDashboard from './pages/AdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import { useAuth } from './hooks/useAuth';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-card__header">
            <h1>Loading Strata...</h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary context="page">
      <BrowserRouter>
        <GlobalNav />

        <div>
          <Routes>
            <Route path="/" element={user ? <Home /> : <Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/course/:id" element={<CourseDetail />} />
            <Route path="/learn/:id" element={
              <ProtectedRoute>
                <LearningView />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <CreatorStudio />
              </ProtectedRoute>
            } />
            <Route path="/editor" element={
              <ProtectedRoute>
                <CourseEditor />
              </ProtectedRoute>
            } />
            <Route path="/editor/:id" element={
              <ProtectedRoute>
                <CourseEditor />
              </ProtectedRoute>
            } />
            <Route path="/design" element={<DesignSystem />} />
            <Route path="/admin" element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
