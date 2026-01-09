import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Row, Col } from 'antd';
import {
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  MobileOutlined,
  TeamOutlined,
  DashboardOutlined,
  WalletOutlined,
  HistoryOutlined,
  SettingOutlined,
  CloudOutlined,
  LockOutlined,
  ApiOutlined,
  PieChartOutlined,
  RightOutlined,
} from '@ant-design/icons';

gsap.registerPlugin(ScrollTrigger);

const mainFeatures = [
  {
    icon: <SafetyCertificateOutlined />,
    title: 'Palm Biometric Authentication',
    description: 'Secure login and payment verification using your unique palm vein pattern. More accurate than fingerprints and impossible to forge.',
    color: 'emerald',
  },
  {
    icon: <WalletOutlined />,
    title: 'Digital Wallet System',
    description: 'Pre-load funds into your wallet and pay instantly. Track your balance in real-time and get low balance alerts.',
    color: 'sky',
  },
  {
    icon: <DashboardOutlined />,
    title: 'Intuitive Dashboard',
    description: 'Beautiful, easy-to-use interface for both students and administrators. View transactions, manage menu, and more.',
    color: 'purple',
  },
  {
    icon: <ThunderboltOutlined />,
    title: 'Lightning Fast Checkout',
    description: 'Complete payments in under 3 seconds. No more waiting in long queues during peak lunch hours.',
    color: 'amber',
  },
];

const additionalFeatures = [
  { icon: <HistoryOutlined />, title: 'Transaction History', description: 'Complete record of all purchases with timestamps and details' },
  { icon: <MobileOutlined />, title: 'Mobile Responsive', description: 'Access from any device - phone, tablet, or desktop' },
  { icon: <TeamOutlined />, title: 'Multi-User Support', description: 'Handle thousands of users across multiple cafeterias' },
  { icon: <SettingOutlined />, title: 'Admin Controls', description: 'Full CRUD operations for users, menu items, and transactions' },
  { icon: <CloudOutlined />, title: 'Cloud-Based', description: 'Reliable cloud infrastructure with 99.9% uptime guarantee' },
  { icon: <LockOutlined />, title: 'Data Encryption', description: 'End-to-end encryption for all sensitive data' },
  { icon: <ApiOutlined />, title: 'API Integration', description: 'Easy integration with existing campus systems' },
  { icon: <PieChartOutlined />, title: 'Analytics & Reports', description: 'Detailed sales reports and insights for administrators' },
];

const FeaturesPage = () => {
  const heroRef = useRef(null);
  const mainRef = useRef(null);
  const gridRef = useRef(null);
  const ctaRef = useRef(null);

  useEffect(() => {
    const heroCtx = gsap.context(() => {
      gsap.fromTo('.hero-item', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 });
    }, heroRef);

    const mainCtx = gsap.context(() => {
      gsap.fromTo('.main-feature', { opacity: 0, x: -40 }, {
        opacity: 1, x: 0, duration: 0.6, stagger: 0.2,
        scrollTrigger: { trigger: mainRef.current, start: 'top 75%' }
      });
    }, mainRef);

    const gridCtx = gsap.context(() => {
      gsap.fromTo('.grid-feature', { opacity: 0, scale: 0.9 }, {
        opacity: 1, scale: 1, duration: 0.4, stagger: 0.08,
        scrollTrigger: { trigger: gridRef.current, start: 'top 80%' }
      });
    }, gridRef);

    const ctaCtx = gsap.context(() => {
      gsap.fromTo('.cta-item', { opacity: 0, y: 20 }, {
        opacity: 1, y: 0, duration: 0.5, stagger: 0.1,
        scrollTrigger: { trigger: ctaRef.current, start: 'top 85%' }
      });
    }, ctaRef);

    return () => {
      heroCtx.revert();
      mainCtx.revert();
      gridCtx.revert();
      ctaCtx.revert();
    };
  }, []);

  return (
    <div className="py-12 md:py-16">
      {/* Hero */}
      <section ref={heroRef} className="text-center mb-20">
        <p className="hero-item text-emerald-400 text-sm uppercase tracking-widest mb-3">Features</p>
        <h1 className="hero-item text-4xl md:text-5xl font-bold text-white mb-4">
          Powerful features for{' '}
          <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 to-teal-300">
            modern campuses
          </span>
        </h1>
        <p className="hero-item text-slate-400 text-lg max-w-2xl mx-auto">
          Everything you need to run a cashless cafeteria, from biometric authentication 
          to comprehensive admin tools.
        </p>
      </section>

      {/* Main Features */}
      <section ref={mainRef} className="mb-24">
        <div className="space-y-8">
          {mainFeatures.map((feature, index) => (
            <div
              key={index}
              className={`main-feature flex flex-col md:flex-row gap-8 items-center p-8 rounded-3xl bg-slate-900/60 border border-slate-800 ${
                index % 2 === 1 ? 'md:flex-row-reverse' : ''
              }`}
            >
              <div className="flex-1">
                <div className={`inline-flex p-4 rounded-2xl bg-${feature.color}-500/10 text-${feature.color}-400 text-4xl mb-4`}>
                  {feature.icon}
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-slate-400 text-lg leading-relaxed">{feature.description}</p>
              </div>
              <div className="flex-1 flex justify-center">
                <div className={`w-64 h-48 rounded-2xl bg-linear-to-br from-${feature.color}-500/20 to-slate-900 border border-slate-800 flex items-center justify-center`}>
                  <div className={`text-8xl text-${feature.color}-500/30`}>{feature.icon}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Additional Features Grid */}
      <section ref={gridRef} className="mb-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">And so much more...</h2>
          <p className="text-slate-400">Every feature you need for a complete cafeteria management system</p>
        </div>
        <Row gutter={[16, 16]}>
          {additionalFeatures.map((feature, index) => (
            <Col xs={24} sm={12} lg={6} key={index}>
              <div className="grid-feature h-full p-6 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-emerald-500/30 transition-all duration-300">
                <div className="text-emerald-400 text-2xl mb-3">{feature.icon}</div>
                <h4 className="text-white font-semibold mb-2">{feature.title}</h4>
                <p className="text-slate-500 text-sm">{feature.description}</p>
              </div>
            </Col>
          ))}
        </Row>
      </section>

      {/* CTA */}
      <section ref={ctaRef} className="text-center">
        <div className="cta-item p-12 rounded-3xl bg-linear-to-br from-emerald-500/10 to-slate-900 border border-slate-800">
          <h2 className="cta-item text-3xl font-bold text-white mb-4">Experience these features yourself</h2>
          <p className="cta-item text-slate-400 mb-8">Create a free account and explore PalmPay today</p>
          <Link
            to="/register"
            className="cta-item inline-flex items-center gap-2 rounded-full bg-emerald-500 px-8 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-all"
          >
            Get Started <RightOutlined className="text-xs" />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default FeaturesPage;

