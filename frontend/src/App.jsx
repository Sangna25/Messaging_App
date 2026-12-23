import { Outlet } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Footer from "./components/Footer";

function App() {
  return (
    <div className="app-container">
      <Sidebar />

      <main>
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default App;
