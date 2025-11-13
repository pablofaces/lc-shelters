import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/components/ui/toast-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/domain/contexts/AuthContext";
import { TenantProvider } from "@/domain/contexts/TenantContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import ResetPassword from "./pages/ResetPassword";
import { RecoverPassword } from "./pages/RecoverPassword";
import NoAccess from "./pages/NoAccess";
import FAQs from "./pages/FAQs";
import Downloads from "./pages/Downloads";
import Privacy from "./pages/Privacy";
import UserRegistration from "./pages/external/UserRegistration";
import SurveySubmission from "./pages/external/SurveySubmission";
import SurveySuccess from "./pages/external/SurveySuccess";
import ArchitectPortal from "./pages/external/ArchitectPortal";
import Dashboard from "./pages/app/Dashboard";
import Projects from "./pages/app/Projects";
import BusStops from "./pages/app/BusStops";
import BusStopDetail from "./pages/app/BusStopDetail";
import ProjectNew from "./pages/app/ProjectNew";
import ProjectEdit from "./pages/app/ProjectEdit";
import ProjectDetail from "./pages/app/ProjectDetail";
import SiteEvaluation from "./pages/app/SiteEvaluation";
import TechnicalPackReview from "./pages/app/TechnicalPackReview";
import Tasks from "./pages/app/Tasks";
import Documents from "./pages/app/Documents";
import FacesSubmittals from "./pages/app/FacesSubmittals";
import ScoringWeightsManagement from "./pages/app/ScoringWeightsManagement";
import ShelvedProjectsDashboard from "./pages/app/ShelvedProjectsDashboard";
import Analytics from "./pages/app/Analytics";
import UserProfile from "./pages/app/UserProfile";
import Help from "./pages/app/Help";
import AdminUsers from "./pages/app/admin/Users";
import AdminSettings from "./pages/app/admin/Settings";
import FAQManagement from "./pages/app/admin/FAQManagement";
import AdminEventsPage from "./pages/AdminEventsPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <TenantProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<UserRegistration />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/recover-password" element={<RecoverPassword />} />
              <Route path="/no-access" element={<ProtectedRoute><NoAccess /></ProtectedRoute>} />
              <Route path="/faqs" element={<FAQs />} />
              <Route path="/downloads" element={<Downloads />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/survey/:token" element={<SurveySubmission />} />
              <Route path="/survey/:token/manual" element={<SurveySubmission manualMode={true} />} />
              <Route path="/survey/:token/success" element={<SurveySuccess />} />
              <Route path="/architect/:token" element={<ArchitectPortal />} />

              
              {/* Protected App Routes */}
              <Route path="/app" element={<Navigate to="/app/dashboard" replace />} />
              <Route path="/app/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/app/projects" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
              <Route path="/app/bus-stops" element={<ProtectedRoute><BusStops /></ProtectedRoute>} />
              <Route path="/app/bus-stops/:id" element={<ProtectedRoute><BusStopDetail /></ProtectedRoute>} />
              <Route path="/app/projects/new" element={<ProtectedRoute><ProjectNew /></ProtectedRoute>} />
              <Route path="/app/projects/:id/edit" element={<ProtectedRoute><ProjectEdit /></ProtectedRoute>} />
              <Route path="/app/projects/:id" element={<ProtectedRoute><ProjectDetail /></ProtectedRoute>} />
              <Route path="/app/projects/:id/survey-evaluation" element={<ProtectedRoute><SiteEvaluation /></ProtectedRoute>} />
              <Route path="/app/projects/:id/technical-pack/:packId" element={<ProtectedRoute><TechnicalPackReview /></ProtectedRoute>} />
              <Route path="/app/tasks" element={<ProtectedRoute><Tasks /></ProtectedRoute>} />
              <Route path="/app/documents" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
              <Route path="/app/faces-submittals" element={<ProtectedRoute><FacesSubmittals /></ProtectedRoute>} />
              <Route path="/app/scoring-weights-management" element={<ProtectedRoute><ScoringWeightsManagement /></ProtectedRoute>} />
              <Route path="/app/shelved-projects-dashboard" element={<ProtectedRoute><ShelvedProjectsDashboard /></ProtectedRoute>} />
              <Route path="/app/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
              
              {/* User Profile & Settings */}
              <Route path="/app/profile" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
              <Route path="/app/settings" element={<ProtectedRoute><AdminSettings /></ProtectedRoute>} />
              <Route path="/app/team" element={<ProtectedRoute adminOnly><AdminUsers /></ProtectedRoute>} />
              <Route path="/app/admin" element={<ProtectedRoute adminOnly><AdminSettings /></ProtectedRoute>} />
              <Route path="/app/help" element={<ProtectedRoute><Help /></ProtectedRoute>} />
              
              {/* Admin Routes */}
              <Route path="/app/admin/users" element={<ProtectedRoute adminOnly><AdminUsers /></ProtectedRoute>} />
              <Route path="/app/admin/settings" element={<ProtectedRoute adminOnly><AdminSettings /></ProtectedRoute>} />
              <Route path="/app/admin/faq" element={<ProtectedRoute adminOnly><FAQManagement /></ProtectedRoute>} />
              <Route path="/app/admin/events" element={<ProtectedRoute adminOnly><AdminEventsPage /></ProtectedRoute>} />
              
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TenantProvider>
      </AuthProvider>
      <ToastProvider />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
