'use client';

import Navbar from './Navbar';
import Sidebar from './Sidebar';
import Card from './Card';
import { Construction } from 'lucide-react';

export default function SubPage({ title, role }) {
  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role={role} />
        <main className="flex-1 p-6 lg:p-10 flex items-center justify-center">
          <Card className="max-w-md w-full text-center p-12 border-slate-100">
            <div className="w-16 h-16 bg-brand-gold/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Construction className="w-8 h-8 text-brand-gold" />
            </div>
            <h1 className="text-2xl font-black text-brand-navy mb-2">{title}</h1>
            <p className="text-brand-slate font-medium">
              This feature is currently under development to provide the best experience.
            </p>
          </Card>
        </main>
      </div>
    </div>
  );
}
