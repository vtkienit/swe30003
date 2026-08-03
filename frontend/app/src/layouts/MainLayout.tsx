import Footer from "../components/Footer";
import Header from "../components/Header";

// Wrap public pages with the shared header and footer
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}
