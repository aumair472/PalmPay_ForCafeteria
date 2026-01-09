import { Outlet } from 'react-router-dom';

const AuthLayout = () => (
  <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-transparent text-white">
    <div className="w-full max-w-5xl grid md:grid-cols-2 bg-slate-900/80 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden backdrop-blur">
      {/* Brand / intro panel */}
      <div className="relative hidden md:flex flex-col gap-6 px-10 py-10 bg-linear-to-br from-emerald-500/20 via-slate-900 to-slate-950">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -right-10 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
        </div>
        <div className="relative z-10">
          <p className="text-sm uppercase tracking-[0.2em] text-emerald-300/80">
            Campus Cafeteria • Cashless
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight">
            PalmPay
          </h1>
          <p className="mt-4 text-sm text-slate-200/80 max-w-sm">
            Pay for meals in seconds with secure palm recognition. No wallets,
            no cards – just tap, scan, and dine.
          </p>
        </div>
        <div className="relative z-10 mt-auto space-y-2 text-xs text-slate-300/80">
          <p>• Biometric login & checkout</p>
          <p>• Real-time wallet balance</p>
          <p>• Seamless admin controls for your cafeteria</p>
        </div>
      </div>

      {/* Auth form panel */}
      <div className="px-8 py-10 bg-slate-950/80">
        <div className="mb-6 text-center md:text-left">
          <p className="text-xs uppercase tracking-[0.2em] text-emerald-400/80">
            Welcome to
          </p>
          <h2 className="mt-1 text-2xl font-semibold">PalmPay</h2>
        </div>
        <Outlet />
      </div>
    </div>
  </div>
);

export default AuthLayout;

