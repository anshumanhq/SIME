import type { Metadata } from 'next';
import { Building2, ShieldCheck, Shirt, Users, MapPin } from 'lucide-react';

export const metadata: Metadata = {
  title: 'College Info — SIME | SAREC Mirzapur',
  description: 'Campus details, rules, dress code, and faculty directory for SAREC Mirzapur.',
};

const FACULTY = [
  { name: 'Faculty Name 1', role: 'Head of Department', dept: 'CSE', email: 'hod.cse@example.ac.in' },
  { name: 'Faculty Name 2', role: 'Assistant Professor', dept: 'CSE', email: 'faculty2@example.ac.in' },
  { name: 'Faculty Name 3', role: 'Assistant Professor', dept: 'ECE', email: 'faculty3@example.ac.in' },
];

const RULES = [
  'Carry your college ID card on campus at all times.',
  'Maintain minimum 75% attendance as per AKTU guidelines.',
  'Keep classrooms, labs, and campus premises clean.',
  'Follow lab safety protocols during practical sessions.',
];

const DRESS_CODE = [
  'Formal/neat campus attire on regular academic days.',
  'Lab coat and closed footwear are mandatory in designated labs.',
  'Follow prescribed uniform guidelines on specified days.',
];

export default function CollegePage() {
  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="h-44 bg-gradient-to-br from-slate-800 via-blue-900 to-slate-900 flex items-center justify-center text-white/80 text-sm">
          {/* Replace with <img src="/college-banner.jpg" alt="SAREC Mirzapur" className="w-full h-full object-cover" /> */}
          Campus Banner Image Slot
        </div>
        <div className="p-6 space-y-2">
          <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 text-xs font-semibold uppercase tracking-wide">
            <Building2 className="w-4 h-4" />
            <span>College Profile</span>
          </div>
          <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight">
            Samrat Ashok Rajkiya Engineering College (SAREC)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>Mirzapur, Uttar Pradesh · Affiliated with AKTU, Lucknow</span>
          </p>
        </div>
      </header>

      <section className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3">
          <h2 className="font-display font-bold text-base flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Rules & Guidelines</span>
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
            {RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>

        <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3">
          <h2 className="font-display font-bold text-base flex items-center gap-2">
            <Shirt className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Dress Code</span>
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
            {DRESS_CODE.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
        <h2 className="font-display font-bold text-base flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>Faculty Directory</span>
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {FACULTY.map((member) => (
            <div key={member.email} className="py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{member.name}</p>
                <p className="text-xs text-slate-500">
                  {member.role} · {member.dept}
                </p>
              </div>
              <a
                href={`mailto:${member.email}`}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                {member.email}
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}