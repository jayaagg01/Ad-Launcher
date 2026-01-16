import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { 
  BarChart, 
  Target, 
  Zap, 
  CheckCircle2, 
  ArrowRight,
  TrendingUp,
  Layout
} from "lucide-react";

export default function LandingPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  if (user) {
    // Redirect logic handled in App.tsx or useAuth implementation
    window.location.href = "/campaigns";
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed w-full bg-white/80 backdrop-blur-md border-b z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-xl text-slate-900">AdManager</span>
            </div>
            <div className="flex items-center gap-4">
              <a href="/api/login">
                <Button variant="ghost" className="font-medium text-slate-600 hover:text-blue-600">
                  Log in
                </Button>
              </a>
              <a href="/api/login">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-lg shadow-blue-600/25 transition-all hover:scale-105">
                  Get Started Free
                </Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
            <div className="max-w-2xl animate-fade-in">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-sm font-medium mb-6">
                <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse"></span>
                New: AI-Powered Targeting
              </div>
              <h1 className="text-5xl lg:text-6xl font-display font-bold text-slate-900 tracking-tight leading-[1.1] mb-6">
                Scale your ads <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
                  without the chaos
                </span>
              </h1>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed max-w-lg">
                Create, manage, and optimize your Meta ad campaigns from a single, beautiful dashboard. Built for modern growth teams.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a href="/api/login">
                  <Button size="lg" className="w-full sm:w-auto text-lg h-12 px-8 bg-blue-600 hover:bg-blue-700 shadow-xl shadow-blue-600/20">
                    Start Creating Ads <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </a>
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg h-12 px-8 border-slate-200 text-slate-700 hover:bg-slate-50">
                  View Demo
                </Button>
              </div>
              <div className="mt-8 flex items-center gap-6 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  No credit card required
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  14-day free trial
                </div>
              </div>
            </div>

            <div className="relative lg:ml-auto w-full max-w-lg lg:max-w-none animate-fade-in delay-200">
              <div className="absolute top-0 right-0 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
              <div className="absolute top-0 -left-4 w-72 h-72 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
              <div className="absolute -bottom-8 left-20 w-72 h-72 bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
              
              <div className="relative rounded-2xl bg-white/50 backdrop-blur-xl border border-white/20 shadow-2xl overflow-hidden p-2 ring-1 ring-slate-900/5">
                {/* Hero Dashboard Image (Simulated) */}
                <div className="bg-slate-50 rounded-xl p-4 w-full aspect-[4/3] flex flex-col gap-4">
                  <div className="flex gap-4">
                    <div className="w-1/3 h-24 bg-white rounded-lg shadow-sm p-4 flex flex-col justify-between">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <TrendingUp className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="h-2 w-16 bg-slate-100 rounded"></div>
                    </div>
                    <div className="w-1/3 h-24 bg-white rounded-lg shadow-sm p-4 flex flex-col justify-between">
                       <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                        <Target className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="h-2 w-16 bg-slate-100 rounded"></div>
                    </div>
                    <div className="w-1/3 h-24 bg-white rounded-lg shadow-sm p-4 flex flex-col justify-between">
                       <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Layout className="w-4 h-4 text-purple-600" />
                      </div>
                      <div className="h-2 w-16 bg-slate-100 rounded"></div>
                    </div>
                  </div>
                  <div className="flex-1 bg-white rounded-lg shadow-sm border border-slate-100 p-4">
                    <div className="flex gap-4 mb-4">
                      <div className="h-8 w-24 bg-slate-100 rounded"></div>
                      <div className="h-8 w-24 bg-slate-100 rounded"></div>
                    </div>
                    <div className="space-y-3">
                      <div className="h-12 w-full bg-slate-50 rounded border border-slate-100"></div>
                      <div className="h-12 w-full bg-slate-50 rounded border border-slate-100"></div>
                      <div className="h-12 w-full bg-slate-50 rounded border border-slate-100"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-display font-bold text-slate-900 mb-4">Everything you need to scale</h2>
            <p className="text-lg text-slate-600">Powerful tools designed to help you create, manage, and optimize your campaigns efficiently.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { 
                icon: Layout, 
                title: "Campaign Management", 
                desc: "Organize campaigns with an intuitive interface that makes sense." 
              },
              { 
                icon: Target, 
                title: "Precise Targeting", 
                desc: "Define your audience with granular controls for location, age, and interests." 
              },
              { 
                icon: BarChart, 
                title: "Real-time Analytics", 
                desc: "Track performance metrics instantly to make data-driven decisions." 
              }
            ].map((feature, i) => (
              <div key={i} className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-6">
                  <feature.icon className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-slate-900 rounded flex items-center justify-center">
              <Zap className="w-3 h-3 text-white" />
            </div>
            <span className="font-bold text-slate-900">AdManager</span>
          </div>
          <p className="text-slate-500 text-sm">© 2024 AdManager Inc. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
