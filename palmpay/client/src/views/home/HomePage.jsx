import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  MobileOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  RightOutlined,
} from '@ant-design/icons';

gsap.registerPlugin(ScrollTrigger);

const features = [
  {
    icon: <SafetyCertificateOutlined className="text-4xl" />,
    title: 'Bank-Grade Security',
    description: 'Your palm vein pattern is encrypted and stored securely. No one can replicate your unique biometric signature.',
    color: 'emerald',
  },
  {
    icon: <ThunderboltOutlined className="text-4xl" />,
    title: 'Lightning Fast',
    description: 'Complete transactions in under 3 seconds. No more fumbling for cards or counting change.',
    color: 'amber',
  },
  {
    icon: <MobileOutlined className="text-4xl" />,
    title: 'Mobile First',
    description: 'Manage your wallet, view transactions, and browse menus from any device, anywhere.',
    color: 'sky',
  },
  {
    icon: <TeamOutlined className="text-4xl" />,
    title: 'Campus Ready',
    description: 'Built to handle thousands of daily transactions across multiple cafeteria locations.',
    color: 'purple',
  },
];

const stats = [
  { value: '3s', label: 'Average checkout time' },
  { value: '99.9%', label: 'Recognition accuracy' },
  { value: '50K+', label: 'Daily transactions' },
  { value: '24/7', label: 'System availability' },
];

const steps = [
  {
    number: '01',
    title: 'Register Your Palm',
    description: 'Sign up and upload a clear image of your palm to create your unique biometric profile.',
  },
  {
    number: '02',
    title: 'Top Up Your Wallet',
    description: 'Add funds to your digital wallet through the app. It\'s quick, easy, and secure.',
  },
  {
    number: '03',
    title: 'Scan & Pay',
    description: 'At the cafeteria, simply scan your palm at checkout. Your meal is paid instantly.',
  },
];

const testimonials = [
  {
    quote: "PalmPay has completely transformed how I pay for lunch. No more forgetting my wallet!",
    author: "Sarah K.",
    role: "Computer Science Student",
  },
  {
    quote: "Queue times have dropped significantly since we implemented PalmPay. Students love it.",
    author: "Michael R.",
    role: "Cafeteria Manager",
  },
  {
    quote: "The admin dashboard gives us complete visibility into our cafeteria operations.",
    author: "Dr. Ahmed S.",
    role: "University Administrator",
  },
];

const HomePage = () => {
  const heroRef = useRef(null);
  const featuresRef = useRef(null);
  const statsRef = useRef(null);
  const howItWorksRef = useRef(null);
  const testimonialsRef = useRef(null);
  const ctaRef = useRef(null);

  useEffect(() => {
    // Hero animation on load
    const heroCtx = gsap.context(() => {
      gsap.fromTo(
        '.hero-animate',
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.8, stagger: 0.15, ease: 'power3.out' }
      );
    }, heroRef);

    // Features scroll animation
    const featuresCtx = gsap.context(() => {
      gsap.fromTo(
        '.feature-card',
        { opacity: 0, y: 60, scale: 0.95 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.6,
          stagger: 0.15,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: featuresRef.current,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, featuresRef);

    // Stats scroll animation
    const statsCtx = gsap.context(() => {
      gsap.fromTo(
        '.stat-item',
        { opacity: 0, scale: 0.8 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.5,
          stagger: 0.1,
          ease: 'back.out(1.7)',
          scrollTrigger: {
            trigger: statsRef.current,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, statsRef);

    // How it works animation
    const howCtx = gsap.context(() => {
      gsap.fromTo(
        '.step-item',
        { opacity: 0, x: -50 },
        {
          opacity: 1,
          x: 0,
          duration: 0.6,
          stagger: 0.2,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: howItWorksRef.current,
            start: 'top 75%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, howItWorksRef);

    // Testimonials animation
    const testCtx = gsap.context(() => {
      gsap.fromTo(
        '.testimonial-card',
        { opacity: 0, y: 40, rotateX: 10 },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          duration: 0.7,
          stagger: 0.15,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: testimonialsRef.current,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, testimonialsRef);

    // CTA animation
    const ctaCtx = gsap.context(() => {
      gsap.fromTo(
        '.cta-animate',
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.1,
          scrollTrigger: {
            trigger: ctaRef.current,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, ctaRef);

    return () => {
      heroCtx.revert();
      featuresCtx.revert();
      statsCtx.revert();
      howCtx.revert();
      testCtx.revert();
      ctaCtx.revert();
    };
  }, []);

  return (
    <div className="text-white overflow-hidden">
      {/* Hero Section */}
      <section ref={heroRef} className="relative pt-12 pb-20 md:pt-20 md:pb-32">
        {/* Background effects */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-[120px]" />
        </div>

        <div className="relative max-w-6xl mx-auto grid gap-12 lg:grid-cols-2 items-center">
          <div className="space-y-6">
            <p className="hero-animate inline-flex items-center rounded-full bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
              🚀 The Future of Campus Payments
            </p>
            <h1 className="hero-animate text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
              Pay with your{' '}
              <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 to-teal-300">
                palm
              </span>
              , not your wallet.
            </h1>
            <p className="hero-animate text-lg text-slate-300/90 max-w-lg">
              PalmPay revolutionizes campus dining with secure biometric payments. 
              No cards, no cash, no hassle – just a simple palm scan.
            </p>
            <div className="hero-animate flex flex-wrap gap-4 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 hover:shadow-emerald-500/40 transition-all duration-300"
              >
                Get Started Free
                <RightOutlined className="text-xs" />
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center gap-2 rounded-full border border-slate-600 px-6 py-3 text-sm font-medium text-slate-100 hover:bg-slate-800/80 hover:border-slate-500 transition-all duration-300"
              >
                Learn More
              </Link>
            </div>
            <div className="hero-animate flex items-center gap-6 pt-4 text-sm text-slate-400">
              <span className="flex items-center gap-2">
                <CheckCircleOutlined className="text-emerald-400" />
                Free to start
              </span>
              <span className="flex items-center gap-2">
                <CheckCircleOutlined className="text-emerald-400" />
                No hidden fees
              </span>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="hero-animate relative">
            <div className="absolute inset-0 bg-linear-to-br from-emerald-500/20 to-transparent rounded-3xl blur-2xl" />
            <div className="relative mx-auto max-w-md">
              {/* Phone mockup */}
              <div className="relative bg-slate-900/90 border border-slate-700 rounded-[2.5rem] p-3 shadow-2xl shadow-emerald-500/10">
                <div className="bg-slate-950 rounded-4xl p-6 min-h-[400px]">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-xs text-slate-500">Welcome back</p>
                      <p className="font-semibold">Ahmed</p>
                    </div>
                    <div className="h-10 w-10 rounded-full bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-sm font-bold text-white">
                      A
                    </div>
                  </div>
                  
                  <div className="bg-linear-to-br from-emerald-500 to-teal-600 rounded-2xl p-5 mb-6">
                    <p className="text-xs text-emerald-100/80 mb-1">Wallet Balance</p>
                    <p className="text-3xl font-bold text-white">Rs 12,350</p>
                    <div className="mt-4 flex justify-between text-xs text-emerald-100/70">
                      <span>**** 4829</span>
                      <span>PalmPay</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs text-slate-500 uppercase tracking-wider">Recent</p>
                    {[
                      { name: 'Chicken Biryani', price: '-Rs 350', time: '2m ago' },
                      { name: 'Fresh Lime', price: '-Rs 80', time: '1h ago' },
                    ].map((tx, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-slate-800/50">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-lg">
                            🍽️
                          </div>
                          <div>
                            <p className="text-sm font-medium">{tx.name}</p>
                            <p className="text-xs text-slate-500">{tx.time}</p>
                          </div>
                        </div>
                        <p className="text-sm font-medium text-red-400">{tx.price}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Floating elements */}
              <div className="absolute -top-4 -right-4 bg-slate-900 border border-slate-700 rounded-2xl p-3 shadow-xl animate-bounce-slow">
                <p className="text-xs text-slate-400">Payment verified</p>
                <p className="text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircleOutlined /> Success!
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section ref={statsRef} className="py-16 border-y border-slate-800/50 bg-slate-950/50">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="stat-item text-center">
                <p className="text-3xl md:text-4xl font-bold text-emerald-400 mb-1">
                  {stat.value}
                </p>
                <p className="text-sm text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section ref={featuresRef} className="py-20 md:py-28">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-emerald-400 text-sm uppercase tracking-widest mb-3">Features</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Everything you need for{' '}
              <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 to-teal-300">
                cashless dining
              </span>
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              PalmPay combines cutting-edge biometric technology with a seamless user experience 
              to make campus payments effortless.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className={`feature-card group p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-${feature.color}-500/50 transition-all duration-300 hover:-translate-y-1`}
              >
                <div className={`inline-flex p-3 rounded-xl bg-${feature.color}-500/10 text-${feature.color}-400 mb-4 group-hover:scale-110 transition-transform`}>
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section ref={howItWorksRef} className="py-20 md:py-28 bg-slate-950/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-emerald-400 text-sm uppercase tracking-widest mb-3">How It Works</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Start paying in{' '}
              <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 to-teal-300">
                3 easy steps
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8 md:gap-12">
            {steps.map((step, index) => (
              <div key={index} className="step-item relative">
                <div className="text-6xl font-bold text-slate-800/50 mb-4">{step.number}</div>
                <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                <p className="text-slate-400 leading-relaxed">{step.description}</p>
                {index < steps.length - 1 && (
                  <div className="hidden md:block absolute top-8 right-0 w-1/2 h-px bg-linear-to-r from-emerald-500/50 to-transparent" />
                )}
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              to="/how-it-works"
              className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
            >
              Learn more about the process
              <RightOutlined className="text-xs" />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section ref={testimonialsRef} className="py-20 md:py-28">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-emerald-400 text-sm uppercase tracking-widest mb-3">Testimonials</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Loved by students &{' '}
              <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 to-teal-300">
                administrators
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="testimonial-card p-6 rounded-2xl bg-slate-900/60 border border-slate-800"
              >
                <div className="text-4xl text-emerald-500/30 mb-4">"</div>
                <p className="text-slate-300 mb-6 leading-relaxed">{testimonial.quote}</p>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center font-bold text-sm">
                    {testimonial.author[0]}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{testimonial.author}</p>
                    <p className="text-slate-500 text-xs">{testimonial.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section ref={ctaRef} className="py-20 md:py-28">
        <div className="max-w-4xl mx-auto text-center">
          <div className="cta-animate relative p-12 md:p-16 rounded-3xl bg-linear-to-br from-emerald-500/10 via-slate-900 to-teal-500/10 border border-slate-800">
            <div className="absolute inset-0 bg-linear-to-br from-emerald-500/5 to-transparent rounded-3xl" />
            <div className="relative">
              <h2 className="cta-animate text-3xl md:text-4xl font-bold mb-4">
                Ready to go cashless?
              </h2>
              <p className="cta-animate text-slate-400 mb-8 max-w-lg mx-auto">
                Join thousands of students who have already made the switch to 
                contactless palm payments.
              </p>
              <div className="cta-animate flex flex-wrap justify-center gap-4">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-8 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 transition-all"
                >
                  Create Free Account
                  <RightOutlined className="text-xs" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-600 px-8 py-3 text-sm font-medium hover:bg-slate-800/80 transition-all"
                >
                  Contact Sales
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
