import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('Aditya@777777', 10);

  await prisma.user.deleteMany({
    where: { email: 'admin@collegeinfo.in' },
  });

  await prisma.user.upsert({
    where: { email: 'collegeinfo649@gmail.com' },
    update: {
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      name: 'College Info Admin',
    },
    create: {
      email: 'collegeinfo649@gmail.com',
      name: 'College Info Admin',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const platformsData = [
    {
      slug: 'josaa',
      name: 'JoSAA Counseling',
      shortTag: 'JoSAA',
      badgeText: 'IITs • NITs • IIITs • GFTIs',
      description:
        'Centralized seat allocation across 120+ premier national institutes including IITs, NITs, IIITs, and GFTIs based on JEE Main & JEE Advanced ranks.',
      eligibility: 'JEE Main / JEE Advanced Qualified + Class 12 (75% or Top 20 Percentile)',
      accentColor: '#3B82F6',
      sortOrder: 1,
      timelineJson: JSON.stringify([
        { phase: 'Registration & Choice Filling', window: 'June (Week 1–2)' },
        { phase: 'Mock Seat Allocations (2 Rounds)', window: 'June (Week 2)' },
        { phase: 'Rounds 1 to 5 Seat Allotment', window: 'June – July' },
        { phase: 'Online Reporting & Freeze/Float/Slide', window: 'After Each Round' },
      ]),
    },
    {
      slug: 'csab',
      name: 'CSAB Special Rounds',
      shortTag: 'CSAB',
      badgeText: 'NIT+ Vacant Seat Rounds',
      description:
        'High-opportunity special rounds for vacant seats in NITs, IIITs, and GFTIs after JoSAA concludes—critical for 30k–1.5L JEE Main rankers.',
      eligibility: 'JEE Main CRL Rank Holders (Fresh registration & choice filling)',
      accentColor: '#F59E0B',
      sortOrder: 2,
      timelineJson: JSON.stringify([
        { phase: 'CSAB Special Registration', window: 'Late July' },
        { phase: 'Vacant Seat Matrix Release', window: 'Late July' },
        { phase: 'Special Round 1 & 2 Results', window: 'August (Week 1–2)' },
        { phase: 'Physical Institute Reporting', window: 'August (Week 2–3)' },
      ]),
    },
    {
      slug: 'aktu',
      name: 'AKTU / UPTAC Counseling',
      shortTag: 'AKTU',
      badgeText: 'IET Lucknow • KNIT • BIET • Pvt',
      description:
        'Uttar Pradesh Technical Admission Counseling for top UP government & private engineering colleges including IET Lucknow, KNIT Sultanpur, BIET Jhansi, and JSS.',
      eligibility: 'JEE Main Score + UP Domicile / All-India Quota seats',
      accentColor: '#10B981',
      sortOrder: 3,
      timelineJson: JSON.stringify([
        { phase: 'UPTAC Registration & Doc Upload', window: 'June – July' },
        { phase: 'Online Document Verification', window: 'July' },
        { phase: 'Rounds 1–4 + Internal Sliding', window: 'July – August' },
        { phase: 'Special / Spot Round', window: 'August End' },
      ]),
    },
    {
      slug: 'jac-delhi',
      name: 'JAC Delhi Counseling',
      shortTag: 'JAC Delhi',
      badgeText: 'DTU • NSUT • IIIT-D • IGDTUW',
      description:
        'Joint Admission Counseling for Delhi’s top tier-1 universities (DTU, NSUT, IIIT-Delhi, IGDTUW, DSEU) with 85% Delhi quota & 15% Outside Delhi seats.',
      eligibility: 'JEE Main CRL + 60%+ PCM (varies by institute)',
      accentColor: '#8B5CF6',
      sortOrder: 4,
      timelineJson: JSON.stringify([
        { phase: 'JAC Delhi Application & Fee', window: 'June' },
        { phase: 'Rounds 1–5 Seat Allotment', window: 'June – July' },
        { phase: 'Physical Document Verification', window: 'After 1st Allotment' },
        { phase: 'Upgradation & Spot Round', window: 'August' },
      ]),
    },
    {
      slug: 'jac-chandigarh',
      name: 'JAC Chandigarh',
      shortTag: 'JAC CHD',
      badgeText: 'UIET • CCET • Dr. SSB UICET',
      description:
        'Joint Admission Committee counseling for Panjab University UIET, CCET, and Dr. SSBUICET Chandigarh—high ROI government engineering colleges.',
      eligibility: 'JEE Main Paper-1 CRL Rank',
      accentColor: '#06B6D4',
      sortOrder: 5,
      timelineJson: JSON.stringify([
        { phase: 'Online Registration & Choice Filling', window: 'June – July' },
        { phase: 'Rounds 1–3 Allotment', window: 'July' },
        { phase: 'Special / Spot Round', window: 'August' },
      ]),
    },
    {
      slug: 'ipu',
      name: 'IPU (GGSIPU) Counseling',
      shortTag: 'IPU',
      badgeText: 'USICT • MAIT • MSIT • BVCOE',
      description:
        'Guru Gobind Singh Indraprastha University centralized B.Tech counseling for top Delhi-NCR colleges like USICT, MAIT, MSIT, BPIT, and BVCOE.',
      eligibility: 'JEE Main Paper-1 + IPU Registration (Delhi 85% / Outside 15%)',
      accentColor: '#EC4899',
      sortOrder: 6,
      timelineJson: JSON.stringify([
        { phase: 'IPU Counseling Registration', window: 'May – June' },
        { phase: 'Rounds 1–3 Choice Locking', window: 'July' },
        { phase: 'Sliding & Offline Spot Round', window: 'August' },
      ]),
    },
    {
      slug: 'mpdte',
      name: 'MPDTE Counseling',
      shortTag: 'MPDTE',
      badgeText: 'SGSITS • IET DAVV • JEC • MITS',
      description:
        'Madhya Pradesh Directorate of Technical Education counseling for top state colleges like SGSITS Indore, IET DAVV, JEC Jabalpur, and MITS Gwalior.',
      eligibility: 'JEE Main Rank (MP Domicile & Outside MP Rounds)',
      accentColor: '#F97316',
      sortOrder: 7,
      timelineJson: JSON.stringify([
        { phase: 'Round 1 & 2 Registration', window: 'June – July' },
        { phase: 'Internal Branch Change', window: 'August' },
        { phase: 'CLC (College Level Counseling)', window: 'August – September' },
      ]),
    },
    {
      slug: 'hstes',
      name: 'HSTES Haryana',
      shortTag: 'HSTES',
      badgeText: 'YMCA • DCRUST • UIET KUK',
      description:
        'Haryana State Technical Education Society counseling for JC Bose YMCA Faridabad, DCRUST Murthal, UIET Kurukshetra, and GJU Hisar.',
      eligibility: 'JEE Main Rank + Class 12th Merit / Haryana Quota',
      accentColor: '#14B8A6',
      sortOrder: 8,
      timelineJson: JSON.stringify([
        { phase: 'Online Registration & Verification', window: 'June – July' },
        { phase: '1st & 2nd Online Counseling', window: 'July – August' },
        { phase: 'Institute Level Physical Spot', window: 'August' },
      ]),
    },
  ];

  const platformMap: Record<string, string> = {};
  for (const p of platformsData) {
    const record = await prisma.counselingPlatform.upsert({
      where: { slug: p.slug },
      update: p,
      create: p,
    });
    platformMap[p.slug] = record.id;
  }

  const coursesData = [
    {
      slug: 'josaa-csab-super-combo',
      platformId: platformMap['josaa'],
      title: 'JoSAA + CSAB Super Combo',
      subtitle: 'End-to-end IIT, NIT, IIIT & GFTI Choice Filling + Special Round Rescue',
      priceInr: 1499,
      originalPriceInr: 2999,
      badge: 'MOST POPULAR',
      thumbnailStyle: 'combo',
      isFeatured: true,
      sortOrder: 1,
      featuresJson: JSON.stringify([
        'Personalized JoSAA + CSAB preference order PDF based on your exact rank & category',
        '1-on-1 strategy call before Round 1 locking & CSAB vacant seat round',
        'Live Freeze / Float / Slide decision support across all 5+2 rounds',
        'Document checklist & discrepancy resolution on WhatsApp',
      ]),
    },
    {
      slug: 'josaa-complete-counseling',
      platformId: platformMap['josaa'],
      title: 'JoSAA Complete Counseling Pass',
      subtitle: 'Precision choice-filling & round-by-round mentorship for IITs, NITs & IIITs',
      priceInr: 999,
      originalPriceInr: 1999,
      badge: 'BESTSELLER',
      thumbnailStyle: 'josaa',
      isFeatured: true,
      sortOrder: 2,
      featuresJson: JSON.stringify([
        'Custom 100+ college-branch priority list tailored to CRL & Category rank',
        'Round-wise cutoff trend comparison & Freeze/Float guidance',
        'Verified category & income certificate format review',
        'Priority WhatsApp group access with senior mentors',
      ]),
    },
    {
      slug: 'csab-special-round-mastery',
      platformId: platformMap['csab'],
      title: 'CSAB Special Round Mastery',
      subtitle: 'Maximize NIT/IIIT/GFTI upgrades in CSAB Special Rounds 1 & 2',
      priceInr: 799,
      originalPriceInr: 1499,
      badge: 'HIGH ROI',
      thumbnailStyle: 'csab',
      isFeatured: true,
      sortOrder: 3,
      featuresJson: JSON.stringify([
        'Live vacant seat matrix breakdown immediately after release',
        'Risk-free choice filling strategy (never lose your JoSAA seat unnecessarily)',
        'Special Round 1 to Round 2 upgrade probability guide',
        'Direct mentor chat during locking window',
      ]),
    },
    {
      slug: 'aktu-uptac-choice-filling-pro',
      platformId: platformMap['aktu'],
      title: 'AKTU (UPTAC) Choice-Filling Pro',
      subtitle: 'Lock IET, KNIT, BIET & top UP colleges without costly preference mistakes',
      priceInr: 599,
      originalPriceInr: 1199,
      badge: 'UP SPECIAL',
      thumbnailStyle: 'state',
      isFeatured: false,
      sortOrder: 4,
      featuresJson: JSON.stringify([
        'Govt vs Top Private (JSS, AKGEC, KIET, GL Bajaj) branch-wise priority order',
        'FW (Fee Waiver) seat strategy & internal sliding roadmap',
        'Complete UPTAC document verification support',
      ]),
    },
    {
      slug: 'jac-delhi-priority-mentorship',
      platformId: platformMap['jac-delhi'],
      title: 'JAC Delhi Priority Mentorship',
      subtitle: 'Target DTU, NSUT, IIIT-D & IGDTUW with smart branch-vs-campus strategy',
      priceInr: 799,
      originalPriceInr: 1499,
      badge: 'TIER-1 DELHI',
      thumbnailStyle: 'delhi',
      isFeatured: false,
      sortOrder: 5,
      featuresJson: JSON.stringify([
        'DTU vs NSUT vs IIIT-D placement & curriculum comparison for your rank',
        'Delhi 85% & Outside Delhi 15% spot round cutoff playbook',
        'Physical verification checklist for Delhi campus reporting',
      ]),
    },
    {
      slug: 'jac-chandigarh-counseling-guide',
      platformId: platformMap['jac-chandigarh'],
      title: 'JAC Chandigarh Counseling Guide',
      subtitle: 'UIET Chandigarh, CCET & UICET seat & spot-round strategy',
      priceInr: 499,
      originalPriceInr: 999,
      badge: null,
      thumbnailStyle: 'state',
      isFeatured: false,
      sortOrder: 6,
      featuresJson: JSON.stringify([
        'Round 1–3 + Special Spot round rank cutoffs & choice sheet',
        'Branch upgrade probability analysis at UIET & CCET',
        'Fee refund & withdrawal rule clarity',
      ]),
    },
    {
      slug: 'ipu-ggsipu-counseling-pass',
      platformId: platformMap['ipu'],
      title: 'IPU (GGSIPU) Spot & Regular Pass',
      subtitle: 'USICT, MAIT, MSIT, BVCOE & BPIT choice locking + offline spot guide',
      priceInr: 599,
      originalPriceInr: 1199,
      badge: null,
      thumbnailStyle: 'delhi',
      isFeatured: false,
      sortOrder: 7,
      featuresJson: JSON.stringify([
        'Shift-1 vs Shift-2 college priority order for CSE/IT/ECE',
        'Sliding round & Dwarka offline spot round strategy',
        'Management quota vs merit seat clarity',
      ]),
    },
    {
      slug: 'mpdte-state-counseling-plan',
      platformId: platformMap['mpdte'],
      title: 'MPDTE State Counseling Plan',
      subtitle: 'SGSITS Indore, IET DAVV, JEC & MITS choice filling + CLC guide',
      priceInr: 499,
      originalPriceInr: 999,
      badge: null,
      thumbnailStyle: 'state',
      isFeatured: false,
      sortOrder: 8,
      featuresJson: JSON.stringify([
        'MP Domicile & All-India Round 1–2 choice preference list',
        'TFW (Tuition Fee Waiver) seat selection strategy',
        'College Level Counseling (CLC) vacancy alerts',
      ]),
    },
    {
      slug: 'hstes-haryana-counseling-plan',
      platformId: platformMap['hstes'],
      title: 'HSTES Haryana Counseling Plan',
      subtitle: 'JC Bose YMCA, DCRUST & UIET Kurukshetra admission roadmap',
      priceInr: 499,
      originalPriceInr: 999,
      badge: null,
      thumbnailStyle: 'state',
      isFeatured: false,
      sortOrder: 9,
      featuresJson: JSON.stringify([
        'JEE Main vs 12th merit round priority list',
        'YMCA Faridabad & DCRUST physical spot round playbook',
        'Haryana domicile & EWS/BC document checklist',
      ]),
    },
  ];

  const courseMap: Record<string, string> = {};
  for (const c of coursesData) {
    const record = await prisma.course.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
    courseMap[c.slug] = record.id;
  }

  const settings = [
    { key: 'upi_vpa', value: 'collegeinfo@upi' },
    { key: 'upi_name', value: 'College Info Counseling' },
    { key: 'support_whatsapp', value: '+91 94163 41454' },
    { key: 'support_email', value: 'support@collegeinfo.in' },
    { key: 'subscribers_count', value: '15,400+' },
    { key: 'total_views', value: '6 Lakh+' },
    { key: 'mentored_count', value: '5,000+' },
    { key: 'years_experience', value: '5+ Years' },
    { key: 'youtube_channel_id', value: 'UCoUXa2TbTmeqAheipvbSoQg' },
    { key: 'youtube_url', value: 'https://www.youtube.com/@collegeinfo77' },
    { key: 'instagram_url', value: 'https://www.instagram.com/collegeinfo7/' },
    { key: 'facebook_url', value: 'https://www.facebook.com/collegeinfo77/' },
    { key: 'linkedin_url', value: 'https://www.linkedin.com/company/college-info7' },
  ];

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  const existingSocial = await prisma.socialHighlight.count();
  if (existingSocial === 0) {
    await prisma.socialHighlight.createMany({
      data: [
        {
          platform: 'INSTAGRAM',
          title: 'JEE Main 2027 NIT Cutoff & Safe Score Reel',
          subtitle: '@collegeinfo7 • Quick 60s Category Cutoff Breakdown',
          url: 'https://www.instagram.com/collegeinfo7/',
          metricLabel: 'Instagram Reel',
          sortOrder: 1,
        },
        {
          platform: 'INSTAGRAM',
          title: 'JoSAA Round-by-Round Freeze vs Float Rules',
          subtitle: '@collegeinfo7 • Avoid Losing Your Allotted Seat',
          url: 'https://www.instagram.com/collegeinfo7/',
          metricLabel: 'Trending Reel',
          sortOrder: 2,
        },
        {
          platform: 'LINKEDIN',
          title: '5+ Years Mentoring 5,000+ Students to Dream Colleges',
          subtitle: 'College Info • Data-Driven Counseling Insights & Campus Reviews',
          url: 'https://www.linkedin.com/company/college-info7',
          metricLabel: 'Company Update',
          sortOrder: 3,
        },
        {
          platform: 'LINKEDIN',
          title: 'AKTU, JAC Delhi & CSAB Placement ROI Report',
          subtitle: 'College Info • Branch vs Campus Analysis for Class 12 Students',
          url: 'https://www.linkedin.com/company/college-info7',
          metricLabel: 'Featured Post',
          sortOrder: 4,
        },
      ],
    });
  }

  const existingEnrollments = await prisma.enrollment.count();
  if (existingEnrollments === 0) {
    await prisma.enrollment.createMany({
      data: [
        {
          studentName: 'Aarav Sharma',
          email: 'aarav.sharma@example.com',
          phone: '9811223344',
          examRank: '28450',
          category: 'GENERAL',
          courseId: courseMap['josaa-csab-super-combo'],
          amountPaidInr: 1499,
          utrNumber: '435912847561',
          paymentStatus: 'VERIFIED',
          notes: 'Targeting NIT Kurukshetra / IIIT Pune CSE',
        },
        {
          studentName: 'Priya Verma',
          email: 'priya.v@example.com',
          phone: '9765432109',
          examRank: '64200',
          category: 'OBC-NCL',
          courseId: courseMap['aktu-uptac-choice-filling-pro'],
          amountPaidInr: 599,
          utrNumber: '435998120045',
          paymentStatus: 'PENDING',
          notes: 'UP Home State, wants IET Lucknow / KNIT',
        },
      ],
    });
  }

  const existingLeads = await prisma.lead.count();
  if (existingLeads === 0) {
    await prisma.lead.createMany({
      data: [
        {
          name: 'Rohan Gupta',
          phone: '9899001122',
          email: 'rohan.g@example.com',
          examRank: '42100',
          targetCounseling: 'JAC Delhi + IPU',
          message: 'Need help deciding between DTU Mech and MAIT CSE.',
          status: 'NEW',
        },
        {
          name: 'Sneha Patel',
          phone: '9123456780',
          email: 'sneha.p@example.com',
          examRank: '89500',
          targetCounseling: 'MPDTE',
          message: 'MP domicile, looking for SGSITS or IET DAVV.',
          status: 'CONTACTED',
        },
      ],
    });
  }

  console.log('Seeded College Info database successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
