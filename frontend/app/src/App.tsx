import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

// Load each page only when its route is opened
const CreateShipmentOrder = lazy(() => import("./pages/CreateShipmentOrder"));
const CustomerShipments = lazy(() => import("./pages/CustomerShipments"));
const DriverShipments = lazy(() => import("./pages/DriverShipments"));
const Home = lazy(() => import("./pages/Home"));
const Invoices = lazy(() => import("./pages/Invoices"));
const Login = lazy(() => import("./pages/Login"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const Register = lazy(() => import("./pages/Register"));
const ShipmentOfferings = lazy(() => import("./pages/ShipmentOfferings"));
const StaffAssignments = lazy(() => import("./pages/StaffAssignments"));
const StaffOrders = lazy(() => import("./pages/StaffOrders"));

// Render the router and lazy-loaded pages
function App() {
  // Define all public and role-based pages
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-bg font-semibold text-primary">
            SmartFM...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/offerings" element={<ShipmentOfferings />} />
          <Route path="/orders/new" element={<CreateShipmentOrder />} />
          <Route path="/orders" element={<MyOrders />} />
          <Route path="/shipments" element={<CustomerShipments />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/driver/shipments" element={<DriverShipments />} />
          <Route path="/staff/orders" element={<StaffOrders />} />
          <Route path="/staff/assignments" element={<StaffAssignments />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
