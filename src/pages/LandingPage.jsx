import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/layout/Navbar';
import {
  HiOutlineLightningBolt, HiOutlineChartBar, HiOutlineShieldCheck,
  HiOutlineStar, HiOutlineEye, HiOutlineClock, HiOutlineArrowRight,
} from 'react-icons/hi';

const fadeIn = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.6 },
};

const features = [
  { icon: HiOutlineEye, title: 'Focus Tracking', desc: 'Monitor your attention span and eliminate distractions in real-time.' },
  { icon: HiOutlineChartBar, title: 'Smart Analytics', desc: 'Deep insights into your productivity patterns and trends.' },
  { icon: HiOutlineShieldCheck, title: 'Burnout Detection', desc: 'AI-powered alerts before burnout hits, with break reminders.' },
  { icon: HiOutlineLightningBolt, title: 'AI Productivity Coach', desc: 'Personalized tips based on your work habits and patterns.' },
  { icon: HiOutlineStar, title: 'Gamification', desc: 'Earn XP, unlock badges, and maintain streaks to stay motivated.' },
  { icon: HiOutlineClock, title: 'Deep Work Sessions', desc: 'Track and optimize your most productive work intervals.' },
];

const steps = [
  { num: '01', title: 'Install Extension', desc: 'Add the MindForge Chrome extension to start tracking automatically.' },
  { num: '02', title: 'Work Naturally', desc: 'The extension quietly monitors your focus, distractions, and deep work.' },
  { num: '03', title: 'Get Insights', desc: 'View your dashboard, earn XP, and get AI-powered coaching to improve.' },
];

const testimonials = [
  { name: 'Sarah Chen', role: 'Software Engineer', quote: 'MindForge helped me increase my deep work time by 40%. The gamification keeps me motivated every day.', avatar: 'SC' },
  { name: 'Alex Rivera', role: 'Product Designer', quote: 'The burnout detection literally saved me. I didn\'t realize how many hours I was working without breaks.', avatar: 'AR' },
  { name: 'James Wu', role: 'Data Scientist', quote: 'Best productivity tool I\'ve used. The AI coach insights about my optimal work hours were eye-opening.', avatar: 'JW' },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="bg-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-50/50 to-white" />
        <div className="absolute top-20 left-1/4 w-72 h-72 bg-primary-200/20 rounded-full blur-3xl" />
        <div className="absolute top-40 right-1/4 w-96 h-96 bg-accent-200/20 rounded-full blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative max-w-4xl mx-auto text-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary-50 border border-primary-100 rounded-full text-sm text-primary-700 font-medium mb-8"
          >
            <HiOutlineLightningBolt className="w-4 h-4" />
            AI-Powered Cognitive Productivity
          </motion.div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-slate-900 leading-tight mb-6">
            Master Your Focus.{' '}
            <span className="gradient-text">Forge Your Mind.</span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            MindForge AI tracks your focus, detects burnout, and uses gamification
            to help you achieve peak cognitive productivity — every single day.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to={user ? '/dashboard' : '/signup'} className="btn-primary text-base px-8 py-4 gap-2">
              {user ? 'Go to Dashboard' : 'Get Started Free'} <HiOutlineArrowRight className="w-4 h-4" />
            </Link>
            <a href="#features" className="btn-secondary text-base px-8 py-4">
              Learn More
            </a>
          </div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="grid grid-cols-3 gap-8 mt-16 max-w-md mx-auto"
          >
            {[
              { value: '10K+', label: 'Users' },
              { value: '2M+', label: 'Sessions' },
              { value: '40%', label: 'Focus Boost' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-bold gradient-text">{stat.value}</p>
                <p className="text-sm text-slate-400">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
              Everything You Need to <span className="gradient-text">Stay Focused</span>
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Powerful tools designed to help you work smarter, not harder.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="card group hover:shadow-glow hover:border-primary-100 cursor-default"
              >
                <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-100 transition-colors">
                  <f.icon className="w-6 h-6 text-primary-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
              How It <span className="gradient-text">Works</span>
            </h2>
            <p className="text-lg text-slate-500">Three simple steps to transform your productivity.</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="relative text-center"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary-500 to-accent-500 rounded-2xl mb-6 shadow-lg">
                  <span className="text-2xl font-bold text-white">{step.num}</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-3">{step.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Gamification Section */}
      <section id="gamification" className="py-24 px-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
              Level Up Your <span className="gradient-text">Productivity</span>
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Stay motivated with our gamification system. Earn XP, unlock badges, and compete with yourself.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: '⚡', title: 'Earn XP', desc: '50 XP per focus session, 100 XP for challenges' },
              { icon: '🏆', title: 'Unlock Badges', desc: '8 unique badges for different achievements' },
              { icon: '🔥', title: 'Build Streaks', desc: 'Daily and weekly streaks with fire indicators' },
              { icon: '🎁', title: 'Unlock Rewards', desc: 'Themes, music, and advanced features' },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="card text-center hover:shadow-glow hover:border-primary-100"
              >
                <span className="text-4xl mb-4 block">{item.icon}</span>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-500">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <motion.div {...fadeIn} className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
              Loved by <span className="gradient-text">Professionals</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="card"
              >
                <p className="text-sm text-slate-600 leading-relaxed mb-6">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-accent-400 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-semibold">{t.avatar}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{t.name}</p>
                    <p className="text-xs text-slate-400">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 bg-gradient-to-br from-primary-600 to-accent-600">
        <motion.div {...fadeIn} className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
            Ready to Forge Your Mind?
          </h2>
          <p className="text-lg text-primary-100 mb-10">
            Join thousands of professionals who have transformed their productivity with MindForge AI.
          </p>
          <Link to={user ? '/dashboard' : '/signup'} className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-700 font-semibold rounded-lg hover:bg-primary-50 transition-all text-lg shadow-lg">
            {user ? 'Go to Dashboard' : 'Start for Free'} <HiOutlineArrowRight />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 bg-slate-900">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-accent-400 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">M</span>
              </div>
              <span className="text-lg font-bold text-white">MindForge AI</span>
            </div>
            <div className="flex gap-6 text-sm text-slate-400">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
              <a href="#gamification" className="hover:text-white transition-colors">Gamification</a>
            </div>
            <p className="text-sm text-slate-500">© 2026 MindForge AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
