import { Link } from 'react-router-dom';
import { CheckCircle2, Sparkles, Clock, Zap, Mail } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export function SuccessPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-emerald-50 flex flex-col">
      <header className="border-b border-white/80 bg-white/70 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-gray-900 text-lg">SmartHire</span>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full text-center">
          {/* Success icon */}
          <div className="relative inline-flex mb-8">
            <div className="w-24 h-24 rounded-full bg-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-500" />
            </div>
            <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Application Received!
          </h1>
          <p className="text-gray-500 text-lg mb-8">
            Thank you for applying. Our AI is now analysing your resume and will match
            you with the best-fit opportunities.
          </p>

          {/* Steps */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-8 text-left space-y-4">
            {[
              {
                icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
                label: 'Application submitted',
                done: true,
              },
              {
                icon: <Zap className="w-5 h-5 text-brand-500" />,
                label: 'AI parsing your resume',
                done: false,
              },
              {
                icon: <Clock className="w-5 h-5 text-gray-400" />,
                label: 'Matching with opportunities',
                done: false,
              },
              {
                icon: <Mail className="w-5 h-5 text-gray-400" />,
                label: "We'll contact you if you're a match",
                done: false,
              },
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-3">
                {step.icon}
                <span className={`text-sm ${step.done ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>

          <Link to="/apply">
            <Button variant="outline" size="lg" className="w-full">
              Submit another application
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
