'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Shield, MapPin, BarChart3, ArrowRight, Zap } from 'lucide-react';
import Button from '../components/ui/Button';

export default function Home() {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <main className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="glass-nav px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-navy rounded-lg flex items-center justify-center">
            <Shield className="text-brand-gold w-5 h-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-brand-navy">
            Civic<span className="text-brand-gold">Connect</span>
          </span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-brand-slate">
          <Link href="#features" className="hover:text-brand-navy transition-colors">Features</Link>
          <Link href="#impact" className="hover:text-brand-navy transition-colors">Impact</Link>
          <Link href="/login">
            <Button variant="ghost" size="sm">Sign In</Button>
          </Link>
          <Link href="/signup">
            <Button variant="primary" size="sm">Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 px-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-brand-navy/5 blur-[120px] rounded-full" />
        </div>

        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="max-w-5xl mx-auto text-center"
        >
          <motion.div variants={item} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 text-brand-slate text-xs font-bold uppercase tracking-widest mb-8">
            <Zap className="w-3 h-3 text-brand-gold" />
            Modernizing Civic Governance
          </motion.div>
          
          <motion.h1 variants={item} className="text-6xl md:text-7xl font-extrabold text-brand-navy mb-6 tracking-tight leading-[1.1]">
            Empowering Citizens.<br />
            <span className="text-brand-slate/40">Transforming Cities.</span>
          </motion.h1>
          
          <motion.p variants={item} className="text-xl text-brand-slate max-w-2xl mx-auto mb-12 leading-relaxed">
            A premium government-grade platform for reporting infrastructure issues with GPS precision and automated accountability.
          </motion.p>
          
          <motion.div variants={item} className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup">
              <Button size="lg" className="w-full sm:w-auto">
                Report an Issue <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                Authority Login
              </Button>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-slate-50 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-brand-navy mb-4">Production-Grade Infrastructure</h2>
            <p className="text-brand-slate max-w-xl mx-auto">Built for scale, security, and absolute transparency in public service.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<MapPin className="w-6 h-6 text-brand-gold" />}
              title="GPS Verification"
              description="Capture issues with live coordinate overlays and map previews to ensure zero fake reporting."
            />
            <FeatureCard 
              icon={<Shield className="w-6 h-6 text-brand-teal" />}
              title="Automated Escalation"
              description="Unresolved issues are automatically escalated to higher authorities after 72 hours."
            />
            <FeatureCard 
              icon={<BarChart3 className="w-6 h-6 text-brand-navy" />}
              title="Oversight Analytics"
              description="Real-time dashboards for municipalities to track performance and resolution rates."
            />
          </div>
        </div>
      </section>

      <footer className="py-12 border-t border-slate-100 text-center text-brand-slate text-sm font-medium">
        <p>&copy; 2026 CivicConnect. A Government Technology Initiative.</p>
      </footer>
    </main>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="bg-white p-8 rounded-premium border border-slate-100 shadow-soft hover:shadow-elevated transition-all duration-300">
      <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-brand-navy mb-3">{title}</h3>
      <p className="text-brand-slate leading-relaxed text-sm">{description}</p>
    </div>
  );
}
