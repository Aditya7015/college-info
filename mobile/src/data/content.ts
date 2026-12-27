import { ImageSourcePropType } from 'react-native';
import { Course } from '../lib/api';

export const LOGO_IMAGE: ImageSourcePropType = require('../../assets/icon.png');
export const SPLASH_IMAGE: ImageSourcePropType = require('../../assets/splash-icon.png');
export const BANNER_COUNSELING_VIBRANT: ImageSourcePropType = require('../../assets/images/banner-counseling-vibrant.jpg');
export const BANNER_PREDICTOR_VIBRANT: ImageSourcePropType = require('../../assets/images/banner-predictor-vibrant.jpg');
export const BANNER_MENTOR_VIBRANT: ImageSourcePropType = require('../../assets/images/banner-mentor-vibrant.jpg');

export interface CampusCard {
  name: string;
  short: string;
  tag: string;
  board: string;
  image: ImageSourcePropType;
}

export const CAMPUS_SPOTLIGHT: CampusCard[] = [
  {
    name: 'IIT Kharagpur',
    short: 'IIT KGP',
    tag: 'JoSAA IITs & NITs • Main Building',
    board: 'JoSAA Counseling',
    image: require('../../assets/images/iit-kgp.jpg'),
  },
  {
    name: 'IIT Bombay',
    short: 'IIT Bombay',
    tag: 'AIR Top 500 • Precision Choice Filling',
    board: 'JoSAA Round 1-6',
    image: require('../../assets/images/iit-bombay.jpg'),
  },
  {
    name: 'NIT Trichy',
    short: 'NIT Trichy',
    tag: '#1 NIT • Top Preference Lists',
    board: 'JoSAA + CSAB',
    image: require('../../assets/images/nit-trichy.jpg'),
  },
  {
    name: 'NIT Rourkela',
    short: 'NIT Rourkela',
    tag: 'Jubilee Hall • Special Rounds',
    board: 'JoSAA + CSAB',
    image: require('../../assets/images/nit-rourkela.jpg'),
  },
  {
    name: 'IIT Madras',
    short: 'IIT Madras',
    tag: 'NIRF #1 Engineering • Branch vs ROI',
    board: 'JoSAA Counseling',
    image: require('../../assets/images/iit-madras.jpg'),
  },
  {
    name: 'NSUT / DTU Delhi',
    short: 'NSUT / DTU',
    tag: '85% Delhi + Outside Quota',
    board: 'JAC Delhi & IPU',
    image: require('../../assets/images/nsut-delhi.jpg'),
  },
  {
    name: 'IIT Delhi',
    short: 'IIT Delhi',
    tag: 'Premier Research & Tech',
    board: 'JoSAA Counseling',
    image: require('../../assets/images/iit-delhi.jpg'),
  },
  {
    name: 'NIT Surathkal',
    short: 'NIT Surathkal',
    tag: 'Beachside NIT Powerhouse',
    board: 'JoSAA + CSAB',
    image: require('../../assets/images/nit-surathkal.jpg'),
  },
  {
    name: 'NIT Calicut',
    short: 'NIT Calicut',
    tag: 'Top Placements & Cutoff',
    board: 'JoSAA + CSAB',
    image: require('../../assets/images/nit-calicut.jpg'),
  },
  {
    name: 'NIT Jamshedpur',
    short: 'NIT Jamshedpur',
    tag: 'High CSAB ROI Pick',
    board: 'CSAB Special',
    image: require('../../assets/images/nit-jamshedpur.jpg'),
  },
];

export const LIVE_ALLOTMENTS = [
  {
    student: 'Aarav • CRL 18,420',
    college: 'NIT Trichy — Production',
    round: 'JoSAA Round 5',
    badge: 'Upgraded +14 Choices',
  },
  {
    student: 'Riya • CRL 36,900',
    college: 'DTU Delhi — Mechanical',
    round: 'JAC Delhi Round 4',
    badge: 'Delhi Quota Optimized',
  },
  {
    student: 'Kabir • CRL 62,150',
    college: 'IIIT Una — CSE',
    round: 'CSAB Special Round 2',
    badge: 'Vacant Seat Rescue',
  },
  {
    student: 'Ananya • CRL 74,800',
    college: 'IET Lucknow — ECE',
    round: 'AKTU UPTAC Round 3',
    badge: 'Smart Choice Locking',
  },
];

export const COUNSELING_HIGHLIGHTS = [
  { label: 'JoSAA 2026', detail: '6 Rounds + Mock Allotment', color: '#2563EB' },
  { label: 'CSAB Special', detail: 'Vacant NIT / IIIT Seat Rescue', color: '#0891B2' },
  { label: 'JAC Delhi', detail: 'DTU • NSUT • IIIT-D Quota Strategy', color: '#7C3AED' },
  { label: 'IPU GGSIPU', detail: 'USICT • MAIT Shift-1 vs Shift-2', color: '#059669' },
  { label: 'AKTU UPTAC', detail: 'IET Lucknow • KNIT • JSS Choice Lock', color: '#D97706' },
  { label: 'MPDTE', detail: 'SGSITS Indore • IET DAVV Cutoffs', color: '#E11D48' },
  { label: 'HSTES Haryana', detail: 'JC Bose YMCA Spot Rounds', color: '#2563EB' },
];

const SLUG_IMAGES: Record<string, ImageSourcePropType> = {
  'josaa-csab-super-combo': require('../../assets/images/iit-bombay.jpg'),
  'josaa-complete-counseling': require('../../assets/images/iit-kgp.jpg'),
  'csab-special-rounds-pack': require('../../assets/images/nit-trichy.jpg'),
  'jac-delhi-premium': require('../../assets/images/nsut-delhi.jpg'),
  'ipu-ggsipu-choice-filling': require('../../assets/images/iit-madras.jpg'),
  'aktu-uptac-choice-filling-pro': require('../../assets/images/nit-rourkela.jpg'),
  'jac-chandigarh-counseling': require('../../assets/images/nit-surathkal.jpg'),
  'mpdte-engineering-counseling': require('../../assets/images/nit-calicut.jpg'),
  'hstes-haryana-counseling': require('../../assets/images/nit-jamshedpur.jpg'),
};

export function getCourseCoverImage(course: Course): ImageSourcePropType {
  if (SLUG_IMAGES[course.slug]) {
    return SLUG_IMAGES[course.slug];
  }
  const slug = course.slug.toLowerCase();
  if (slug.includes('combo')) return CAMPUS_SPOTLIGHT[1].image;
  if (slug.includes('josaa')) return CAMPUS_SPOTLIGHT[0].image;
  if (slug.includes('csab')) return CAMPUS_SPOTLIGHT[2].image;
  if (slug.includes('delhi') || slug.includes('ipu')) return CAMPUS_SPOTLIGHT[5].image;
  return CAMPUS_SPOTLIGHT[course.sortOrder % CAMPUS_SPOTLIGHT.length].image;
}

export const BOARD_CHOICES = [
  { key: 'josaa', label: 'JoSAA (IIT / NIT / IIIT)', price: 999 },
  { key: 'csab', label: 'CSAB Special Rounds', price: 799 },
  { key: 'jac-delhi', label: 'JAC Delhi (DTU / NSUT)', price: 799 },
  { key: 'aktu', label: 'AKTU / UPTAC', price: 599 },
  { key: 'ipu', label: 'IPU (GGSIPU)', price: 599 },
  { key: 'jac-chandigarh', label: 'JAC Chandigarh', price: 499 },
  { key: 'mpdte', label: 'MPDTE', price: 499 },
  { key: 'hstes', label: 'HSTES Haryana', price: 499 },
];

export interface StudentReview {
  name: string;
  initials: string;
  city: string;
  college: string;
  board: string;
  text: string;
}

export const STUDENT_REVIEWS: StudentReview[] = [
  {
    name: 'Aarav Sharma',
    initials: 'AS',
    city: 'Jaipur',
    college: 'NIT Kurukshetra • ECE',
    board: 'JoSAA + CSAB',
    text: 'Was ready to freeze a lower branch in Round 3. Their float roadmap upgraded me by 14 preferences in CSAB.',
  },
  {
    name: 'Riya Malhotra',
    initials: 'RM',
    city: 'New Delhi',
    college: 'DTU • Mechanical',
    board: 'JAC Delhi',
    text: 'My parents were super stressed about Delhi quota rules. The priority PDF made choice locking effortless.',
  },
  {
    name: 'Harsh Vardhan',
    initials: 'HV',
    city: 'Lucknow',
    college: 'IET Lucknow • CSE',
    board: 'AKTU UPTAC',
    text: 'At 78k rank I thought CSE in a govt college was impossible. Smart round-wise locking got me IET!',
  },
  {
    name: 'Sneha Patel',
    initials: 'SP',
    city: 'Indore',
    college: 'SGSITS Indore • IT',
    board: 'MPDTE',
    text: 'Instant Razorpay checkout and their mentor verified every single document before choice locking.',
  },
  {
    name: 'Kabir Mehta',
    initials: 'KM',
    city: 'Chandigarh',
    college: 'IIIT Una • CSE',
    board: 'CSAB Special',
    text: 'Caught a vacant IIIT CSE seat in Special Round 2 without risking my earlier allotment.',
  },
  {
    name: 'Ananya Verma',
    initials: 'AV',
    city: 'Noida',
    college: 'USICT Dwarka • IT',
    board: 'IPU GGSIPU',
    text: 'Clear Shift-1 vs Shift-2 priority order saved me from picking the wrong campus during spot counseling.',
  },
];

export interface PredictionResult {
  board: string;
  target: string;
  chance: 'Safe' | 'Moderate' | 'Dream';
  confidence: number;
}

export function computeRankPredictions(
  rankInput: string,
  category: string,
  domicile: string,
): { effectiveRank: number; predictions: PredictionResult[] } {
  const parsed = Math.max(100, Number(rankInput.replace(/\D/g, '')) || 35000);
  const factor =
    category === 'OBC-NCL'
      ? 0.72
      : category === 'EWS'
      ? 0.85
      : category === 'SC'
      ? 0.35
      : category === 'ST'
      ? 0.25
      : 1;
  const effectiveRank = Math.round(parsed * factor);
  const list: PredictionResult[] = [];

  if (effectiveRank <= 22000) {
    list.push({
      board: 'JoSAA',
      target: 'Top NITs (Trichy / Surathkal / Warangal) Core & ECE',
      chance: 'Safe',
      confidence: 88,
    });
    list.push({
      board: 'JAC Delhi',
      target: 'DTU / NSUT CSE & Software Engineering',
      chance: domicile === 'Delhi' ? 'Safe' : 'Moderate',
      confidence: domicile === 'Delhi' ? 86 : 64,
    });
  } else if (effectiveRank <= 60000) {
    list.push({
      board: 'JoSAA + CSAB',
      target: 'Mid NITs (ECE/EE) & IIITs (CSE/IT) via Special Rounds',
      chance: 'Safe',
      confidence: 84,
    });
    list.push({
      board: 'JAC Delhi',
      target: 'DTU / NSUT / IIIT-D Spot & Upgradation Rounds',
      chance: domicile === 'Delhi' ? 'Safe' : 'Dream',
      confidence: domicile === 'Delhi' ? 80 : 42,
    });
  } else if (effectiveRank <= 140000) {
    list.push({
      board: 'CSAB Special',
      target: 'North-East NITs, IIITs & Top GFTIs (BIT Mesra / PEC)',
      chance: 'Moderate',
      confidence: 68,
    });
    list.push({
      board: domicile === 'UP' ? 'AKTU (UPTAC)' : 'IPU / MPDTE / HSTES',
      target:
        domicile === 'UP'
          ? 'IET Lucknow / KNIT / JSS Noida CSE-IT'
          : 'USICT / MAIT / SGSITS / YMCA Top Branches',
      chance: 'Safe',
      confidence: 89,
    });
  } else {
    list.push({
      board: 'AKTU / IPU / HSTES',
      target: 'Top State Govt & Private CSE/IT (Choice-Locking Critical)',
      chance: 'Safe',
      confidence: 82,
    });
    list.push({
      board: 'CSAB Spot',
      target: 'GFTIs & Emerging IIITs (Branch-Flexible Strategy)',
      chance: 'Dream',
      confidence: 45,
    });
  }

  list.push({
    board: 'State Backup',
    target:
      domicile === 'MP'
        ? 'MPDTE: SGSITS / IET DAVV / JEC'
        : domicile === 'Haryana'
        ? 'HSTES: JC Bose YMCA / DCRUST'
        : 'JAC Chandigarh / IPU Spot Round Backup',
    chance: effectiveRank <= 95000 ? 'Safe' : 'Moderate',
    confidence: effectiveRank <= 95000 ? 79 : 66,
  });

  return { effectiveRank, predictions: list };
}
