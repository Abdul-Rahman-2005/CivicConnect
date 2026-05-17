import Link from 'next/link';
import { Clock, CheckCircle2, ArrowLeft, Mail } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

export default function PendingApprovalPage() {
  return (
    <div className="min-h-screen bg-brand-white flex items-center justify-center p-6">
      <div className="max-w-xl w-full">
        <Card className="text-center p-12 border-slate-100 shadow-premium">
          <div className="w-20 h-20 bg-brand-gold/10 rounded-full flex items-center justify-center mx-auto mb-8">
            <Clock className="w-10 h-10 text-brand-gold animate-pulse" />
          </div>
          <h1 className="text-3xl font-extrabold text-brand-navy mb-4">Application Under Review</h1>
          <p className="text-brand-slate font-medium mb-10 max-w-md mx-auto">
            Your professional authority account is currently being verified by our administrative team. 
            You will receive an official notification once your credentials are confirmed.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-left">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-black text-brand-navy uppercase tracking-widest">Email Verified</span>
              </div>
              <p className="text-xs text-brand-slate font-medium">Your official communication channel is active.</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-left opacity-50">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-4 h-4 border-2 border-brand-gold border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-black text-brand-navy uppercase tracking-widest">Admin Review</span>
              </div>
              <p className="text-xs text-brand-slate font-medium">Verification of jurisdiction and identity.</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/login" className="flex-1">
              <Button variant="ghost" className="w-full border-slate-100 bg-white">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Login
              </Button>
            </Link>
            <Button className="flex-1">
              <Mail className="w-4 h-4 mr-2" /> Contact Support
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
