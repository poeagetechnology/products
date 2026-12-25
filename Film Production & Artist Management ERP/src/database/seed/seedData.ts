import { db, logActivity } from '@/database/db';
import { addDays, subDays, format } from 'date-fns';
import { generateArtistAvatar, generateFilmPoster, generateSceneIllustration } from '@/lib/utils';
import type {
  Branch,
  FilmProject,
  ProductionMilestone,
  Script,
  ScriptVersion,
  Scene,
  Character,
  Artist,
  CastingCall,
  CastingApplication,
  Audition,
  ArtistEngagement,
  CrewMember,
  CrewAssignment,
  ProductionTask,
  ShootDay,
  CallSheet,
  DailyProductionReport,
  Shot,
  StoryboardPanel,
  ContinuityRecord,
  LocationItem,
  LocationReservation,
  SetRecord,
  PropItem,
  CostumeItem,
  EquipmentItem,
  EquipmentReservation,
  LogisticsRecord,
  MediaAsset,
  PostTask,
  BudgetItem,
  ArtistFee,
  CrewPayment,
  Vendor,
  PurchaseOrder,
  Expense,
  PettyCashEntry,
  Invoice,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  NotificationItem,
  ActivityLog,
} from '@/database/schema';

const d = (offsetDays: number) => format(addDays(new Date(), offsetDays), 'yyyy-MM-dd');
const dt = (offsetDays: number) => subDays(new Date(), Math.max(0, -offsetDays)).toISOString();

const FIRST_NAMES = [
  'Karthik', 'Ananya', 'Vikram', 'Meera', 'Surya', 'Divya', 'Arjun', 'Priya', 'Rohan', 'Kavya',
  'Siddharth', 'Nandini', 'Pranav', 'Aishwarya', 'Harish', 'Shruthi', 'Deepak', 'Lavanya', 'Naveen', 'Revathi',
  'Gautam', 'Swathi', 'Ashwin', 'Janani', 'Bala', 'Keerthi', 'Manoj', 'Pavithra', 'Vasanth', 'Ramya',
  'Dinesh', 'Subhashini', 'Raghav', 'Nithya', 'Kiran', 'Vidya', 'Senthil', 'Malini', 'Prakash', 'Bhavani',
];
const LAST_NAMES = [
  'Sundaram', 'Nair', 'Krishnan', 'Subramanian', 'Menon', 'Rajan', 'Balaji', 'Venkatesh', 'Iyengar', 'Pillai',
  'Narayanan', 'Ganesan', 'Selvam', 'Baskaran', 'Raghavan', 'Chandran', 'Murugan', 'Natarajan', 'Shankar', 'Dev',
];
const CITIES = ['Chennai', 'Coimbatore', 'Erode', 'Madurai', 'Salem', 'Trichy', 'Bengaluru', 'Kochi'];
const LANGS = ['Tamil', 'English', 'Malayalam', 'Telugu', 'Kannada', 'Hindi'];

function pick<T>(arr: readonly T[], i: number): T {
  return arr[Math.abs(i) % arr.length];
}

function pad(n: number, len = 5): string {
  return String(n).padStart(len, '0');
}

export async function seedDatabase(force = false): Promise<boolean> {
  const existingCount = await db.projects.count();
  if (existingCount > 0 && !force) return false;

  if (force) {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
      }
    });
  }

  const yr = new Date().getFullYear();

  const branches: Branch[] = [
    { id: 'br-chn', code: 'CHN', name: 'Chennai Studio HQ', city: 'Chennai', state: 'Tamil Nadu', active: true },
    { id: 'br-cbe', code: 'CBE', name: 'Coimbatore Production Unit', city: 'Coimbatore', state: 'Tamil Nadu', active: true },
    { id: 'br-erd', code: 'ERD', name: 'Erode Casting & Logistics', city: 'Erode', state: 'Tamil Nadu', active: true },
  ];

  const projectSpecs: Array<{
    title: string; type: FilmProject['type']; genre: string; lang: string;
    status: FilmProject['status']; budget: number; accent: string; bg1: string; bg2: string; branch: string; dur: number;
  }> = [
    { title: 'Beyond the Last Frame', type: 'Feature Film', genre: 'Drama', lang: 'Tamil', status: 'Shooting', budget: 48000000, accent: '#D44B45', bg1: '#1E1518', bg2: '#101216', branch: 'br-chn', dur: 142 },
    { title: 'The Silent Horizon', type: 'Feature Film', genre: 'Mystery', lang: 'Tamil / English', status: 'Pre-production', budget: 36000000, accent: '#7CA7E8', bg1: '#141B26', bg2: '#0E1117', branch: 'br-chn', dur: 128 },
    { title: 'Namma Ooru Stories', type: 'Web Series', genre: 'Anthology Drama', lang: 'Tamil', status: 'Post-production', budget: 24000000, accent: '#C9A56A', bg1: '#231D14', bg2: '#101216', branch: 'br-cbe', dur: 270 },
    { title: 'Moments Between Us', type: 'Short Film', genre: 'Romance', lang: 'Tamil', status: 'Casting', budget: 3500000, accent: '#F17B80', bg1: '#26181C', bg2: '#101216', branch: 'br-chn', dur: 26 },
    { title: 'City of Tomorrow', type: 'Advertisement Film', genre: 'Commercial', lang: 'English / Tamil', status: 'Shooting', budget: 6200000, accent: '#59C599', bg1: '#13211D', bg2: '#101216', branch: 'br-chn', dur: 3 },
    { title: 'Echoes of Home', type: 'Feature Film', genre: 'Family Drama', lang: 'Tamil', status: 'Development', budget: 28000000, accent: '#E9BA66', bg1: '#251F15', bg2: '#101216', branch: 'br-erd', dur: 134 },
    { title: "The Artisan's Journey", type: 'Documentary', genre: 'Heritage', lang: 'Tamil / English', status: 'Post-production', budget: 8500000, accent: '#C9A56A', bg1: '#1F1B15', bg2: '#101216', branch: 'br-cbe', dur: 85 },
    { title: 'Monsoon Signal', type: 'Feature Film', genre: 'Thriller', lang: 'Tamil', status: 'Casting', budget: 32000000, accent: '#7CA7E8', bg1: '#151D29', bg2: '#101216', branch: 'br-chn', dur: 136 },
    { title: 'Kovai Midnight', type: 'Web Series', genre: 'Crime Mystery', lang: 'Tamil', status: 'Pre-production', budget: 19500000, accent: '#D44B45', bg1: '#221417', bg2: '#101216', branch: 'br-cbe', dur: 240 },
    { title: 'Rhythm of the Loom', type: 'Music Video', genre: 'Folk Fusion', lang: 'Tamil', status: 'Delivery Recorded', budget: 1800000, accent: '#E9BA66', bg1: '#241E14', bg2: '#101216', branch: 'br-erd', dur: 5 },
    { title: 'Paper Boats in May', type: 'Short Film', genre: 'Coming of Age', lang: 'Tamil', status: 'Completed', budget: 2200000, accent: '#59C599', bg1: '#14211E', bg2: '#101216', branch: 'br-chn', dur: 22 },
    { title: 'Harbour Lights', type: 'Feature Film', genre: 'Period Drama', lang: 'Tamil', status: 'Development', budget: 41000000, accent: '#C9A56A', bg1: '#201B16', bg2: '#101216', branch: 'br-chn', dur: 148 },
    { title: 'Spark Electric Launch', type: 'Corporate Film', genre: 'Brand Film', lang: 'English', status: 'Final Review', budget: 4400000, accent: '#7CA7E8', bg1: '#131C26', bg2: '#101216', branch: 'br-cbe', dur: 6 },
    { title: 'Letters from Yercaud', type: 'Short Film', genre: 'Drama', lang: 'Tamil / English', status: 'Shoot Preparation', budget: 3100000, accent: '#F17B80', bg1: '#25171A', bg2: '#101216', branch: 'br-erd', dur: 28 },
    { title: 'Glass Courtyard', type: 'Television Production', genre: 'Limited Series', lang: 'Tamil', status: 'Pre-production', budget: 21000000, accent: '#C9A56A', bg1: '#1E1B16', bg2: '#101216', branch: 'br-chn', dur: 300 },
    { title: 'Silver Canopy', type: 'Digital Content Production', genre: 'Docu-Series', lang: 'English', status: 'Completed', budget: 5600000, accent: '#59C599', bg1: '#14221E', bg2: '#101216', branch: 'br-cbe', dur: 90 },
  ];

  const projects: FilmProject[] = projectSpecs.map((p, idx) => ({
    id: `proj-${idx + 1}`,
    ref: `FILM-${yr}-${pad(idx + 1)}`,
    title: p.title,
    workingTitle: `${p.title} (Demo Working Title)`,
    type: p.type,
    genre: p.genre,
    language: p.lang,
    branchId: p.branch,
    posterUrl: generateFilmPoster(p.title, p.genre, p.accent, p.bg1, p.bg2),
    producer: `${pick(FIRST_NAMES, idx * 3)} ${pick(LAST_NAMES, idx + 2)}`,
    director: `${pick(FIRST_NAMES, idx * 5 + 1)} ${pick(LAST_NAMES, idx * 2)}`,
    productionManager: `${pick(FIRST_NAMES, idx * 7 + 2)} ${pick(LAST_NAMES, idx + 5)}`,
    estimatedDurationMin: p.dur,
    startDate: d(-90 + idx * 5),
    plannedShootStart: d(-25 + idx * 6),
    plannedShootEnd: d(15 + idx * 8),
    plannedDeliveryDate: d(65 + idx * 10),
    approvedBudget: p.budget,
    description: `Original fictional ${p.type.toLowerCase()} concept in the ${p.genre.toLowerCase()} genre managed end-to-end inside Poeage Film Production & Artist Management ERP.`,
    notes: 'Demonstration record created for commercial preview.',
    status: p.status,
    createdAt: dt(-90 + idx * 4),
    updatedAt: dt(-1),
  }));

  // Milestones
  const milestoneCats = ['Concept Development', 'Story Approval', 'Screenplay Draft', 'Budget Approval', 'Casting Preparation', 'Pre-production', 'Principal Photography', 'Editing', 'Final Review', 'Delivery'];
  const milestones: ProductionMilestone[] = [];
  for (let i = 0; i < 8; i++) {
    const p = projects[i];
    milestoneCats.slice(0, 6).forEach((cat, mIdx) => {
      const done = mIdx < (i % 4) + 2;
      milestones.push({
        id: `ms-${i + 1}-${mIdx + 1}`,
        projectId: p.id,
        category: cat,
        title: `${cat} — ${p.title}`,
        owner: mIdx % 2 === 0 ? p.director : p.producer,
        startDate: d(-60 + mIdx * 14),
        targetDate: d(-48 + mIdx * 14),
        dependsOnIds: mIdx > 0 ? [`ms-${i + 1}-${mIdx}`] : [],
        priority: mIdx < 2 ? 'High' : 'Medium',
        status: done ? 'Completed' : mIdx === (i % 4) + 2 ? 'In Progress' : 'Not Started',
      });
    });
  }

  // Locations (32)
  const locNames = [
    'Mylapore Courtyard House', 'Besant Nagar Seafront Promenade', 'Guindy Studio Stage A', 'Guindy Studio Stage B',
    'Coimbatore Heritage Mill', 'Race Course Bungalow', 'Erode Textile Loom Hall', 'Yercaud Mist Viewpoint',
    'Marina Lighthouse Plaza', 'T. Nagar Classic Bookshop', 'Avinashi Highway Diner', 'Adyar Banyan Park',
    'Valparai Tea Terrace', 'MRC Nagar Glass Office', 'Periyar Riverbank Set', 'Kodambakkam Soundstage C',
    'Ooty Pine Cottage', 'Egmore Railway Platform Set', 'Kanchipuram Silk Weaving Court', 'Mahabalipuram Coastal Road',
    'Velachery Loft Apartment', 'Alwarpet Art Gallery', 'Nungambakkam Jazz Cafe', 'RS Puram Bakery',
    'Pollachi Coconut Grove', 'Bhavani Canal Bridge', 'Kilpauk Hospital Corridor Set', 'Anna Salai Rooftop',
    'Thoraipakkam Tech Atrium', 'Chola Heritage Verandah', 'Puducherry Promenade Set', 'Siruvani Forest Edge',
  ];
  const locCats = ['Film Studio', 'Residential Interior', 'Office Interior', 'Outdoor Location', 'Heritage-style Location', 'Urban Street Set', 'Village Set', 'Landscape Location'];
  const locations: LocationItem[] = locNames.map((name, idx) => ({
    id: `loc-${idx + 1}`,
    code: `LOC-${pad(idx + 1, 3)}`,
    name,
    category: pick(locCats, idx),
    city: idx % 3 === 0 ? 'Chennai' : idx % 3 === 1 ? 'Coimbatore' : 'Erode',
    description: `Fictional ${pick(locCats, idx).toLowerCase()} reference for demonstration shooting schedules.`,
    imageUrl: generateSceneIllustration(name.slice(0, 22), pick(locCats, idx), idx % 2 === 0 ? '#C9A56A' : '#7CA7E8'),
    dailyCost: 45000 + (idx % 6) * 25000,
    contactName: `${pick(FIRST_NAMES, idx + 4)} ${pick(LAST_NAMES, idx + 7)}`,
    maskedPhone: `+91 98XXX XX${pad(idx + 10, 3)}`,
    facilities: ['Power Backup Placeholder', 'Green Room Area', 'Parking Bay', 'Unit Restroom'],
    restrictions: 'Demonstration location record — fictional permission placeholder only.',
    availability: idx % 5 === 0 ? 'Reserved' : 'Available',
  }));

  // Artists (160 fictional adult profiles)
  const artistCats: Artist['category'][] = ['Actor', 'Actress', 'Supporting Artist', 'Character Artist', 'Background Artist', 'Theatre Artist', 'Voice Artist', 'Dancer', 'Model', 'Anchor', 'Performer'];
  const skillPool = ['Tamil Dialogue', 'Stage Theatre', 'Classical Dance', 'Voice Modulation', 'Contemporary Dance', 'Improvisation', 'Storytelling', 'Musical Timing', 'Comedy Timing', 'Multi-lingual'];
  const artists: Artist[] = Array.from({ length: 160 }, (_, idx) => {
    const name = `${pick(FIRST_NAMES, idx)} ${pick(LAST_NAMES, Math.floor(idx / 2) + idx)}`;
    return {
      id: `art-${idx + 1}`,
      ref: `ART-${pad(idx + 1, 6)}`,
      name,
      category: pick(artistCats, idx),
      skills: [pick(skillPool, idx), pick(skillPool, idx + 3), pick(skillPool, idx + 6)],
      playingAgeRange: `${22 + (idx % 20)}–${28 + (idx % 20)}`,
      city: pick(CITIES, idx),
      languages: [pick(LANGS, idx % 3), pick(LANGS, (idx + 1) % 4)],
      experience: `${2 + (idx % 12)} years fictional stage/screen experience`,
      bio: `Fictional adult artist profile (${pick(artistCats, idx)}) created for Poeage Film ERP demonstration workflows.`,
      training: idx % 2 === 0 ? 'Fictional Theatre Workshop — Chennai' : 'Fictional Performing Arts Conservatory',
      maskedPhone: `+91 97XXX XX${pad(idx + 100, 3)}`,
      email: `artist.${idx + 1}@example.com`,
      avatarUrl: generateArtistAvatar(name, idx),
      portfolioUrls: [generateSceneIllustration(name.split(' ')[0], pick(artistCats, idx), '#D44B45')],
      showreelTitle: `Sample Showreel — ${name} (Demo)`,
      dailyRate: 15000 + (idx % 8) * 10000,
      availability: idx % 7 === 0 ? 'Booked' : idx % 4 === 0 ? 'Partially Booked' : 'Available',
      unavailableDates: idx % 5 === 0 ? [d(2), d(3)] : [],
      createdAt: dt(-120 + (idx % 90)),
    };
  });

  // Characters (72)
  const charCats: Character['category'][] = ['Lead Role', 'Supporting Role', 'Character Role', 'Guest Appearance', 'Voice Role', 'Dancer', 'Background Artist'];
  const charFirst = ['Arvind', 'Nila', 'Raghav', 'Thara', 'Senthil', 'Maya', 'Dev', 'Kalyani', 'Vetri', 'Sahana', 'Rishi', 'Oviya', 'Giri', 'Shalini'];
  const characters: Character[] = [];
  for (let i = 0; i < 12; i++) {
    for (let c = 0; c < 6; c++) {
      const idx = i * 6 + c;
      characters.push({
        id: `char-${idx + 1}`,
        ref: `CHAR-${pad(idx + 1)}`,
        projectId: projects[i].id,
        name: `${pick(charFirst, idx)} ${pick(LAST_NAMES, idx + 3)}`,
        category: c === 0 ? 'Lead Role' : c === 1 ? 'Lead Role' : pick(charCats, c + 1),
        description: `Original fictional character in "${projects[i].title}" requiring nuanced emotional delivery.`,
        playingAgeRange: `${24 + (idx % 18)}–${30 + (idx % 18)}`,
        performanceRequirements: 'Strong dialogue clarity, ensemble timing, and scene continuity.',
        languages: ['Tamil', c % 2 === 0 ? 'English' : 'Malayalam'],
        dialogueNotes: 'Original fictional dialogue sides prepared for demo auditions.',
        estimatedSceneCount: 8 + (idx % 16),
        auditionRequired: c < 4,
        assignedArtistId: c < 3 ? artists[idx % artists.length].id : undefined,
      });
    }
  }

  // Scripts & Script Versions
  const scripts: Script[] = [];
  const scriptVersions: ScriptVersion[] = [];
  for (let i = 0; i < 10; i++) {
    const p = projects[i];
    const sid = `scr-${i + 1}`;
    scripts.push({
      id: sid,
      ref: `SCR-${yr}-${pad(i + 1)}`,
      projectId: p.id,
      title: `${p.title} — Screenplay`,
      writer: `${pick(FIRST_NAMES, i + 8)} ${pick(LAST_NAMES, i + 4)}`,
      language: p.language,
      currentVersion: 2,
      revisionLabel: 'Rev 2 — Demo Breakdown',
      status: i < 4 ? 'Approved for Demo Breakdown' : 'Revised Draft',
      createdAt: dt(-75 + i * 3),
      updatedAt: dt(-10 + i),
    });
    const elements = [
      { id: `${sid}-e1`, type: 'scene_heading' as const, text: '1. INT. MYLAPORE COURTYARD HOUSE - MORNING', sceneNumber: '1' },
      { id: `${sid}-e2`, type: 'action' as const, text: 'Soft morning sunlight falls across aged red-oxide tiles. A brass lamp flickers gently near the carved pillar.' },
      { id: `${sid}-e3`, type: 'character' as const, text: characters[i * 6]?.name.toUpperCase() || 'ARVIND' },
      { id: `${sid}-e4`, type: 'parenthetical' as const, text: '(quietly, looking at the old photograph)' },
      { id: `${sid}-e5`, type: 'dialogue' as const, text: 'Every frame remembers what the city tried to forget. We just have to finish the last reel.' },
      { id: `${sid}-e6`, type: 'transition' as const, text: 'CUT TO:' },
      { id: `${sid}-e7`, type: 'scene_heading' as const, text: '2. EXT. BESANT NAGAR SEAFRONT - DUSK', sceneNumber: '2' },
      { id: `${sid}-e8`, type: 'action' as const, text: 'Wind catches the edge of a folded script notebook. Distant waves meet the horizon in warm amber light.' },
    ];
    scriptVersions.push(
      { id: `${sid}-v1`, scriptId: sid, projectId: p.id, versionNumber: 1, label: 'First Draft', author: scripts[i].writer, elements: elements.slice(0, 5), changeSummary: 'Initial original fictional scene draft.', approved: false, createdAt: dt(-60 + i) },
      { id: `${sid}-v2`, scriptId: sid, projectId: p.id, versionNumber: 2, label: 'Revised Demo Draft', author: scripts[i].writer, elements, changeSummary: 'Added dusk coastal scene and refined dialogue rhythm.', approved: i < 4, createdAt: dt(-14 + i) }
    );
  }

  // Scenes (160)
  const scenes: Scene[] = [];
  const sceneStatuses: Scene['status'][] = ['Not Scheduled', 'Breakdown Completed', 'Scheduled', 'Shooting Recorded', 'Completed', 'Partially Recorded'];
  for (let i = 0; i < 10; i++) {
    const p = projects[i];
    const pChars = characters.filter((ch) => ch.projectId === p.id);
    for (let s = 0; s < 16; s++) {
      const idx = i * 16 + s;
      const loc = locations[(idx * 3) % locations.length];
      scenes.push({
        id: `scn-${idx + 1}`,
        projectId: p.id,
        scriptVersionId: `scr-${i + 1}-v2`,
        sceneNumber: `${s + 1}`,
        heading: `${s % 2 === 0 ? 'INT' : 'EXT'}. ${loc.name.toUpperCase()} - ${s % 3 === 0 ? 'NIGHT' : 'DAY'}`,
        description: `Original fictional scene ${s + 1} focusing on narrative transition and character dynamics.`,
        intExt: s % 2 === 0 ? 'INT' : 'EXT',
        dayNight: s % 3 === 0 ? 'NIGHT' : s % 5 === 0 ? 'DUSK' : 'DAY',
        storyLocation: loc.name,
        shootingLocationId: loc.id,
        pageCountEighths: 4 + (idx % 16),
        characterIds: pChars.slice(0, 1 + (s % 3)).map((c) => c.id),
        backgroundArtistCount: s % 4 === 0 ? 12 : 0,
        propNames: ['Vintage Notebook', 'Ceramic Cup', 'Script Folder'].slice(0, 1 + (s % 3)),
        costumeRefs: [`LOOK-${p.ref.slice(-3)}-${s + 1}`],
        makeupRefs: ['Natural Day Look'],
        setRequirements: 'Standard practical dressing',
        equipmentNotes: 'Cinema Camera A + Prime Lens Kit',
        estimatedMinutes: 45 + (s % 4) * 30,
        status: pick(sceneStatuses, idx),
      });
    }
  }

  // Crew Members (85)
  const departments = ['Direction', 'Production Management', 'Camera', 'Lighting', 'Sound', 'Art Direction', 'Costume', 'Makeup', 'Editing', 'VFX', 'Music', 'Colour Grading', 'Administration', 'Finance'];
  const deptRoles: Record<string, string[]> = {
    Direction: ['Associate Director', 'Assistant Director', 'Script Supervisor'],
    'Production Management': ['Production Manager', 'Production Coordinator', 'Unit Assistant'],
    Camera: ['Cinematographer', 'Camera Assistant', 'Focus Puller'],
    Lighting: ['Lighting Technician', 'Gaffer'],
    Sound: ['Sound Recordist', 'Boom Operator'],
    'Art Direction': ['Art Director', 'Set Coordinator'],
    Costume: ['Costume Designer', 'Wardrobe Assistant'],
    Makeup: ['Makeup Artist', 'Hair Stylist'],
    Editing: ['Film Editor', 'Assistant Editor'],
    VFX: ['VFX Artist', 'Compositor'],
    Music: ['Music Coordinator', 'Score Assistant'],
    'Colour Grading': ['Colourist'],
    Administration: ['Office Coordinator'],
    Finance: ['Production Accountant'],
  };
  const crew: CrewMember[] = Array.from({ length: 85 }, (_, idx) => {
    const dept = pick(departments, idx);
    const roles = deptRoles[dept] || ['Specialist'];
    return {
      id: `crew-${idx + 1}`,
      ref: `CREW-${pad(idx + 1)}`,
      name: `${pick(FIRST_NAMES, idx + 11)} ${pick(LAST_NAMES, idx + 5)}`,
      department: dept,
      role: pick(roles, idx),
      skills: [dept, 'Studio Workflow', 'Scheduling'],
      experience: `${3 + (idx % 14)} years fictional experience`,
      branchId: pick(branches, idx).id,
      availability: idx % 6 === 0 ? 'Assigned' : 'Available',
      employmentType: idx % 3 === 0 ? 'Full-Time' : 'Freelance',
      dailyRate: 6000 + (idx % 7) * 3500,
      maskedPhone: `+91 96XXX XX${pad(idx + 200, 3)}`,
      email: `crew.${idx + 1}@example.com`,
    };
  });

  // Casting Calls (40)
  const castingCalls: CastingCall[] = Array.from({ length: 40 }, (_, idx) => {
    const ch = characters[idx % characters.length];
    return {
      id: `cc-${idx + 1}`,
      ref: `CAST-${yr}-${pad(idx + 1)}`,
      projectId: ch.projectId,
      characterId: ch.id,
      roleCategory: ch.category,
      requirements: ch.performanceRequirements,
      languages: ch.languages,
      auditionStartDate: d(2 + (idx % 10)),
      auditionEndDate: d(8 + (idx % 12)),
      applicationDeadline: d(6 + (idx % 10)),
      expectedShootWindow: `${d(20)} to ${d(35)}`,
      feeAmount: 80000 + (idx % 6) * 45000,
      locationPlaceholder: `${pick(branches, idx).name} — Studio Hall B`,
      castingDirector: `${pick(FIRST_NAMES, idx + 2)} ${pick(LAST_NAMES, idx + 9)}`,
      instructions: 'Internal demonstration casting call workflow only. No external applications.',
      status: idx < 18 ? 'Open — Demo' : idx < 28 ? 'Auditions Scheduled' : idx < 34 ? 'Applications Under Review' : 'Filled',
      createdAt: dt(-20 + (idx % 15)),
    };
  });

  // Casting Applications (210)
  const pipeStages: CastingApplication['stage'][] = ['Received', 'Under Review', 'Audition Requested — Demo', 'Audition Scheduled', 'Audition Completed', 'Shortlisted', 'Final Review', 'Selected — Demo', 'Reserve', 'Not Selected'];
  const applications: CastingApplication[] = [];
  const usedPairs = new Set<string>();
  let appIdx = 0;
  for (let i = 0; i < 240 && appIdx < 210; i++) {
    const cc = castingCalls[i % castingCalls.length];
    const art = artists[(i * 7 + Math.floor(i / 40)) % artists.length];
    const pairKey = `${cc.characterId}-${art.id}`;
    if (usedPairs.has(pairKey)) continue;
    usedPairs.add(pairKey);
    appIdx++;
    const stage = pick(pipeStages, appIdx);
    applications.push({
      id: `app-${appIdx}`,
      ref: `APP-${yr}-${pad(appIdx)}`,
      castingCallId: cc.id,
      projectId: cc.projectId,
      characterId: cc.characterId,
      artistId: art.id,
      appliedDate: d(-14 + (appIdx % 12)),
      portfolioStatus: appIdx % 3 === 0 ? 'Complete' : 'Sample Attached',
      showreelRef: art.showreelTitle,
      skillSummary: art.skills.join(', '),
      availabilityNote: 'Confirmed for demo window',
      reviewer: cc.castingDirector,
      stage,
      history: [{ date: d(-14 + (appIdx % 12)), stage, note: 'Initial demo record stage' }],
    });
  }

  // Auditions (110)
  const audStatuses: Audition['status'][] = ['Scheduled', 'Checked In', 'Recorded Complete', 'Review Pending', 'Reviewed', 'Shortlisted'];
  const auditions: Audition[] = applications.slice(0, 110).map((app, idx) => ({
    id: `aud-${idx + 1}`,
    ref: `AUD-${yr}-${pad(idx + 1)}`,
    projectId: app.projectId,
    characterId: app.characterId,
    applicationId: app.id,
    artistId: app.artistId,
    date: d(-5 + (idx % 18)),
    startTime: `${9 + (idx % 8)}:${idx % 2 === 0 ? '00' : '30'}`,
    durationMinutes: 20 + (idx % 3) * 10,
    modeOrLocation: idx % 3 === 0 ? 'Chennai Studio Room 2' : idx % 3 === 1 ? 'Coimbatore Studio Room 1' : 'Recorded Sample Preview',
    reviewer: app.reviewer || 'Casting Director',
    materialRef: `SIDES-${pad((idx % 20) + 1, 3)}`,
    status: pick(audStatuses, idx),
    dialogueNote: idx % 2 === 0 ? 'Clear pacing and crisp articulation.' : undefined,
    interpretationNote: idx % 2 === 0 ? 'Thoughtful character framing.' : undefined,
    reviewerComment: idx % 2 === 0 ? 'Strong ensemble suitability — manual reviewer note.' : undefined,
    rating: idx % 2 === 0 ? 3 + (idx % 3) : undefined,
  }));

  // Artist Engagements (60)
  const engagements: ArtistEngagement[] = characters.slice(0, 60).map((ch, idx) => {
    const art = artists[idx % artists.length];
    const days = 4 + (idx % 10);
    const rate = art.dailyRate;
    return {
      id: `eng-${idx + 1}`,
      ref: `ENG-${yr}-${pad(idx + 1)}`,
      projectId: ch.projectId,
      characterId: ch.id,
      artistId: art.id,
      startDate: d(-10 + (idx % 15)),
      endDate: d(15 + (idx % 25)),
      plannedShootDays: days,
      actualShootDays: idx < 25 ? Math.max(1, days - 2) : 0,
      feeModel: idx % 2 === 0 ? 'Per Shoot-Day Fee' : 'Fixed Project Fee',
      agreedRate: rate,
      totalAgreedFee: rate * days,
      coordinator: `${pick(FIRST_NAMES, idx + 4)} ${pick(LAST_NAMES, idx + 1)}`,
      status: idx < 25 ? 'Active' : idx < 45 ? 'Engagement Recorded' : 'Selected — Demo',
      notes: 'Fictional engagement summary only — not a legal contract.',
    };
  });

  // Equipment (80)
  const eqCats = ['Cinema Cameras', 'Lenses', 'Lighting Equipment', 'Tripods', 'Gimbals', 'Microphones', 'Audio Recorders', 'Monitors', 'Batteries', 'Memory Cards', 'Editing Workstations'];
  const eqStatuses: EquipmentItem['status'][] = ['Available', 'Reserved', 'Issued', 'In Use', 'Under Maintenance'];
  const equipment: EquipmentItem[] = Array.from({ length: 80 }, (_, idx) => {
    const cat = pick(eqCats, idx);
    return {
      id: `eqp-${idx + 1}`,
      ref: `EQP-${pad(idx + 1)}`,
      name: `${cat.replace(/s$/, '')} Unit ${idx + 1}`,
      category: cat,
      manufacturer: pick(['Aurelia Cine', 'Vortex Optics', 'LumenPro', 'SonicGrid', 'FrameCore'], idx),
      model: `Series-${2020 + (idx % 6)}X`,
      serialRef: `SN-DEMO-${10000 + idx}`,
      ownership: idx % 3 === 0 ? 'Rented' : 'Owned',
      purchaseCost: 120000 + (idx % 8) * 65000,
      dailyRentalCost: 4500 + (idx % 6) * 3500,
      branchId: pick(branches, idx).id,
      storageLocation: `${pick(branches, idx).code} Vault ${1 + (idx % 4)}`,
      lastMaintenanceDate: d(-25 - (idx % 40)),
      condition: idx % 9 === 0 ? 'Scheduled check due' : 'Good — Demo Record',
      status: pick(eqStatuses, idx),
    };
  });

  // Shoot Days (64)
  const shootDays: ShootDay[] = [];
  for (let i = 0; i < 8; i++) {
    const p = projects[i];
    const pScenes = scenes.filter((s) => s.projectId === p.id);
    const pArtists = engagements.filter((e) => e.projectId === p.id).map((e) => e.artistId);
    for (let sd = 0; sd < 8; sd++) {
      const idx = i * 8 + sd;
      shootDays.push({
        id: `sd-${idx + 1}`,
        ref: `SHOOT-${yr}-${pad(idx + 1)}`,
        projectId: p.id,
        dayNumber: sd + 1,
        date: d(-6 + sd * 2 + (i % 3)),
        locationId: locations[(idx * 2) % locations.length].id,
        callTime: '06:30',
        wrapTime: '18:30',
        sceneIds: pScenes.slice(sd * 2, sd * 2 + 2).map((s) => s.id),
        artistIds: pArtists.slice(0, 3),
        departments: ['Direction', 'Camera', 'Lighting', 'Sound', 'Art Direction', 'Costume'],
        productionManager: p.productionManager,
        transportNote: 'Unit Tempo Traveller + Cast Van — Demo',
        cateringCount: 45 + (idx % 20),
        status: sd < 3 ? 'Completed' : sd === 3 ? 'Call Sheet Prepared' : 'Planned',
      });
    }
  }

  // Call Sheets (32)
  const callSheets: CallSheet[] = shootDays.slice(0, 32).map((sd, idx) => ({
    id: `cs-${idx + 1}`,
    ref: `CS-${yr}-${pad(idx + 1)}`,
    projectId: sd.projectId,
    shootDayId: sd.id,
    revision: 1,
    date: sd.date,
    generalCallTime: sd.callTime,
    wrapTime: sd.wrapTime,
    locationName: locations.find((l) => l.id === sd.locationId)?.name || 'Studio Stage A',
    instructions: 'All departments report 30 mins prior to general call. Demonstration call sheet only.',
    emergencyPlaceholder: 'Production Office Desk Placeholder: +91 44-XXX-XXXX (Demo)',
    status: idx < 16 ? 'Distribution Recorded — Demo' : idx < 24 ? 'Approved' : 'Draft',
    createdAt: dt(-5 + (idx % 5)),
    updatedAt: dt(-1),
  }));

  // Daily Production Reports (24)
  const dailyReports: DailyProductionReport[] = shootDays.slice(0, 24).map((sd, idx) => ({
    id: `dpr-${idx + 1}`,
    ref: `DPR-${yr}-${pad(idx + 1)}`,
    projectId: sd.projectId,
    shootDayId: sd.id,
    date: sd.date,
    plannedStart: sd.callTime,
    actualStart: idx % 3 === 0 ? '06:50' : '06:30',
    plannedWrap: sd.wrapTime,
    actualWrap: idx % 4 === 0 ? '19:15' : '18:25',
    scheduledSceneIds: sd.sceneIds,
    completedSceneIds: sd.sceneIds.slice(0, idx % 3 === 0 ? 1 : 2),
    partialSceneIds: idx % 3 === 0 ? sd.sceneIds.slice(1) : [],
    rescheduledSceneIds: [],
    castAttendanceCount: sd.artistIds.length,
    crewAttendanceCount: 38 + (idx % 12),
    delayMinutes: idx % 3 === 0 ? 20 : 0,
    delayReason: idx % 3 === 0 ? 'Light cloud cover adjustment — demo note' : undefined,
    recordedExpenseAmount: 145000 + (idx % 5) * 35000,
    remarks: 'Smooth demonstration shooting day progression.',
    revision: 1,
    createdAt: dt(-3 + (idx % 3)),
  }));

  // Shots & Storyboards
  const shots: Shot[] = scenes.slice(0, 24).flatMap((scn, idx) => [
    { id: `shot-${idx}-1`, projectId: scn.projectId, sceneId: scn.id, shotNumber: `${scn.sceneNumber}A`, description: 'Establishing wide frame', framing: 'Wide', angle: 'Eye Level', movement: 'Static', estimatedMinutes: 15, cameraTeam: 'Camera Unit A', status: idx < 10 ? 'Recorded' : 'Planned' },
    { id: `shot-${idx}-2`, projectId: scn.projectId, sceneId: scn.id, shotNumber: `${scn.sceneNumber}B`, description: 'Dialogue medium close-up', framing: 'MCU', angle: 'Over Shoulder', movement: 'Slow Push', estimatedMinutes: 20, cameraTeam: 'Camera Unit A', status: idx < 8 ? 'Recorded' : 'Planned' },
  ]);
  const storyboards: StoryboardPanel[] = scenes.slice(0, 12).map((scn, idx) => ({
    id: `sb-${idx + 1}`,
    projectId: scn.projectId,
    sceneId: scn.id,
    shotId: `shot-${idx}-1`,
    order: idx + 1,
    caption: `Scene ${scn.sceneNumber}: ${scn.storyLocation}`,
    imageUrl: generateSceneIllustration(`SCENE ${scn.sceneNumber}`, `${scn.intExt}. ${scn.dayNight}`, '#C9A56A'),
    notes: 'Original fictional storyboard sketch placeholder.',
  }));

  const continuity: ContinuityRecord[] = scenes.slice(0, 12).map((scn, idx) => ({
    id: `cont-${idx + 1}`,
    projectId: scn.projectId,
    sceneId: scn.id,
    shootDayId: shootDays[idx]?.id,
    takeRef: `TK-${idx + 1}C`,
    characterNote: 'Consistent wardrobe collar & prop hand placement',
    costumeRef: scn.costumeRefs[0] || 'LOOK-001',
    propRef: scn.propNames[0] || 'Notebook',
    setRef: scn.storyLocation,
    notes: 'Matched lighting warmth across reverse angles.',
    status: idx % 4 === 0 ? 'Additional Coverage' : 'Completed',
    recordedBy: 'Script Supervisor — Demo',
    date: d(-4 + idx),
  }));

  // Crew Assignments (150)
  const crewAssignments: CrewAssignment[] = Array.from({ length: 120 }, (_, idx) => {
    const cm = crew[idx % crew.length];
    const p = projects[idx % 8];
    return {
      id: `ca-${idx + 1}`,
      projectId: p.id,
      shootDayId: shootDays[idx % shootDays.length].id,
      crewMemberId: cm.id,
      department: cm.department,
      responsibility: `${cm.role} duties for ${p.title}`,
      startDate: d(-8 + (idx % 14)),
      endDate: d(10 + (idx % 20)),
      agreedFee: cm.dailyRate * 5,
      reportingManager: p.productionManager,
      status: idx % 3 === 0 ? 'Confirmed' : 'Active',
    };
  });

  // Pre-production Tasks
  const tasks: ProductionTask[] = [];
  const taskCats = ['Script Review', 'Scene Breakdown', 'Casting', 'Crew', 'Location Coordination', 'Costumes', 'Equipment', 'Budget'];
  for (let i = 0; i < 6; i++) {
    const p = projects[i];
    taskCats.forEach((cat, tIdx) => {
      tasks.push({
        id: `task-${i}-${tIdx}`,
        projectId: p.id,
        department: cat,
        category: cat,
        title: `Complete ${cat.toLowerCase()} for ${p.title}`,
        assignee: pick(crew, i * 4 + tIdx).name,
        startDate: d(-15 + tIdx * 2),
        dueDate: d(2 + tIdx * 3),
        priority: tIdx < 3 ? 'High' : 'Medium',
        status: tIdx < 3 ? 'Completed' : tIdx === 3 ? 'In Progress' : 'Assigned',
      });
    });
  }

  // Location Reservations, Sets, Props, Costumes, Equipment Reservations, Logistics
  const locationReservations: LocationReservation[] = shootDays.slice(0, 28).map((sd, idx) => ({
    id: `lr-${idx + 1}`,
    projectId: sd.projectId,
    shootDayId: sd.id,
    locationId: sd.locationId,
    date: sd.date,
    startTime: '06:00',
    endTime: '20:00',
    rentalCost: locations.find((l) => l.id === sd.locationId)?.dailyCost || 65000,
    deposit: 20000,
    permissionRef: `DEMO-PERM-${pad(idx + 1, 4)}`,
    status: idx < 16 ? 'Confirmed — Demo' : 'Tentative',
  }));

  const sets: SetRecord[] = projects.slice(0, 6).map((p, idx) => ({
    id: `set-${idx + 1}`,
    projectId: p.id,
    title: `${p.title} Main Interior Set`,
    locationId: locations[idx].id,
    designDesc: 'Modular courtyard interior designed for multi-angle dialogue scenes.',
    artDirector: crew.find((c) => c.department === 'Art Direction')?.name || 'Art Director',
    vendorName: `Kala Set Studio — Demo`,
    estimatedCost: 450000 + idx * 120000,
    actualCost: 390000 + idx * 95000,
    status: idx < 2 ? 'Completed' : idx < 4 ? 'Setup Recorded' : 'Approved — Demo',
  }));

  const propCats = ['Furniture', 'Decorative Items', 'Household Objects', 'Office Items', 'Costume Accessories', 'Handheld Performance Props'];
  const props: PropItem[] = Array.from({ length: 48 }, (_, idx) => ({
    id: `prop-${idx + 1}`,
    code: `PRP-${pad(idx + 1, 4)}`,
    name: `${pick(['Brass Lamp', 'Vintage Clock', 'Leather Satchel', 'Teak Chair', 'Film Notebook', 'Glass Vase', 'Ceramic Tea Set', 'Wooden Desk'], idx)} #${idx + 1}`,
    category: pick(propCats, idx),
    ownership: idx % 2 === 0 ? 'Owned' : 'Rented',
    availableQty: 2 + (idx % 6),
    reservedQty: idx % 3,
    dailyRentalCost: 500 + (idx % 5) * 400,
    storageLocation: 'Art Warehouse Chennai',
    condition: 'Good — Demo',
    department: 'Art Direction',
  }));

  const costumes: CostumeItem[] = Array.from({ length: 48 }, (_, idx) => {
    const ch = characters[idx % characters.length];
    return {
      id: `cost-${idx + 1}`,
      code: `CST-${pad(idx + 1, 4)}`,
      projectId: ch.projectId,
      characterId: ch.id,
      artistId: ch.assignedArtistId,
      description: `Look ${(idx % 4) + 1} — ${pick(['Traditional Silk Ensemble', 'Casual Linen Shirt', 'Contemporary Formal Suit', 'Evening Heritage Saree', 'Raincoat & Scarf'], idx)}`,
      sizeLabel: pick(['S', 'M', 'L', 'XL'], idx),
      coordinator: 'Costume Coordinator — Demo',
      cost: 8500 + (idx % 6) * 3200,
      status: pick(['Concept', 'Fitting', 'Ready', 'Issued', 'Returned'] as const, idx),
    };
  });

  const equipmentReservations: EquipmentReservation[] = Array.from({ length: 36 }, (_, idx) => {
    const sd = shootDays[idx % shootDays.length];
    const eq = equipment[idx % equipment.length];
    return {
      id: `eqr-${idx + 1}`,
      projectId: sd.projectId,
      shootDayId: sd.id,
      equipmentId: eq.id,
      quantity: 1,
      department: 'Camera',
      assignedTo: crew[idx % crew.length].name,
      startDate: sd.date,
      endDate: addDays(new Date(sd.date), 1).toISOString().slice(0, 10),
      status: idx < 12 ? 'Issued' : idx < 22 ? 'Reserved' : idx < 30 ? 'Returned' : 'Overdue',
    };
  });

  const logistics: LogisticsRecord[] = [
    ...shootDays.slice(0, 12).map((sd, idx) => ({
      id: `log-tr-${idx + 1}`,
      type: 'transport' as const,
      projectId: sd.projectId,
      shootDayId: sd.id,
      title: `Unit Transport — Day ${sd.dayNumber}`,
      vendorName: 'Southern Mobility Fleet — Demo',
      date: sd.date,
      headcount: 14 + (idx % 12),
      cost: 18500 + (idx % 4) * 4500,
      details: 'Cast sedan + crew tempo traveller pickup schedule placeholder.',
      status: idx < 6 ? 'Completed' as const : 'Confirmed — Demo' as const,
    })),
    ...projects.slice(0, 6).map((p, idx) => ({
      id: `log-ac-${idx + 1}`,
      type: 'accommodation' as const,
      projectId: p.id,
      title: `Crew & Cast Stay — ${p.title}`,
      vendorName: 'Deccan Suites Residency — Demo',
      date: d(idx * 2),
      endDate: d(idx * 2 + 5),
      headcount: 18 + idx * 2,
      cost: 95000 + idx * 25000,
      details: '10 rooms demo block reservation.',
      status: 'Confirmed — Demo' as const,
    })),
    ...shootDays.slice(0, 10).map((sd, idx) => ({
      id: `log-ct-${idx + 1}`,
      type: 'catering' as const,
      projectId: sd.projectId,
      shootDayId: sd.id,
      title: `Breakfast & Lunch Unit Meals — Day ${sd.dayNumber}`,
      vendorName: 'Madras Unit Kitchen — Demo',
      date: sd.date,
      headcount: sd.cateringCount,
      cost: sd.cateringCount * 420,
      details: 'Vegetarian & mixed meal counts placeholder.',
      status: idx < 5 ? 'Completed' as const : 'Planned' as const,
    })),
  ];

  // Media Assets (40 metadata items)
  const mediaCats = ['Script References', 'Artist Portfolio Images', 'Location References', 'Storyboards', 'Recorded Production Stills', 'Promotional Artwork References', 'Editing Previews'];
  const mediaAssets: MediaAsset[] = Array.from({ length: 40 }, (_, idx) => {
    const p = projects[idx % projects.length];
    const cat = pick(mediaCats, idx);
    return {
      id: `med-${idx + 1}`,
      ref: `MED-${yr}-${pad(idx + 1)}`,
      projectId: p.id,
      sceneRef: `Scene ${(idx % 12) + 1}`,
      category: cat,
      title: `${cat} — ${p.title} #${idx + 1}`,
      filename: `poeage-demo-asset-${idx + 1}.svg`,
      mimeType: 'image/svg+xml',
      sizeBytes: 24500 + (idx % 10) * 12000,
      version: 1,
      thumbnailUrl: idx % 3 === 0 ? p.posterUrl : generateSceneIllustration(`${cat.slice(0, 16)}`, p.title, idx % 2 === 0 ? '#D44B45' : '#C9A56A'),
      rightsNote: 'Original generated demonstration media asset — no external copyright.',
      tags: ['demo', p.genre.toLowerCase(), cat.toLowerCase().split(' ')[0]],
      reviewStatus: idx % 4 === 0 ? 'Approved — Demo' : 'Pending',
      createdAt: dt(-18 + (idx % 15)),
    };
  });

  // Post-production Tasks (65)
  const postStages: PostTask['stage'][] = ['Media Import', 'Footage Organization', 'Assembly Edit', 'Rough Cut', 'Fine Cut', 'Picture Review', 'Picture Lock — Demo', 'VFX', 'Sound', 'Music', 'Colour Grading', 'Final Review', 'Master Delivery — Demo'];
  const disciplines: PostTask['discipline'][] = ['Editing', 'VFX', 'Sound', 'Music', 'Colour Grading', 'Deliverable', 'Pipeline'];
  const postTasks: PostTask[] = Array.from({ length: 65 }, (_, idx) => {
    const p = projects[idx % 8];
    const disc = pick(disciplines, idx);
    return {
      id: `post-${idx + 1}`,
      projectId: p.id,
      discipline: disc,
      sequenceOrScene: `SEQ-${pad((idx % 15) + 1, 2)}`,
      title: `${disc} Pass — ${p.title} (Reel ${(idx % 4) + 1})`,
      assignee: pick(crew, idx + 20).name,
      stage: pick(postStages, idx),
      version: 1 + (idx % 3),
      startDate: d(-10 + (idx % 10)),
      dueDate: d(8 + (idx % 25)),
      priority: idx % 4 === 0 ? 'High' : 'Medium',
      estimatedCost: 45000 + (idx % 6) * 28000,
      status: pick(['Draft', 'In Progress', 'Review Pending', 'Revision Requested', 'Approved — Demo', 'Ready for Delivery'] as const, idx),
    };
  });

  // Budgets (120 items)
  const budgetCats = [
    { dept: 'Direction', cat: 'Story and Screenplay' },
    { dept: 'Casting', cat: 'Lead Artists' },
    { dept: 'Casting', cat: 'Supporting Artists' },
    { dept: 'Production', cat: 'Crew Fees' },
    { dept: 'Camera', cat: 'Camera Equipment' },
    { dept: 'Lighting', cat: 'Lighting Equipment' },
    { dept: 'Art Direction', cat: 'Set Preparation' },
    { dept: 'Locations', cat: 'Location Rental' },
    { dept: 'Logistics', cat: 'Catering' },
    { dept: 'Logistics', cat: 'Transportation' },
    { dept: 'Post-production', cat: 'Editing' },
    { dept: 'Post-production', cat: 'VFX' },
    { dept: 'Post-production', cat: 'Sound Production' },
    { dept: 'Post-production', cat: 'Colour Grading' },
    { dept: 'Administration', cat: 'Contingency' },
  ];
  const budgetItems: BudgetItem[] = [];
  for (let i = 0; i < 8; i++) {
    const p = projects[i];
    const perLineBase = Math.round(p.approvedBudget / budgetCats.length);
    budgetCats.forEach((bc, bIdx) => {
      const approved = Math.round(perLineBase * (0.8 + (bIdx % 4) * 0.12));
      const committed = Math.round(approved * (0.45 + (bIdx % 3) * 0.18));
      const actual = Math.round(approved * (i < 3 ? 0.55 + (bIdx % 3) * 0.16 : 0.25 + (bIdx % 3) * 0.12));
      const paid = Math.round(actual * 0.78);
      budgetItems.push({
        id: `bi-${i}-${bIdx}`,
        projectId: p.id,
        department: bc.dept,
        category: bc.cat,
        description: `${bc.cat} allocation for ${p.title}`,
        estimatedAmount: approved,
        approvedAmount: approved,
        committedAmount: committed,
        actualAmount: actual,
        paidAmount: paid,
      });
    });
  }

  // Artist Fees (50)
  const artistFees: ArtistFee[] = engagements.slice(0, 50).map((eng, idx) => {
    const agreed = eng.totalAgreedFee;
    const paid = idx < 18 ? agreed : idx < 35 ? Math.round(agreed * 0.5) : 0;
    return {
      id: `af-${idx + 1}`,
      ref: `AS-${yr}-${pad(idx + 1)}`,
      projectId: eng.projectId,
      artistId: eng.artistId,
      engagementId: eng.id,
      characterName: characters.find((c) => c.id === eng.characterId)?.name || 'Character',
      paymentModel: eng.feeModel,
      agreedFee: agreed,
      eligibleUnits: eng.plannedShootDays,
      reimbursements: idx % 3 === 0 ? 5000 : 0,
      advances: Math.round(agreed * 0.2),
      deductions: 0,
      paidAmount: paid,
      status: idx < 18 ? 'Recorded Paid — Demo' : idx < 35 ? 'Partially Paid' : 'Pending Approval',
      dueDate: d(-3 + idx),
    };
  });

  // Crew Payments (50)
  const crewPayments: CrewPayment[] = crewAssignments.slice(0, 50).map((ca, idx) => {
    const paid = idx < 22 ? ca.agreedFee : idx < 38 ? Math.round(ca.agreedFee * 0.5) : 0;
    return {
      id: `cp-${idx + 1}`,
      ref: `CP-${yr}-${pad(idx + 1)}`,
      projectId: ca.projectId,
      crewMemberId: ca.crewMemberId,
      department: ca.department,
      basis: 'Fixed Project',
      units: 1,
      rate: ca.agreedFee,
      reimbursements: 0,
      advances: 0,
      paidAmount: paid,
      status: idx < 22 ? 'Recorded Paid — Demo' : idx < 38 ? 'Partially Paid' : 'Pending Approval',
      dueDate: d(idx - 5),
    };
  });

  // Vendors (30)
  const vendorCats = ['Equipment Rental', 'Location Provider', 'Costume Supplier', 'Set Contractor', 'Catering Provider', 'Transport Provider', 'Hotel Partner', 'Editing Service', 'VFX Service', 'Sound Studio'];
  const vendors: Vendor[] = Array.from({ length: 30 }, (_, idx) => ({
    id: `vnd-${idx + 1}`,
    code: `VND-${pad(idx + 1)}`,
    name: `${pick(['Aurelia', 'Southern', 'Deccan', 'Kala', 'Madras', 'Kovai', 'Cauvery', 'Vertex', 'CineCraft', 'Lumen'], idx)} ${pick(vendorCats, idx)} — Demo`,
    category: pick(vendorCats, idx),
    city: pick(CITIES, idx),
    contactName: `${pick(FIRST_NAMES, idx + 3)} ${pick(LAST_NAMES, idx + 8)}`,
    maskedPhone: `+91 94XXX XX${pad(idx + 300, 3)}`,
    email: `vendor.${idx + 1}@example.com`,
    paymentTerms: idx % 2 === 0 ? 'Net 30' : '50% Advance / Net 15',
    status: idx % 5 === 0 ? 'Preferred' : 'Active',
  }));

  // Purchase Orders (35)
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 35 }, (_, idx) => {
    const qty = 2 + (idx % 4);
    const unit = 18000 + (idx % 5) * 9000;
    const total = qty * unit;
    const paid = idx < 12 ? total : idx < 25 ? Math.round(total * 0.45) : 0;
    return {
      id: `po-${idx + 1}`,
      ref: `PO-${yr}-${pad(idx + 1)}`,
      projectId: projects[idx % 8].id,
      vendorId: vendors[idx % vendors.length].id,
      description: `Production service package #${idx + 1} (${vendors[idx % vendors.length].category})`,
      quantity: qty,
      unitCost: unit,
      totalAmount: total,
      billedAmount: idx < 28 ? total : 0,
      paidAmount: paid,
      deliveryDate: d(idx - 8),
      dueDate: d(idx + 12),
      status: idx < 12 ? 'Settled — Demo' : idx < 25 ? 'Partially Paid' : 'Approved',
    };
  });

  // Expenses (80)
  const expCats = ['Production Travel', 'Location Expenses', 'Catering', 'Equipment Rental', 'Art Department Purchases', 'Props', 'Costumes', 'Accommodation', 'General Production Expenses'];
  const expenses: Expense[] = Array.from({ length: 80 }, (_, idx) => ({
    id: `exp-${idx + 1}`,
    ref: `EXP-${yr}-${pad(idx + 1)}`,
    projectId: projects[idx % 8].id,
    shootDayId: shootDays[idx % shootDays.length].id,
    department: pick(departments, idx),
    category: pick(expCats, idx),
    description: `${pick(expCats, idx)} settlement — Demo record #${idx + 1}`,
    amount: 8500 + (idx % 9) * 14500,
    date: d(-25 + (idx % 28)),
    payee: vendors[idx % vendors.length].name,
    receiptRef: `RCPT-DEMO-${pad(idx + 1, 4)}`,
    status: idx < 45 ? 'Recorded Paid — Demo' : idx < 65 ? 'Approved' : 'Pending Approval',
    paymentMode: idx % 3 === 0 ? 'Petty Cash' : 'Bank Transfer — Demo',
  }));

  // Petty Cash
  const pettyCash: PettyCashEntry[] = [
    { id: 'pc-1', projectId: 'proj-1', date: d(-14), type: 'opening', description: 'Opening Production Float — Demo', amount: 250000, reference: 'PC-OPEN-001' },
    { id: 'pc-2', projectId: 'proj-1', date: d(-10), type: 'outflow', description: 'Local unit courier & prop supplies', amount: 18500, reference: 'PC-OUT-001' },
    { id: 'pc-3', projectId: 'proj-1', date: d(-6), type: 'outflow', description: 'Extra tea & refreshments on set', amount: 12400, reference: 'PC-OUT-002' },
    { id: 'pc-4', projectId: 'proj-1', date: d(-3), type: 'inflow', description: 'Float replenishment — Demo', amount: 50000, reference: 'PC-IN-001' },
    { id: 'pc-5', projectId: 'proj-1', date: d(-1), type: 'return', description: 'Unused parking advance returned', amount: 4500, reference: 'PC-RET-001' },
  ];

  // Client Invoices (Commissioned projects)
  const invoices: Invoice[] = [
    {
      id: 'inv-1', ref: `INV-${yr}-00001`, projectId: 'proj-5', clientName: 'Metropolis Urban Corp — Demo',
      issueDate: d(-18), dueDate: d(12), milestone: 'Production Shoot Milestone',
      lines: [{ description: 'Commercial Film Production Package', quantity: 1, unitPrice: 3800000, discount: 100000 }],
      taxPercent: 18, paidAmount: 2000000, credits: 0, status: 'Partially Paid',
    },
    {
      id: 'inv-2', ref: `INV-${yr}-00002`, projectId: 'proj-13', clientName: 'Spark Mobility Pvt Ltd — Demo',
      issueDate: d(-25), dueDate: d(5), milestone: 'Final Master Delivery — Demo',
      lines: [{ description: 'Corporate Launch Brand Film', quantity: 1, unitPrice: 3200000, discount: 0 }, { description: 'Social Cutdowns (30s / 15s)', quantity: 2, unitPrice: 250000, discount: 50000 }],
      taxPercent: 18, paidAmount: 4307000, credits: 0, status: 'Paid — Demo',
    },
    {
      id: 'inv-3', ref: `INV-${yr}-00003`, projectId: 'proj-5', clientName: 'Metropolis Urban Corp — Demo',
      issueDate: d(-2), dueDate: d(28), milestone: 'Post-production & Grading',
      lines: [{ description: 'Colour Grading & Final Audio Mix', quantity: 1, unitPrice: 1200000, discount: 0 }],
      taxPercent: 18, paidAmount: 0, credits: 0, status: 'Issued — Demo',
    },
  ];

  // HR: Employees, Attendance, Leave, Payroll
  const employees: Employee[] = Array.from({ length: 18 }, (_, idx) => ({
    id: `emp-${idx + 1}`,
    ref: `EMP-${pad(idx + 1)}`,
    name: `${pick(FIRST_NAMES, idx + 15)} ${pick(LAST_NAMES, idx + 6)}`,
    department: pick(departments, idx),
    designation: pick(['Executive Coordinator', 'Studio Accountant', 'Casting Executive', 'Production Officer', 'Post Supervisor', 'HR Executive'], idx),
    branchId: pick(branches, idx).id,
    employmentType: idx % 4 === 0 ? 'Contract' : 'Full-Time',
    joiningDate: d(-360 + idx * 15),
    maskedPhone: `+91 95XXX XX${pad(idx + 400, 3)}`,
    email: `employee.${idx + 1}@example.com`,
    basicSalary: 42000 + (idx % 6) * 14000,
    allowances: 8000 + (idx % 4) * 3000,
    deductions: 3500 + (idx % 3) * 1200,
    active: true,
  }));

  const attendance: AttendanceRecord[] = employees.slice(0, 12).map((e, idx) => ({
    id: `att-${idx + 1}`,
    employeeId: e.id,
    date: d(0),
    status: idx % 5 === 0 ? 'Shoot Duty' : idx % 7 === 0 ? 'On Leave' : 'Present',
    hoursWorked: idx % 7 === 0 ? 0 : 8.5,
  }));

  const leaveRequests: LeaveRequest[] = [
    { id: 'lv-1', employeeId: 'emp-3', type: 'Casual', startDate: d(4), endDate: d(5), reason: 'Personal commitment — Demo', status: 'Pending' },
    { id: 'lv-2', employeeId: 'emp-7', type: 'Earned', startDate: d(10), endDate: d(14), reason: 'Family travel — Demo', status: 'Approved' },
    { id: 'lv-3', employeeId: 'emp-11', type: 'Sick', startDate: d(-2), endDate: d(-1), reason: 'Rest — Demo', status: 'Approved' },
  ];

  const currMonth = format(new Date(), 'yyyy-MM');
  const payroll: PayrollRecord[] = employees.slice(0, 12).map((e, idx) => ({
    id: `pay-${idx + 1}`,
    employeeId: e.id,
    month: currMonth,
    basicSalary: e.basicSalary,
    allowances: e.allowances,
    deductions: e.deductions,
    netPay: e.basicSalary + e.allowances - e.deductions,
    status: idx < 6 ? 'Recorded Paid — Demo' : 'Approved',
  }));

  // Notifications & Activity Logs
  const notifications: NotificationItem[] = [
    { id: 'n-1', category: 'Casting', title: 'Casting Decisions Pending', message: '6 shortlisted artists await final review for Beyond the Last Frame.', route: '/casting', read: false, dismissed: false, createdAt: dt(-1) },
    { id: 'n-2', category: 'Equipment', title: 'Equipment Return Overdue', message: '6 demo gear reservations show overdue return status.', route: '/equipment', read: false, dismissed: false, createdAt: dt(-1) },
    { id: 'n-3', category: 'Scheduling', title: 'Call Sheet Ready for Approval', message: 'Shoot Day 4 call sheet awaits production manager sign-off.', route: '/call-sheets', read: false, dismissed: false, createdAt: dt(-2) },
    { id: 'n-4', category: 'Finance', title: 'Artist Fee Statements Due', message: '15 artist payment records are pending approval.', route: '/artist-payments', read: false, dismissed: false, createdAt: dt(-2) },
    { id: 'n-5', category: 'Post-production', title: 'Rough Cut Review Requested', message: 'Namma Ooru Stories Reel 1 submitted for supervisor notes.', route: '/post-production', read: true, dismissed: false, createdAt: dt(-3) },
  ];

  const activityLogs: ActivityLog[] = [
    { id: 'act-1', module: 'Productions', action: 'Created', recordRef: projects[0].ref, description: `Initialized active feature film "${projects[0].title}"`, userRole: 'Producer', timestamp: dt(-5) },
    { id: 'act-2', module: 'Scripts', action: 'Revised', recordRef: scripts[0].ref, description: 'Saved Revision 2 with dusk coastal scene', userRole: 'Director', timestamp: dt(-4) },
    { id: 'act-3', module: 'Casting', action: 'Shortlisted', recordRef: applications[5].ref, description: 'Moved fictional artist profile to Shortlisted stage', userRole: 'Casting Director', timestamp: dt(-3) },
    { id: 'act-4', module: 'Call Sheets', action: 'Approved', recordRef: callSheets[0].ref, description: 'Distribution recorded for demonstration Shoot Day 1', userRole: 'Assistant Director', timestamp: dt(-2) },
    { id: 'act-5', module: 'Finance', action: 'Recorded', recordRef: expenses[0].ref, description: 'Logged production catering expense against budget', userRole: 'Accounts Manager', timestamp: dt(-1) },
  ];

  await db.transaction('rw', db.tables, async () => {
    await db.companyProfile.put({
      id: 'default',
      name: 'Poeage Motion Pictures — Demo',
      documentDisplayName: 'Poeage Motion Pictures — Demo Production House',
      address: '14 Studio Avenue, Kodambakkam (Demo Placeholder)',
      city: 'Chennai',
      state: 'Tamil Nadu',
      phone: '+91 44-XXXX-XXXX',
      email: 'office@example.com',
      updatedAt: new Date().toISOString(),
    });
    await db.settings.put({
      id: 'default',
      companyName: 'Poeage Motion Pictures — Demo',
      currency: 'INR',
      locale: 'en-IN',
      timezone: 'Asia/Kolkata',
      dateFormat: 'DD/MM/YYYY',
      defaultShootHours: 12,
      defaultAuditionMinutes: 20,
      taxRatePercent: 18,
      compactTables: false,
      updatedAt: new Date().toISOString(),
    });
    await db.branches.bulkPut(branches);
    await db.counters.bulkPut([
      { key: 'project', prefix: 'FILM', year: yr, lastNumber: projects.length, padLength: 5 },
      { key: 'script', prefix: 'SCR', year: yr, lastNumber: scripts.length, padLength: 5 },
      { key: 'character', prefix: 'CHAR', lastNumber: characters.length, padLength: 5 },
      { key: 'artist', prefix: 'ART', lastNumber: artists.length, padLength: 6 },
      { key: 'castingCall', prefix: 'CAST', year: yr, lastNumber: castingCalls.length, padLength: 5 },
      { key: 'application', prefix: 'APP', year: yr, lastNumber: applications.length, padLength: 5 },
      { key: 'audition', prefix: 'AUD', year: yr, lastNumber: auditions.length, padLength: 5 },
      { key: 'crew', prefix: 'CREW', lastNumber: crew.length, padLength: 5 },
      { key: 'shootDay', prefix: 'SHOOT', year: yr, lastNumber: shootDays.length, padLength: 5 },
      { key: 'callSheet', prefix: 'CS', year: yr, lastNumber: callSheets.length, padLength: 5 },
      { key: 'dailyReport', prefix: 'DPR', year: yr, lastNumber: dailyReports.length, padLength: 5 },
      { key: 'equipment', prefix: 'EQP', lastNumber: equipment.length, padLength: 5 },
      { key: 'vendor', prefix: 'VND', lastNumber: vendors.length, padLength: 5 },
      { key: 'artistFee', prefix: 'AS', year: yr, lastNumber: artistFees.length, padLength: 5 },
      { key: 'crewPayment', prefix: 'CP', year: yr, lastNumber: crewPayments.length, padLength: 5 },
      { key: 'expense', prefix: 'EXP', year: yr, lastNumber: expenses.length, padLength: 5 },
      { key: 'invoice', prefix: 'INV', year: yr, lastNumber: invoices.length, padLength: 5 },
      { key: 'po', prefix: 'PO', year: yr, lastNumber: purchaseOrders.length, padLength: 5 },
      { key: 'media', prefix: 'MED', year: yr, lastNumber: mediaAssets.length, padLength: 5 },
      { key: 'engagement', prefix: 'ENG', year: yr, lastNumber: engagements.length, padLength: 5 },
      { key: 'employee', prefix: 'EMP', lastNumber: employees.length, padLength: 5 },
    ]);
    await db.projects.bulkPut(projects);
    await db.milestones.bulkPut(milestones);
    await db.locations.bulkPut(locations);
    await db.artists.bulkPut(artists);
    await db.characters.bulkPut(characters);
    await db.scripts.bulkPut(scripts);
    await db.scriptVersions.bulkPut(scriptVersions);
    await db.scenes.bulkPut(scenes);
    await db.crew.bulkPut(crew);
    await db.castingCalls.bulkPut(castingCalls);
    await db.applications.bulkPut(applications);
    await db.auditions.bulkPut(auditions);
    await db.engagements.bulkPut(engagements);
    await db.equipment.bulkPut(equipment);
    await db.shootDays.bulkPut(shootDays);
    await db.callSheets.bulkPut(callSheets);
    await db.dailyReports.bulkPut(dailyReports);
    await db.shots.bulkPut(shots);
    await db.storyboards.bulkPut(storyboards);
    await db.continuity.bulkPut(continuity);
    await db.crewAssignments.bulkPut(crewAssignments);
    await db.tasks.bulkPut(tasks);
    await db.locationReservations.bulkPut(locationReservations);
    await db.sets.bulkPut(sets);
    await db.props.bulkPut(props);
    await db.costumes.bulkPut(costumes);
    await db.equipmentReservations.bulkPut(equipmentReservations);
    await db.logistics.bulkPut(logistics);
    await db.mediaAssets.bulkPut(mediaAssets);
    await db.postTasks.bulkPut(postTasks);
    await db.budgetItems.bulkPut(budgetItems);
    await db.artistFees.bulkPut(artistFees);
    await db.crewPayments.bulkPut(crewPayments);
    await db.vendors.bulkPut(vendors);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.expenses.bulkPut(expenses);
    await db.pettyCash.bulkPut(pettyCash);
    await db.invoices.bulkPut(invoices);
    await db.employees.bulkPut(employees);
    await db.attendance.bulkPut(attendance);
    await db.leaveRequests.bulkPut(leaveRequests);
    await db.payroll.bulkPut(payroll);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
  });

  await logActivity('System', 'Seeded', 'INIT', 'Initialized fictional demonstration dataset for Poeage Film Production & Artist Management ERP.');
  return true;
}
