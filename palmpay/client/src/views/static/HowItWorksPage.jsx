import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Collapse } from 'antd';
import {
  UserAddOutlined,
  CameraOutlined,
  WalletOutlined,
  ShoppingCartOutlined,
  ScanOutlined,
  CheckCircleOutlined,
  RightOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';

gsap.registerPlugin(ScrollTrigger);

const steps = [
  {
    icon: <UserAddOutlined />,
    title: 'Create Your Account',
    description: 'Sign up with your email and basic information. It takes less than a minute to get started.',
    details: [
      'Enter your name and email address',
      'Create a secure password',
      'Verify your email (optional)',
    ],
  },
  {
    icon: <CameraOutlined />,
    title: 'Register Your Palm',
    description: 'Upload a clear image of your palm to create your unique biometric profile.',
    details: [
      'Use good lighting for best results',
      'Keep your palm flat and fingers spread',
      'Our AI extracts your unique palm pattern',
    ],
  },
  {
    icon: <WalletOutlined />,
    title: 'Top Up Your Wallet',
    description: 'Add funds to your digital wallet through the app. Multiple payment options available.',
    details: [
      'Add any amount between Rs 100 - Rs 50,000',
      'Funds are instantly available',
      'Admin can also add funds to your account',
    ],
  },
  {
    icon: <ShoppingCartOutlined />,
    title: 'Browse the Menu',
    description: 'Check out available items, prices, and categories before heading to the cafeteria.',
    details: [
      'Browse by category (Breakfast, Lunch, Snacks, etc.)',
      'See prices and descriptions',
      'Add items to your cart',
    ],
  },
  {
    icon: <ScanOutlined />,
    title: 'Scan & Pay',
    description: 'At checkout, scan your palm to verify your identity and complete the payment.',
    details: [
      'Upload your palm image at checkout',
      'System verifies your identity',
      'Payment is deducted automatically',
    ],
  },
  {
    icon: <CheckCircleOutlined />,
    title: 'Done!',
    description: 'Receive instant confirmation and enjoy your meal. Transaction is recorded in your history.',
    details: [
      'Get instant payment confirmation',
      'View receipt and transaction details',
      'Check updated wallet balance',
    ],
  },
];

const faqs = [
  {
    key: '1',
    label: 'Is palm recognition secure?',
    children: 'Absolutely! Palm vein patterns are unique to each individual and exist beneath the skin, making them nearly impossible to replicate. Our system uses advanced encryption to protect your biometric data.',
  },
  {
    key: '2',
    label: 'What if the palm scan fails?',
    children: 'In rare cases where the scan doesn\'t work, you can retry with a clearer image. Make sure your palm is well-lit and your fingers are spread. If issues persist, contact support.',
  },
  {
    key: '3',
    label: 'Can I get a refund?',
    children: 'For transaction disputes, please contact the cafeteria administrator or support team. They can review the transaction and process refunds if applicable.',
  },
  {
    key: '4',
    label: 'How do I add funds to my wallet?',
    children: 'You can add funds through the app using the "Top Up" feature. Administrators can also add funds to your account directly from the admin panel.',
  },
  {
    key: '5',
    label: 'Is my data private?',
    children: 'Yes! We take privacy seriously. Your palm image is converted to a mathematical template and the original image is not stored. All data is encrypted and never shared with third parties.',
  },
];

const HowItWorksPage = () => {
  const heroRef = useRef(null);
  const stepsRef = useRef(null);
  const faqRef = useRef(null);

  useEffect(() => {
    const heroCtx = gsap.context(() => {
      gsap.fromTo('.hero-item', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 });
    }, heroRef);

    const stepsCtx = gsap.context(() => {
      gsap.fromTo('.step-card', { opacity: 0, x: -50 }, {
        opacity: 1, x: 0, duration: 0.5, stagger: 0.15,
        scrollTrigger: { trigger: stepsRef.current, start: 'top 75%' }
      });
    }, stepsRef);

    const faqCtx = gsap.context(() => {
      gsap.fromTo('.faq-section', { opacity: 0, y: 40 }, {
        opacity: 1, y: 0, duration: 0.6,
        scrollTrigger: { trigger: faqRef.current, start: 'top 80%' }
      });
    }, faqRef);

    return () => {
      heroCtx.revert();
      stepsCtx.revert();
      faqCtx.revert();
    };
  }, []);

  return (
    <div className="py-12 md:py-16">
      {/* Hero */}
      <section ref={heroRef} className="text-center mb-20">
        <p className="hero-item text-emerald-400 text-sm uppercase tracking-widest mb-3">How It Works</p>
        <h1 className="hero-item text-4xl md:text-5xl font-bold text-white mb-4">
          Simple as{' '}
          <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 to-teal-300">
            1, 2, 3
          </span>
        </h1>
        <p className="hero-item text-slate-400 text-lg max-w-2xl mx-auto">
          Getting started with PalmPay is quick and easy. Follow these simple steps 
          to start making contactless payments.
        </p>
      </section>

      {/* Steps */}
      <section ref={stepsRef} className="mb-24">
        <div className="relative">
          {/* Connecting line */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-linear-to-b from-emerald-500 via-teal-500 to-emerald-500/20 hidden md:block" />
          
          <div className="space-y-8">
            {steps.map((step, index) => (
              <div key={index} className="step-card relative flex gap-6 md:gap-12">
                {/* Number indicator */}
                <div className="relative z-10 flex-shrink-0">
                  <div className="h-16 w-16 rounded-2xl bg-emerald-500 flex items-center justify-center text-2xl text-white shadow-lg shadow-emerald-500/30">
                    {step.icon}
                  </div>
                </div>
                
                {/* Content */}
                <div className="flex-1 pb-8">
                  <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/30 transition-colors">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-emerald-400 text-sm font-mono">Step {index + 1}</span>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{step.title}</h3>
                    <p className="text-slate-400 mb-4">{step.description}</p>
                    <ul className="space-y-2">
                      {step.details.map((detail, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-slate-500">
                          <CheckCircleOutlined className="text-emerald-500" />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video/Demo Section Placeholder */}
      <section className="mb-24">
        <div className="p-12 rounded-3xl bg-linear-to-br from-slate-900 to-slate-950 border border-slate-800 text-center">
          <div className="max-w-2xl mx-auto">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
              <div className="w-0 h-0 border-t-8 border-t-transparent border-l-12 border-l-emerald-500 border-b-8 border-b-transparent ml-1" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-4">See PalmPay in Action</h3>
            <p className="text-slate-400 mb-6">
              Watch a quick demo of how the palm payment process works from start to finish.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-all"
            >
              Try It Yourself <RightOutlined className="text-xs" />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section ref={faqRef} className="mb-16">
        <div className="faq-section">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 text-emerald-400 mb-3">
              <QuestionCircleOutlined />
              <span className="text-sm uppercase tracking-widest">FAQ</span>
            </div>
            <h2 className="text-3xl font-bold text-white">Frequently Asked Questions</h2>
          </div>
          
          <div className="max-w-3xl mx-auto">
            <Collapse
              items={faqs}
              bordered={false}
              expandIconPlacement="end"
              style={{ background: 'transparent' }}
              className="faq-collapse"
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="text-center">
        <div className="p-12 rounded-3xl bg-linear-to-br from-emerald-500/10 to-slate-900 border border-slate-800">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to get started?</h2>
          <p className="text-slate-400 mb-8">Join the cashless revolution today</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-8 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-all"
            >
              Create Account <RightOutlined className="text-xs" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-slate-600 px-8 py-3 text-sm font-medium text-white hover:bg-slate-800 transition-all"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HowItWorksPage;

