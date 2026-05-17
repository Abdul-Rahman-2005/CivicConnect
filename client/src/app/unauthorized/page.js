import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-brand-white flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-8">
          <ShieldAlert className="w-10 h-10 text-brand-red" />
        </div>
        <h1 className="text-3xl font-extrabold text-brand-navy mb-4">Access Denied</h1>
        <p className="text-brand-slate font-medium mb-8">
          You do not have the required permissions to view this secure administrative console.
        </p>
        <Link href="/login">
          <Button className="w-full">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Login
          </Button>
        </Link>
      </div>
    </div>
  );
}
