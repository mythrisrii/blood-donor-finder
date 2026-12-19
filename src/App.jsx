import { Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import SearchPage from './pages/SearchPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import RequestsPage from './pages/RequestsPage.jsx';

function NotFound() {
  return (
    <section className="container page">
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go back to the donor search</Link>
      </p>
    </section>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<SearchPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container">Blood Donor Finder · Built with MongoDB, Express, React and Node</div>
      </footer>
    </>
  );
}
