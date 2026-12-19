import { NavLink } from 'react-router-dom';

export default function Navbar() {
  const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand" aria-label="Blood Donor Finder home">
          <span className="brand-drop" aria-hidden="true">●</span> Blood Donor Finder
        </NavLink>
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end className={linkClass}>Find donors</NavLink>
          <NavLink to="/register" className={linkClass}>Become a donor</NavLink>
          <NavLink to="/requests" className={linkClass}>Urgent requests</NavLink>
        </nav>
      </div>
    </header>
  );
}
