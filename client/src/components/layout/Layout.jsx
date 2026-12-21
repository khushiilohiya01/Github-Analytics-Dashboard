import { Outlet, ScrollRestoration } from "react-router-dom";
import Header from "./Header.jsx";

// The parts that every page shares
export default function Layout() {
  return (
    <>
      <Header />
      <main className="wrap">
        <Outlet />
      </main>
      <footer className="footer wrap">DevScope uses public GitHub data. The score is a rough guide.</footer>
      <ScrollRestoration />
    </>
  );
}
