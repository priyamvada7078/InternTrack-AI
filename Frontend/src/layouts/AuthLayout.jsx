import { Outlet } from "react-router-dom";
import { Briefcase, TrendingUp, Sparkles, ArrowDown } from "lucide-react";
import heroStudentImg from "../assets/hero-student.jpg";

const FEATURES = [
  {
    title: "Track Your Applications",
    description:
      "Manage companies, roles, application statuses and follow-ups.",
    icon: Briefcase,
  },
  {
    title: "Understand Your Progress",
    description:
      "Explore analytics, application trends and career insights.",
    icon: TrendingUp,
  },
  {
    title: "Prepare With Confidence",
    description:
      "Use AI career insights, resume analysis and interview preparation.",
    icon: Sparkles,
  },
];

export default function AuthLayout() {
  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white scroll-smooth overflow-x-hidden">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-5 sm:px-10 lg:px-16">
        <span className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
          InternTrack <span className="text-indigo-400">AI</span>
        </span>

        <button
          type="button"
          onClick={() => scrollToSection("auth-section")}
          className="rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-indigo-500/50 hover:text-white cursor-pointer sm:text-sm"
        >
          Sign In
        </button>
      </header>

      {/* 1. Full-Screen Hero Section */}
      <section className="mx-auto flex min-h-[88vh] w-full max-w-[1440px] items-center px-6 py-8 sm:px-10 lg:px-16 lg:py-12">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Side — Branding & Content */}
          <div className="space-y-6 lg:col-span-6">
            <p className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              InternTrack <span className="text-indigo-400">AI</span>
            </p>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl xl:text-6xl leading-[1.1]">
              Your Internship Journey.{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
                Finally Under Control.
              </span>
            </h1>

            <p className="max-w-xl text-base text-slate-300 sm:text-lg leading-relaxed">
              From your first application to your final offer, manage every step
              of your internship journey in one intelligent workspace.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => scrollToSection("features-section")}
                className="inline-flex items-center gap-2.5 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition-all hover:bg-indigo-500 cursor-pointer sm:text-base"
              >
                <span>Explore InternTrack AI</span>
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Side — Student Visual */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900 shadow-2xl">
              <img
                src={heroStudentImg}
                alt="College student working on a laptop managing internship applications"
                className="h-full w-full object-cover aspect-[16/10]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Features Section */}
      <section
        id="features-section"
        className="mx-auto w-full max-w-[1440px] border-t border-slate-900 px-6 py-16 sm:px-10 lg:px-16 lg:py-20"
      >
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Everything You Need to Move Forward
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-6 transition-all hover:border-indigo-500/40 hover:bg-slate-900"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Login & Registration Section */}
      <section
        id="auth-section"
        className="mx-auto w-full max-w-[1440px] border-t border-slate-900 px-6 py-16 sm:px-10 lg:px-16 lg:py-20"
      >
        <div className="mx-auto max-w-md text-center mb-8 space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Ready to Take the Next Step?
          </h2>
          <p className="text-sm text-slate-400">
            Sign in to continue managing your internship journey.
          </p>
        </div>

        <div className="flex justify-center">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
