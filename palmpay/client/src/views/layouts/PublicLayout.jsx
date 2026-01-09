import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Drawer, Button } from 'antd';
import { MenuOutlined, CloseOutlined } from '@ant-design/icons';
import {
  FaTwitter,
  FaLinkedin,
  FaGithub,
  FaInstagram,
} from 'react-icons/fa';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

const footerLinks = {
  product: [
    { to: '/features', label: 'Features' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/register', label: 'Get Started' },
    { to: '/login', label: 'Login' },
  ],
  company: [
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact' },
    { to: '#', label: 'Careers' },
    { to: '#', label: 'Press Kit' },
  ],
  resources: [
    { to: '#', label: 'Documentation' },
    { to: '#', label: 'API Reference' },
    { to: '#', label: 'Support Center' },
    { to: '#', label: 'Status' },
  ],
  legal: [
    { to: '#', label: 'Privacy Policy' },
    { to: '#', label: 'Terms of Service' },
    { to: '#', label: 'Cookie Policy' },
    { to: '#', label: 'Security' },
  ],
};

const socialLinks = [
  { icon: <FaTwitter />, href: '#', label: 'Twitter' },
  { icon: <FaLinkedin />, href: '#', label: 'LinkedIn' },
  { icon: <FaGithub />, href: '#', label: 'GitHub' },
  { icon: <FaInstagram />, href: '#', label: 'Instagram' },
];

const PublicLayout = () => {
  const user = useSelector((state) => state.auth.user);
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <span className="h-8 w-8 rounded-xl bg-linear-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
              <span className="text-white text-sm font-bold">P</span>
            </span>
            <span className="text-lg font-semibold tracking-tight text-white">
              PalmPay
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  isActive(link.to)
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="rounded-full bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 transition-all"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 transition-all"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button - Only visible on mobile */}
          <div className="md:hidden">
            <Button
              type="text"
              icon={<MenuOutlined style={{ fontSize: 20, color: '#fff' }} />}
              onClick={() => setMobileMenuOpen(true)}
            />
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <Drawer
        placement="right"
        onClose={() => setMobileMenuOpen(false)}
        open={mobileMenuOpen}
        closeIcon={<CloseOutlined style={{ color: '#94a3b8', fontSize: 16 }} />}
        styles={{
          header: { background: '#0f172a', borderBottom: '1px solid #334155' },
          body: { background: '#0f172a', padding: 0 },
          wrapper: { width: 300 },
        }}
        title={
          <span style={{ color: '#fff', fontWeight: 600 }}>Menu</span>
        }
      >
        <nav style={{ display: 'flex', flexDirection: 'column', padding: 16 }}>
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 500,
                color: isActive(link.to) ? '#34d399' : '#cbd5e1',
                background: isActive(link.to) ? 'rgba(52, 211, 153, 0.1)' : 'transparent',
                textDecoration: 'none',
                marginBottom: 4,
              }}
            >
              {link.label}
            </Link>
          ))}
          <div style={{ borderTop: '1px solid #334155', margin: '16px 0' }} />
          {user ? (
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 600,
                color: '#0f172a',
                background: '#34d399',
                textAlign: 'center',
                textDecoration: 'none',
              }}
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 500,
                  color: '#cbd5e1',
                  textAlign: 'center',
                  textDecoration: 'none',
                  marginBottom: 8,
                }}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#0f172a',
                  background: '#34d399',
                  textAlign: 'center',
                  textDecoration: 'none',
                }}
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      </Drawer>

      {/* Main Content */}
      <main className="flex-1 mx-auto max-w-6xl px-4 w-full">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-slate-800/50 bg-slate-950">
        <div className="mx-auto max-w-6xl px-4">
          {/* Main Footer Content */}
          <div className="py-16 grid grid-cols-2 md:grid-cols-6 gap-8">
            {/* Brand Column */}
            <div className="col-span-2">
              <Link to="/" className="flex items-center gap-2.5 mb-4">
                <span className="h-8 w-8 rounded-xl bg-linear-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/30 flex items-center justify-center">
                  <span className="text-white text-sm font-bold">P</span>
                </span>
                <span className="text-lg font-semibold text-white">PalmPay</span>
              </Link>
              <p className="text-slate-400 text-sm leading-relaxed mb-6 max-w-xs">
                The future of campus payments. Pay for meals with your palm – 
                no cards, no cash, just you.
              </p>
              {/* Social Links */}
              <div className="flex gap-3">
                {socialLinks.map((social, index) => (
                  <a
                    key={index}
                    href={social.href}
                    aria-label={social.label}
                    className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-emerald-500 hover:text-white transition-all duration-300"
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            </div>

            {/* Product Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-3">
                {footerLinks.product.map((link, index) => (
                  <li key={index}>
                    <Link
                      to={link.to}
                      className="text-slate-400 text-sm hover:text-emerald-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-3">
                {footerLinks.company.map((link, index) => (
                  <li key={index}>
                    <Link
                      to={link.to}
                      className="text-slate-400 text-sm hover:text-emerald-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Resources Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Resources</h4>
              <ul className="space-y-3">
                {footerLinks.resources.map((link, index) => (
                  <li key={index}>
                    <Link
                      to={link.to}
                      className="text-slate-400 text-sm hover:text-emerald-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-3">
                {footerLinks.legal.map((link, index) => (
                  <li key={index}>
                    <Link
                      to={link.to}
                      className="text-slate-400 text-sm hover:text-emerald-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Newsletter Section */}
          <div className="py-8 border-t border-slate-800/50">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <h4 className="text-white font-semibold mb-1">Stay up to date</h4>
                <p className="text-slate-400 text-sm">
                  Get the latest news and updates from PalmPay.
                </p>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 md:w-64 px-4 py-2.5 rounded-full bg-slate-800 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
                <button className="px-6 py-2.5 rounded-full bg-emerald-500 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-all shrink-0">
                  Subscribe
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="py-6 border-t border-slate-800/50 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
            <p>© {new Date().getFullYear()} PalmPay. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                All systems operational
              </span>
              <span>Made with ❤️ for campuses</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
