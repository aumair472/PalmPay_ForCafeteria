import { useRef, useEffect } from 'react';
import { Row, Col } from 'antd';
import { gsap } from 'gsap';
import {
  SafetyCertificateOutlined,
  RocketOutlined,
  TeamOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';

const features = [
  {
    icon: <SafetyCertificateOutlined className="text-3xl text-emerald-400" />,
    title: 'Secure Biometrics',
    description:
      'Your palm is as unique as your fingerprint. PalmPay uses advanced recognition to ensure only you can access your wallet.',
  },
  {
    icon: <ThunderboltOutlined className="text-3xl text-amber-400" />,
    title: 'Lightning Fast',
    description:
      'No more fumbling for cash or cards. Scan your palm in under 3 seconds and get back to what matters.',
  },
  {
    icon: <TeamOutlined className="text-3xl text-sky-400" />,
    title: 'Built for Campuses',
    description:
      'Designed with university cafeterias in mind. Handle thousands of students with ease during peak hours.',
  },
  {
    icon: <RocketOutlined className="text-3xl text-purple-400" />,
    title: 'Modern Stack',
    description:
      'Built on MERN (MongoDB, Express, React, Node.js) for reliability, scalability, and a great developer experience.',
  },
];

const AboutPage = () => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.animate-item'),
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }
      );
    }
  }, []);

  return (
    <div ref={containerRef} className="py-12 md:py-16">
      <div className="animate-item text-center mb-12">
        <p className="text-emerald-400 text-sm uppercase tracking-widest mb-2">About Us</p>
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
          The Future of Campus Payments
        </h2>
        <p className="text-slate-300 max-w-2xl mx-auto text-base">
          PalmPay is a biometric-first payment experience designed for university cafeterias. 
          Our mission is to make campus dining as seamless as a wave of your hand, while giving 
          administrators complete visibility into spending and operations.
        </p>
      </div>

      <Row gutter={[24, 24]} className="mt-12">
        {features.map((feature, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <div className="animate-item h-full p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/30 transition-colors">
              <div className="mb-4">{feature.icon}</div>
              <h5 className="text-lg font-semibold text-white mb-2">
                {feature.title}
              </h5>
              <p className="text-slate-400">{feature.description}</p>
            </div>
          </Col>
        ))}
      </Row>

      <div className="animate-item mt-16 p-8 rounded-2xl bg-linear-to-br from-emerald-500/10 to-sky-500/10 border border-slate-800">
        <Row gutter={[48, 24]} align="middle">
          <Col xs={24} md={12}>
            <h3 className="text-2xl font-bold text-white mb-4">
              Why Palm Recognition?
            </h3>
            <p className="text-slate-300 mb-4">
              Palm vein recognition is one of the most secure biometric methods available. 
              Unlike fingerprints that can be lifted from surfaces, your palm vein pattern 
              exists beneath the skin and requires a living hand to scan.
            </p>
            <ul className="space-y-2 text-slate-300">
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">✓</span> Contactless and hygienic
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">✓</span> Works in any lighting condition
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">✓</span> Cannot be easily replicated
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400">✓</span> Fast recognition under 1 second
              </li>
            </ul>
          </Col>
          <Col xs={24} md={12}>
            <div className="relative">
              <div className="absolute inset-0 bg-linear-to-br from-emerald-500/20 to-transparent rounded-2xl blur-2xl" />
              <div className="relative p-8 rounded-2xl bg-slate-900/80 border border-slate-700 text-center">
                <div className="text-6xl mb-4">🖐️</div>
                <h4 className="text-xl font-semibold text-white mb-2">
                  Your Palm, Your Key
                </h4>
                <p className="text-slate-400">
                  No passwords to remember, no cards to carry. 
                  Just you.
                </p>
              </div>
            </div>
          </Col>
        </Row>
      </div>

      <div className="animate-item mt-16 text-center">
        <p className="text-slate-500 text-sm">
          PalmPay is a demonstration project showcasing modern full-stack development 
          with biometric integration capabilities.
        </p>
      </div>
    </div>
  );
};

export default AboutPage;
