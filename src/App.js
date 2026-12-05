import "./App.css";
import Header from "./components/home_page/Header";
import Navs from "./components/nav";
import { Route, Routes, Navigate } from "react-router-dom";
import Cars from "./components/car_page/cars";
import CarDetails from "./components/car_details/carDetails";
import Footer from "./components/footer";
import Maintenance from "./components/maintain_page/maintain";
import School from "./components/schools_page/school";
import Notfound from "./components/notfound_page/notfound";
import Login from "./components/login_page/login";
import Carshop from "./components/carShop/carshop";
import Payment from "./components/payment_page/payment";
import Dashboard from "./components/dashboard_page/dashboard";
import Register from "./components/register_page/register";
import { Admin } from "./components/dashboard_page/admin";
import { Admin2 } from "./components/dashboard_page/admin2";
import { Admin3 } from "./components/dashboard_page/admin3";
import { Admin4 } from "./components/dashboard_page/admin4";
import { Admin5 } from "./components/dashboard_page/admin5";
import { Admin6 } from "./components/dashboard_page/admin6";
import { Admin7 } from "./components/dashboard_page/admin7";
import LoginCarsShop from "./components/login_page/login_cars_shop";
import Accessory from "./components/accessories_page/accessory";
import Accdetails from "./components/accessory_details/accdetails";
import { Cart } from "./components/cart/cart";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";

// import { useLocation } from "react-router-dom";


const stripePromise = process.env.REACT_APP_STRIPE_KEY
  ? loadStripe(process.env.REACT_APP_STRIPE_KEY)
  : null; // null is valid for <Elements> - payments stay disabled until a key is set

// Files and uploads are for logged-in users only: visiting a protected
// route without an authToken sends the visitor to /login. Login stores the
// token in localStorage ("authToken") and reloads, so the guard re-checks
// on every page load.
function RequireAuth({ children }) {
  const token = localStorage.getItem("authToken");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  return (
    <Elements stripe={stripePromise}>
    <>
      <Navs></Navs>
      <Routes>
        <Route path="/" element={<Header />} />
        {/* Clean law-firm URLs. The old /admin, /admin2... paths still
            work: they redirect here so bookmarks and old links keep working. */}
        <Route path="/cassation-memos" element={<RequireAuth><Admin /></RequireAuth>} />
        <Route path="/cassation-memos/:id" element={<RequireAuth><Admin /></RequireAuth>} />
        <Route path="/cassation-judgments" element={<RequireAuth><Admin2 /></RequireAuth>} />
        <Route path="/cassation-judgments/:id" element={<RequireAuth><Admin2 /></RequireAuth>} />
        <Route path="/archive" element={<RequireAuth><Admin3 /></RequireAuth>} />
        <Route path="/archive/:id" element={<RequireAuth><Admin3 /></RequireAuth>} />
        <Route path="/cases-register" element={<RequireAuth><Admin4 /></RequireAuth>} />
        <Route path="/cases-register/:id" element={<RequireAuth><Admin4 /></RequireAuth>} />
        <Route path="/hearings-schedule" element={<RequireAuth><Admin5 /></RequireAuth>} />
        <Route path="/hearings-schedule/:id" element={<RequireAuth><Admin5 /></RequireAuth>} />
        <Route path="/clients-register" element={<RequireAuth><Admin6 /></RequireAuth>} />
        <Route path="/clients-register/:id" element={<RequireAuth><Admin6 /></RequireAuth>} />
        <Route path="/powers-of-attorney" element={<RequireAuth><Admin7 /></RequireAuth>} />
        <Route path="/powers-of-attorney/:id" element={<RequireAuth><Admin7 /></RequireAuth>} />
        <Route path="/admin" element={<Navigate to="/cassation-memos" replace />} />
        <Route path="/admin/:id" element={<Navigate to="/cassation-memos" replace />} />
        <Route path="/admin2" element={<Navigate to="/cassation-judgments" replace />} />
        <Route path="/admin2/:id" element={<Navigate to="/cassation-judgments" replace />} />
        <Route path="/admin3" element={<Navigate to="/archive" replace />} />
        <Route path="/admin3/:id" element={<Navigate to="/archive" replace />} />
        <Route path="/admin4" element={<Navigate to="/cases-register" replace />} />
        <Route path="/admin4/:id" element={<Navigate to="/cases-register" replace />} />
        <Route path="/admin5" element={<Navigate to="/hearings-schedule" replace />} />
        <Route path="/admin5/:id" element={<Navigate to="/hearings-schedule" replace />} />
        <Route path="/admin6" element={<Navigate to="/clients-register" replace />} />
        <Route path="/admin6/:id" element={<Navigate to="/clients-register" replace />} />
        <Route path="/admin7" element={<Navigate to="/powers-of-attorney" replace />} />
        <Route path="/admin7/:id" element={<Navigate to="/powers-of-attorney" replace />} />
        <Route path="/legislations" element={<Cars />} />
        <Route path="/cars" element={<Navigate to="/legislations" replace />} />
        <Route path="/legislation" element={<CarDetails />} />
        <Route path="/legislation/:id" element={<CarDetails />} />
        <Route path="/cardetails" element={<Navigate to="/legislation" replace />} />
        <Route path="/cardetails/:id" element={<CarDetails />} />
        <Route path="/carshop" element={<Carshop />} />
        <Route path="/carshop/:id" element={<Carshop />} />
        <Route path="/maintenance" element={<Maintenance />} />
        <Route path="/schools" element={<School />} />
        <Route path="/principles-judgments" element={<Accessory />} />
        <Route path="/accessories" element={<Navigate to="/principles-judgments" replace />} />
        <Route path="/principle" element={<Accdetails />} />
        <Route path="/principle/:id" element={<Accdetails />} />
        <Route path="/accessorydetails" element={<Navigate to="/principle" replace />} />
        <Route path="/accessorydetails/:id" element={<Accdetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/shopLogin" element={<LoginCarsShop />} />
        <Route path="/register" element={<Register />} />
        <Route path="/payment" element={<Payment />} />
        <Route path="/add-file" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/add-file/:id" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/dashboard" element={<Navigate to="/add-file" replace />} />
        <Route path="/dashboard/:id" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/mycart" element={<Cart />} />
        <Route path="/*" element={<Notfound />} />
      </Routes>
      <Footer></Footer>
    </>
    </Elements>
  );
}

export default App;
