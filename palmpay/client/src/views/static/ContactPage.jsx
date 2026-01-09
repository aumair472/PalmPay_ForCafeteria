import { useRef, useEffect, useState } from 'react';
import { Form, Input, Button, message, Row, Col } from 'antd';
import { gsap } from 'gsap';
import {
  MailOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
  SendOutlined,
} from '@ant-design/icons';

const { TextArea } = Input;

const contactInfo = [
  {
    icon: <MailOutlined className="text-2xl text-emerald-400" />,
    title: 'Email',
    value: 'hello@palmpay.demo',
    link: 'mailto:hello@palmpay.demo',
  },
  {
    icon: <PhoneOutlined className="text-2xl text-emerald-400" />,
    title: 'Phone',
    value: '+92 300 1234567',
    link: 'tel:+923001234567',
  },
  {
    icon: <EnvironmentOutlined className="text-2xl text-emerald-400" />,
    title: 'Location',
    value: 'Lahore, Pakistan',
    link: null,
  },
];

const ContactPage = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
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

  const handleFinish = async (values) => {
    setLoading(true);
    // Simulate form submission
    await new Promise((resolve) => setTimeout(resolve, 1000));
    message.success('Message sent! We\'ll get back to you soon.');
    form.resetFields();
    setLoading(false);
  };

  return (
    <div ref={containerRef} className="py-12 md:py-16">
      <div className="animate-item text-center mb-12">
        <p className="text-emerald-400 text-sm uppercase tracking-widest mb-2">Get in Touch</p>
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
          Contact Us
        </h2>
        <p className="text-slate-300 max-w-2xl mx-auto text-base">
          Have questions about deploying PalmPay at your campus cafeteria? 
          Want to request a demo or learn more about our technology? 
          We&apos;d love to hear from you.
        </p>
      </div>

      <Row gutter={[48, 48]}>
        {/* Contact Form */}
        <Col xs={24} lg={14}>
          <div className="animate-item p-8 rounded-2xl bg-slate-900/60 border border-slate-800">
            <h4 className="text-xl font-semibold text-white mb-6">
              Send us a message
            </h4>
            <Form
              form={form}
              layout="vertical"
              onFinish={handleFinish}
              requiredMark={false}
            >
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="name"
                    label={<span className="text-slate-300">Your Name</span>}
                    rules={[{ required: true, message: 'Please enter your name' }]}
                  >
                    <Input 
                      placeholder="John Doe" 
                      size="large"
                      className="bg-slate-800/50 border-slate-700 text-white"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="email"
                    label={<span className="text-slate-300">Email</span>}
                    rules={[
                      { required: true, message: 'Please enter your email' },
                      { type: 'email', message: 'Please enter a valid email' },
                    ]}
                  >
                    <Input 
                      placeholder="you@university.edu" 
                      size="large"
                      className="bg-slate-800/50 border-slate-700 text-white"
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item
                name="subject"
                label={<span className="text-slate-300">Subject</span>}
                rules={[{ required: true, message: 'Please enter a subject' }]}
              >
                <Input 
                  placeholder="Inquiry about PalmPay" 
                  size="large"
                  className="bg-slate-800/50 border-slate-700 text-white"
                />
              </Form.Item>
              <Form.Item
                name="message"
                label={<span className="text-slate-300">Message</span>}
                rules={[{ required: true, message: 'Please enter your message' }]}
              >
                <TextArea
                  rows={5}
                  placeholder="Tell us about your cafeteria setup and requirements..."
                  className="bg-slate-800/50 border-slate-700 text-white"
                />
              </Form.Item>
              <Form.Item className="mb-0">
                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  loading={loading}
                  icon={<SendOutlined />}
                  style={{ background: '#059669', borderColor: '#059669' }}
                >
                  Send Message
                </Button>
              </Form.Item>
            </Form>
          </div>
        </Col>

        {/* Contact Info */}
        <Col xs={24} lg={10}>
          <div className="space-y-6">
            {contactInfo.map((info, index) => (
              <div
                key={index}
                className="animate-item p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/30 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-emerald-500/10">
                    {info.icon}
                  </div>
                  <div>
                    <span className="text-slate-400 text-sm block mb-1">
                      {info.title}
                    </span>
                    {info.link ? (
                      <a
                        href={info.link}
                        className="text-white hover:text-emerald-400 transition-colors font-medium"
                      >
                        {info.value}
                      </a>
                    ) : (
                      <span className="text-white font-medium">{info.value}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Quick Info Card */}
            <div className="animate-item p-6 rounded-2xl bg-linear-to-br from-emerald-500/10 to-sky-500/10 border border-slate-800">
              <h5 className="text-lg font-semibold text-white mb-3">
                Why PalmPay?
              </h5>
              <ul className="space-y-2 text-slate-300 text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-400">•</span> 
                  Reduce checkout times by 70%
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-400">•</span> 
                  Eliminate lost card issues
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-400">•</span> 
                  Real-time transaction reporting
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-400">•</span> 
                  Contactless & hygienic
                </li>
              </ul>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default ContactPage;
