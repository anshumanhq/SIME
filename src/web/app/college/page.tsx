import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Building2,
  MapPin,
  Calendar,
  GraduationCap,
  Users,
  Sparkles,
  ShieldCheck,
  Shirt,
  BookOpen,
  Cpu,
  Wifi,
  Home,
  Dumbbell,
  Utensils,
  FlaskConical,
  Library,
  Mail,
  Globe,
  ExternalLink,
  CheckCircle2,
  ChevronDown,
  Award,
  Target,
  ArrowRight,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'College Info — SIME | SAREC Mirzapur',
  description:
    'Campus details, programs, faculty directory, facilities, rules, and contact information for Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur.',
  openGraph: {
    title: 'SAREC Mirzapur — Campus Profile',
    description:
      'Government engineering college in Mirzapur, UP — B.Tech programs, faculty, facilities, and campus life.',
  },
};

/* ------------------------------------------------------------------ */
/*  VERIFIED DATA — sourced from sarecmzp.ac.in & UPTAC 2026          */
/* ------------------------------------------------------------------ */

const QUICK_FACTS = [
  { label: 'Established', value: '2023', icon: Calendar },
  { label: 'B.Tech Programs', value: '4', icon: GraduationCap },
  { label: 'Total Intake', value: '240', icon: Users },
  { label: 'Campus Area', value: '30 acres', icon: MapPin },
] as const;

const ACCREDITATIONS = [
  'Government of Uttar Pradesh',
  'Affiliated to AKTU, Lucknow',
  'AICTE Norms',
  'UPTAC Code: UP167',
] as const;

type Program = {
  code: string;
  name: string;
  seats: number;
  accent: string;
  chip: string;
  description: string;
  subjects: string[];
};

const PROGRAMS: Program[] = [
  {
    code: 'CSE',
    name: 'Computer Science & Engineering',
    seats: 60,
    accent: 'from-blue-500 to-cyan-500',
    chip: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200/70 dark:border-blue-800/50',
    description:
      'Strong foundation in programming, algorithms, systems, and modern computing.',
    subjects: [
      'Data Structures & Algorithms',
      'Operating Systems',
      'Databases',
      'Computer Networks',
      'AI & Machine Learning',
    ],
  },
  {
    code: 'IT',
    name: 'Information Technology',
    seats: 60,
    accent: 'from-violet-500 to-purple-500',
    chip: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200/70 dark:border-violet-800/50',
    description:
      'Focused on software engineering, networks, and cybersecurity for the IT industry.',
    subjects: [
      'Programming',
      'Data Structures',
      'Computer Networks',
      'Software Engineering',
      'Cybersecurity',
    ],
  },
  {
    code: 'EE',
    name: 'Electrical Engineering',
    seats: 60,
    accent: 'from-amber-500 to-orange-500',
    chip: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/50',
    description:
      'Core electrical engineering with power systems, control, and energy exposure.',
    subjects: [
      'Control Systems',
      'Power & Energy Engineering',
      'Electrical Machines',
      'Communication Technology',
      'Electronics',
    ],
  },
  {
    code: 'EL',
    name: 'Electronics Engineering',
    seats: 60,
    accent: 'from-emerald-500 to-teal-500',
    chip: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/50',
    description:
      'Modern electronics, embedded systems, and VLSI design with smart labs.',
    subjects: [
      'Electronic Devices',
      'Circuits',
      'Embedded Systems',
      'VLSI Design',
      'Signal Processing',
    ],
  },
];

type FacultyMember = {
  name: string;
  designation: string;
  qualification: string;
  focus?: string;
};

const DEPARTMENTS: Array<{
  code: string;
  name: string;
  hod: string;
  members: FacultyMember[];
  note?: string;
}> = [
  {
    code: 'EL',
    name: 'Electronics Engineering',
    hod: 'Prof. Vinay Kumar Tomar',
    members: [
      {
        name: 'Prof. Vinay Kumar Tomar',
        designation: 'Professor & Head',
        qualification: 'Ph.D.',
        focus: 'Semiconductor Device Modelling, Low Power VLSI Design',
      },
      {
        name: 'Dr. Abhinav Gupta',
        designation: 'Associate Professor',
        qualification: 'Ph.D.',
        focus: '25 journal papers (23 SCIE, 2 Scopus), 11 conference papers, 8 book chapters',
      },
      {
        name: 'Dr. Narendra Singh',
        designation: 'Associate Professor',
        qualification: 'Ph.D.',
      },
      {
        name: 'Mr. Ashish Mohan',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'M.Tech, Ph.D. (Pursuing)',
      },
      {
        name: 'Ms. Anushree Prakash',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'M.Tech, Ph.D. (Pursuing)',
      },
      {
        name: 'Mr. Piyush Singh',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'M.Tech, Ph.D. (Pursuing)',
      },
      {
        name: 'Mr. Shiv Kumar Vishwakarma',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'M.Tech',
      },
      {
        name: 'Ms. Kumari Kanchana',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'M.Tech',
      },
    ],
  },
  {
    code: 'EE',
    name: 'Electrical Engineering',
    hod: 'Prof. Sanjay Kumar Maurya',
    members: [
      {
        name: 'Prof. Sanjay Kumar Maurya',
        designation: 'Professor & Head',
        qualification: 'Ph.D.',
      },
      {
        name: 'Dr. Shiv Prakash Bihari',
        designation: 'Associate Professor & Dean, Student Welfare',
        qualification: 'Ph.D.',
        focus: 'Power Systems, Solar PV, Harmonics Mitigation',
      },
      {
        name: 'Dr. Vijay Pratap Singh',
        designation: 'Associate Professor',
        qualification: 'Ph.D.',
      },
      {
        name: 'Dr. Mohammad Shariz Ansari',
        designation: 'Associate Professor',
        qualification: 'Ph.D.',
      },
      {
        name: 'Mrs. Archana Maurya',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'M.Tech, Ph.D. (Pursuing)',
      },
      {
        name: 'Mr. Rohit Agarwal',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'M.Tech',
      },
      {
        name: 'Ms. Farhat Ara',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'Ph.D. (Pursuing)',
      },
      {
        name: 'Mr. Vijay Kumar Maurya',
        designation: 'Assistant Professor (Guest Faculty)',
        qualification: 'M.Tech',
      },
    ],
  },
  {
    code: 'CSE / IT',
    name: 'Computer Science & Information Technology',
    hod: 'Department faculty directory on official website',
    members: [],
    note: 'The CSE and IT faculty roster is maintained on the official SAREC website. Tap below to view the latest list.',
  },
];

const FACILITIES = [
  {
    icon: BookOpen,
    title: 'Smart Classrooms',
    desc: 'Digitally enabled lecture halls with audio-visual equipment.',
  },
  {
    icon: Library,
    title: 'Central Library',
    desc: 'Books, academic journals, and digital databases.',
  },
  {
    icon: Home,
    title: 'Hostel Facilities',
    desc: 'Separate accommodation with security and mess.',
  },
  {
    icon: FlaskConical,
    title: 'Modern Laboratories',
    desc: 'Departmental labs for electronics, electrical, and computing.',
  },
  {
    icon: Dumbbell,
    title: 'Sports & Open Gym',
    desc: 'Sports arenas and open gyms for fitness and recreation.',
  },
  {
    icon: Utensils,
    title: 'Student Activity Centre',
    desc: 'Space for clubs, events, and co-curricular activities.',
  },
  {
    icon: Wifi,
    title: '24×7 Utilities',
    desc: 'Reliable power, water, and campus connectivity.',
  },
  {
    icon: Cpu,
    title: 'Computing Labs',
    desc: 'Well-equipped computer labs for CSE and IT programs.',
  },
] as const;

const RULES = [
  'Carry your college ID card on campus at all times.',
  'Maintain minimum 75% attendance as per AKTU guidelines.',
  'Keep classrooms, labs, and campus premises clean.',
  'Follow lab safety protocols during practical sessions.',
  'Respect the anti-ragging policy — ragging is strictly prohibited and punishable.',
  'Use the official ERP / WhatsApp groups for academic notices.',
] as const;

const DRESS_CODE = [
  'Formal / neat campus attire on regular academic days.',
  'Lab coat and closed footwear are mandatory in designated labs.',
  'Follow prescribed uniform guidelines on specified days.',
  'Maintain a well-groomed, professional appearance on campus.',
] as const;

const OFFICIAL_LINKS = [
  { label: 'Official Website', href: 'https://sarecmzp.ac.in/', icon: Globe },
  {
    label: 'Department Pages',
    href: 'https://sarecmzp.ac.in/Home/DepartmentDetails',
    icon: Building2,
  },
  {
    label: 'Director’s Profile',
    href: 'https://sarecmzp.ac.in/',
    icon: Award,
  },
] as const;

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function CollegePage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Structured data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollegeOrUniversity',
            name: 'Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur',
            alternateName: 'SAREC Mirzapur',
            url: 'https://sarecmzp.ac.in/',
            foundingDate: '2023',
            email: 'directorrecmpz@gmail.com',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Rewa Road, near Shitala Mata Mandir',
              addressLocality: 'Mirzapur',
              addressRegion: 'Uttar Pradesh',
              postalCode: '231001',
              addressCountry: 'IN',
            },
            parentOrganization: {
              '@type': 'CollegeOrUniversity',
              name: 'Dr. A.P.J. Abdul Kalam Technical University, Lucknow',
            },
          }),
        }}
      />

      {/* HERO */}
      <header
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-blue-500/20 bg-gradient-to-br from-blue-600 via-violet-600 to-purple-600 dark:from-blue-700 dark:via-violet-700 dark:to-purple-700 bg-cover bg-center"
        style={{ backgroundImage: "url('/campus-hero.jpg')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-700/85 via-violet-700/75 to-purple-800/85 dark:from-slate-950/90 dark:via-blue-950/80 dark:to-violet-950/85" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/60 via-transparent to-transparent" />
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-white/30 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-pink-300/30 blur-3xl" />
        </div>

        <div className="relative">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-semibold mb-3">
            <Building2 className="w-3.5 h-3.5" />
            <span>College Profile</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight max-w-2xl">
            Samrat Ashok Rajkiya Engineering College
            <span className="block text-white/80 text-lg sm:text-xl font-bold mt-1">
              (SAREC), Mirzapur
            </span>
          </h1>
          <p className="text-sm sm:text-base text-white/85 mt-3 flex items-start gap-1.5 max-w-lg">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Rewa Road, near Shitala Mata Mandir, Mirzapur, Uttar Pradesh –
              231001
            </span>
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            {ACCREDITATIONS.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 backdrop-blur-sm text-[11px] font-semibold"
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* QUICK FACTS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {QUICK_FACTS.map((fact) => {
          const Icon = fact.icon;
          return (
            <div
              key={fact.label}
              className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-4 shadow-sm hover:shadow-lg hover:shadow-blue-500/5 transition-shadow"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-white shadow-md shadow-blue-500/25 mb-2.5">
                <Icon className="w-4.5 h-4.5" />
              </div>
              <p className="font-display text-2xl font-extrabold tracking-tight tabular-nums">
                {fact.value}
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">
                {fact.label}
              </p>
            </div>
          );
        })}
      </section>

      {/* ABOUT */}
      <section className="relative overflow-hidden bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-3xl border border-slate-200/70 dark:border-slate-800/70 p-6 sm:p-7 shadow-sm">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-violet-500 to-purple-500" />
        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 text-xs font-bold uppercase tracking-wider mb-3">
          <Sparkles className="w-4 h-4" />
          <span>About the Institute</span>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight mb-3">
          A government engineering college for{' '}
          <span className="gradient-text">Mirzapur’s next generation</span>
        </h2>
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
          Established in <strong>2023</strong> by the Government of Uttar
          Pradesh, Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur
          is committed to providing quality technical education and creating a
          stimulating academic environment. The institute offers four-year
          B.Tech programmes in Computer Science &amp; Engineering, Information
          Technology, Electrical Engineering, and Electronics Engineering — with
          an intake of <strong>60 seats per branch</strong>.
        </p>
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 mt-3">
          Academic activities are conducted in accordance with{' '}
          <strong>AICTE norms</strong> and the framework of{' '}
          <strong>Dr. A.P.J. Abdul Kalam Technical University (AKTU)</strong>,
          Lucknow. Through qualified faculty, mentoring, co-curricular
          activities, and exposure to contemporary technologies, the institute
          prepares students for employment, higher education, and
          entrepreneurship.
        </p>

        <div className="mt-5 grid sm:grid-cols-2 gap-3">
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/40">
            <Target className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-blue-800 dark:text-blue-200 uppercase tracking-wider">
                Vision
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">
                To develop competent, adaptable professionals through quality
                technical education and value-based learning.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/60 dark:border-violet-800/40">
            <Award className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-violet-800 dark:text-violet-200 uppercase tracking-wider">
                Mission
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">
                A balanced blend of theory, practical learning, professional
                skills, and co-curricular exposure.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PROGRAMS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight">
              B.Tech Programs
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              4-year undergraduate programs · 60 seats each
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Total 240 seats</span>
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {PROGRAMS.map((program) => (
            <div
              key={program.code}
              className="group relative overflow-hidden bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-5 shadow-sm hover:shadow-lg hover:shadow-blue-500/5 transition-all"
            >
              <div
                className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${program.accent}`}
              />
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${program.chip} mb-2`}
                  >
                    {program.code}
                  </span>
                  <h3 className="font-display font-bold text-base leading-snug">
                    {program.name}
                  </h3>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-2xl font-extrabold gradient-text tabular-nums leading-none">
                    {program.seats}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                    Seats
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {program.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {program.subjects.map((subject) => (
                  <span
                    key={subject}
                    className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    {subject}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DIRECTOR */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-violet-950 dark:from-slate-950 dark:via-blue-950/80 dark:to-violet-950/80 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-400/40 blur-3xl" />
          <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-violet-400/40 blur-3xl" />
        </div>
        <div className="relative flex flex-col sm:flex-row items-start gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-white font-display text-2xl font-extrabold shadow-lg shrink-0 ring-4 ring-white/10">
            KV
          </div>
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-semibold mb-2">
              <Award className="w-3.5 h-3.5" />
              <span>Director’s Message</span>
            </div>
            <h2 className="font-display text-xl font-extrabold tracking-tight">
              Prof. K. S. Verma
            </h2>
            <p className="text-sm text-white/70 mt-0.5">
              Director, SAREC Mirzapur · Professor, KNIT Sultanpur
            </p>
            <p className="text-sm text-white/85 leading-relaxed mt-3">
              Professor K. S. Verma is a distinguished academician and
              administrator in electrical engineering. He holds a B.Tech and
              M.Tech from KNIT Sultanpur and a Ph.D. in Power Systems from IIT
              Roorkee. Previously he served as Director at KNIT Sultanpur and
              REC Ambedkar Nagar, and as Founder Principal of MKRECIT Ambedkar
              Nagar. With over 25 years of contribution to technical education
              and research, he guides SAREC Mirzapur’s academic vision.
            </p>
          </div>
        </div>
      </section>

      {/* FACULTY */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Faculty Directory</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Department-wise faculty roster · verified from official SAREC
            department pages
          </p>
        </div>

        <div className="space-y-3">
          {DEPARTMENTS.map((dept) => (
            <details
              key={dept.code}
              open={dept.code !== 'CSE / IT'}
              className="group bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 overflow-hidden shadow-sm"
            >
              <summary className="cursor-pointer list-none p-5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center min-w-[52px] px-2.5 py-1.5 rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 text-white text-[11px] font-bold shadow-md shadow-blue-500/25 shrink-0">
                    {dept.code}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-sm sm:text-base truncate">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {dept.members.length > 0
                        ? `${dept.members.length} faculty members · HOD: ${dept.hod}`
                        : dept.note}
                    </p>
                  </div>
                </div>
                <ChevronDown className="w-5 h-5 text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
              </summary>

              {dept.members.length > 0 ? (
                <div className="border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                  {dept.members.map((member) => (
                    <div
                      key={member.name}
                      className="px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {member.designation}
                        </p>
                        {member.focus && (
                          <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-1">
                            {member.focus}
                          </p>
                        )}
                      </div>
                      <span className="inline-flex items-center self-start sm:self-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {member.qualification}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border-t border-slate-100 dark:border-slate-800 p-5">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {dept.note}
                  </p>
                  <Link
                    href="https://sarecmzp.ac.in/Home/DepartmentDetails"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <span>View official faculty directory</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </details>
          ))}
        </div>
      </section>

      {/* FACILITIES */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight">
            Campus Facilities
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            A fully residential, 30-acre campus with modern infrastructure
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FACILITIES.map((facility) => {
            const Icon = facility.icon;
            return (
              <div
                key={facility.title}
                className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-100 to-violet-100 dark:from-blue-950/60 dark:to-violet-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-3">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-display font-bold text-sm">
                  {facility.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {facility.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* RULES + DRESS CODE */}
      <section className="grid md:grid-cols-2 gap-4">
        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-5 shadow-sm">
          <h2 className="font-display font-bold text-base flex items-center gap-2 mb-3">
            <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Rules &amp; Guidelines</span>
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            {RULES.map((rule) => (
              <li key={rule} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-5 shadow-sm">
          <h2 className="font-display font-bold text-base flex items-center gap-2 mb-3">
            <Shirt className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Dress Code</span>
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            {DRESS_CODE.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CONTACT */}
      <section className="relative overflow-hidden bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-3xl border border-slate-200/70 dark:border-slate-800/70 p-6 sm:p-7 shadow-sm">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-violet-500 to-purple-500" />
        <h2 className="font-display text-xl font-extrabold tracking-tight mb-4">
          Contact &amp; Location
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Address
              </p>
              <p className="text-sm text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                Samrat Ashok Rajkiya Engineering College,
                <br />
                Rewa Road, near Shitala Mata Mandir,
                <br />
                Mirzapur, Uttar Pradesh – 231001
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950/50 flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Email
              </p>
              <a
                href="mailto:directorrecmpz@gmail.com"
                className="text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline mt-0.5 inline-block break-all"
              >
                directorrecmpz@gmail.com
              </a>
              <p className="text-xs text-slate-500 mt-1">
                For admissions, use the UPTAC counselling portal.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2.5">
          <Link
            href="https://sarecmzp.ac.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            <Globe className="w-4 h-4" />
            <span>Official Website</span>
          </Link>
          <Link
            href="https://www.google.com/maps/search/?api=1&query=Samrat+Ashok+Rajkiya+Engineering+College+Mirzapur"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost border border-slate-200 dark:border-slate-700"
          >
            <MapPin className="w-4 h-4" />
            <span>Open in Maps</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* OFFICIAL LINKS */}
      <section className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-5 shadow-sm">
        <h2 className="font-display font-bold text-base mb-3">
          Official Resources
        </h2>
        <div className="grid sm:grid-cols-3 gap-2.5">
          {OFFICIAL_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200/70 dark:border-slate-700/70 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="text-sm font-semibold truncate">
                    {link.label}
                  </span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 transition-colors" />
              </Link>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-4">
          Data compiled from official SAREC Mirzapur pages and UPTAC 2026
          counselling records. For the most current information, always refer
          to the official website.
        </p>
      </section>
    </div>
  );
}