import { Routes, Route, Navigate, useSearchParams, useLocation } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { PassengerLayout } from './layouts/PassengerLayout';
import { AdminAuthGuard } from './components/auth/AdminAuthGuard';
import { PassengerAuthGuard } from './components/auth/PassengerAuthGuard';
import { RoleGuard } from './components/auth/RoleGuard';
import { RouteAccessGuard } from './components/auth/RouteAccessGuard';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ActivitiesPage } from './pages/ActivitiesPage';
import { ExcursionsPage } from './pages/ExcursionsPage';
import { ExcursionDetailPage } from './pages/ExcursionDetailPage';
import { ProviderDirectoryPage } from './pages/ProviderDirectoryPage';
import { ActivityDetailPage } from './pages/ActivityDetailPage';
import { PosPage } from './pages/PosPage';
import { ItineraryPage } from './pages/ItineraryPage';
import { PassengersPage } from './pages/PassengersPage';
import { SettlementPage } from './pages/SettlementPage';
import { PassengerCatalogPage } from './pages/PassengerCatalogPage';
import { ShipsPage } from './pages/ShipsPage';
import { ShipDetailPage } from './pages/ShipDetailPage';
import { UsersPage } from './pages/UsersPage';
import { UserDetailPage } from './pages/UserDetailPage';
import { PassengerHomePage } from './pages/PassengerHomePage';
import { ExcursionAttendanceEntry, ExcursionHandheldPage } from './pages/ExcursionHandheldPage';
import { ExcursionAnalyticsDashboard } from './pages/ExcursionAnalyticsDashboard';
import { PassengerExcursionPassPage } from './pages/PassengerExcursionPassPage';
import { ExcursionDispatcherDashboard } from './pages/ExcursionDispatcherDashboard';
import { ExcursionRosterPage } from './pages/ExcursionRosterPage';
import { ActivityAttendancePage } from './pages/ActivityAttendancePage';
import { ActivityRosterPage } from './pages/ActivityRosterPage';
import { MySchedulePage } from './pages/MySchedulePage';
import { PassengerFolioPage } from './pages/passenger/PassengerFolioPage';
import { BoardingPassPage } from './pages/passenger/BoardingPassPage';
import { TerminalEmbarkationPage } from './pages/TerminalEmbarkationPage';
import { ProviderSettlementDashboard } from './pages/ProviderSettlementDashboard';
import { OperationalReportsPage } from './pages/OperationalReportsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { CruiseAreaPolicyManager } from './components/admin/CruiseAreaPolicyManager';

function CruiseAreaPolicyRoute() {
  const [searchParams] = useSearchParams();
  const shipIdParam = searchParams.get('shipId');
  const shipId = shipIdParam ? Number(shipIdParam) : 1;
  return <CruiseAreaPolicyManager shipId={shipId} />;
}
import { VoyagePhaseControlCenter } from './components/voyage/VoyagePhaseControlCenter';

function PassengerRedirect() {
  const location = useLocation();
  return <Navigate to={{ pathname: '/passenger-home', search: location.search }} replace />;
}

export function App() {
  return (
    <Routes>
      {/* Dedicated Luxury Guest Portal Routes (Protected for Authenticated Guests) */}
      <Route element={<PassengerLayout />}>
        <Route element={<PassengerAuthGuard />}>
          <Route path="passenger-home" element={<PassengerHomePage />} />
          <Route path="catalog" element={<PassengerCatalogPage />} />
          <Route path="passenger" element={<PassengerRedirect />} />
          <Route path="boarding-pass" element={<BoardingPassPage />} />
          <Route path="my-schedule" element={<MySchedulePage />} />
          <Route path="passenger/folio" element={<PassengerFolioPage />} />
          <Route path="excursions/my-passes" element={<PassengerExcursionPassPage />} />
        </Route>
      </Route>

      {/* Crew & Admin Authentication */}
      <Route path="login" element={<LoginPage />} />

      {/* Protected Maritime Operations & Administrative Fleet Console */}
      <Route element={<AdminAuthGuard />}>
        <Route element={<RouteAccessGuard />}>
        <Route path="excursion-attendance/mobile" element={<ExcursionHandheldPage />} />
        <Route path="/" element={<MainLayout />}>
          <Route path="forbidden" element={<ForbiddenPage />} />
          <Route index element={<DashboardPage />} />
          <Route path="ships" element={<ShipsPage />} />
          <Route path="ships/:id" element={<ShipDetailPage />} />
          <Route element={<RoleGuard allowedRoles={['SYSTEM_ADMIN']} />}>
            <Route path="users" element={<UsersPage />} />
            <Route path="users/:id" element={<UserDetailPage />} />
          </Route>
          <Route path="admin/cruise-area-policies" element={<CruiseAreaPolicyRoute />} />
          <Route path="itinerary" element={<ItineraryPage />} />
          <Route path="voyage" element={<VoyagePhaseControlCenter />} />
          <Route path="excursions" element={<ExcursionsPage />} />
          <Route path="excursions/providers" element={<ProviderDirectoryPage />} />
          <Route path="excursions/:id" element={<ExcursionDetailPage />} />
          <Route path="excursion-dispatcher" element={<ExcursionDispatcherDashboard />} />
          <Route path="excursions/:id/roster" element={<ExcursionRosterPage />} />
          <Route path="excursions/roster" element={<ExcursionRosterPage />} />
          <Route path="excursion-attendance" element={<ExcursionAttendanceEntry />} />
          <Route path="excursion-analytics" element={<ExcursionAnalyticsDashboard />} />
          <Route path="activities" element={<ActivitiesPage />} />
          <Route path="activities/:id" element={<ActivityDetailPage />} />
          <Route path="activities/:id/attendance" element={<ActivityAttendancePage />} />
          <Route path="activity-attendance" element={<ActivityAttendancePage />} />
          <Route path="activities/:id/roster" element={<ActivityRosterPage />} />
          <Route path="activity-roster" element={<ActivityRosterPage />} />
          <Route path="pos" element={<PosPage />} />
          <Route path="passengers" element={<PassengersPage />} />
          <Route path="embarkation" element={<TerminalEmbarkationPage />} />
          <Route path="billing/settlement" element={<SettlementPage />} />
          <Route path="reports/operational" element={<OperationalReportsPage />} />
          <Route path="provider-settlement" element={<ProviderSettlementDashboard />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
