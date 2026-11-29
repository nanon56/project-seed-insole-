// Mock data for the prototype. Shapes match what the insole firmware + sync service would send,
// so replacing these exports with real API calls should not touch the screens.
// Today is fixed to Sunday 29 November 2026 for the demo.

export const TODAY = '2026-11-29';

export const defaultProfile = {
  name: 'Pat',
  birthYear: 1960,
  heightCm: '',
  interests: ['walking', 'yoga', 'travel'],
  stepGoal: 7000,
  activeGoal: 45,
};

// Daily steps for the last four weeks, Monday 2 Nov to Sunday 29 Nov (today, so far).
const STEPS = [
  4900, 6100, 5200, 4600, 6300, 5900, 4800,
  5300, 6400, 5600, 4700, 6600, 6200, 4750,
  5600, 6900, 5100, 4800, 7200, 6300, 5470,
  5200, 8100, 6400, 4300, 7300, 7900, 5840,
];
const NOISE = [0, 2, -1, 1, -2, 1, 0, -1, 1, 2, -2, 0, 1, -1, 2, 0, -1, 1, 0, -2, 1, 0, 1, -1, 2, 0, -1, 0];

export const days = STEPS.map((steps, i) => {
  const week = Math.floor(i / 7);
  const date = new Date(Date.UTC(2026, 10, 2 + i)).toISOString().slice(0, 10);
  const walkMin = Math.round(steps / 112);
  return {
    date,
    steps,
    walkMin,
    activeMin: walkMin + (i % 3 === 0 ? 8 : 4),
    rhythm: [99, 101, 102, 104][week] + NOISE[i], // steps per minute while walking
    evenness: [72, 74, 76, 78][week] + NOISE[i], // 0-100, from step timing (estimated)
    leftShare: [52, 52, 51, 51][week], // % of load on the left foot
    posture: [64, 65, 67, 68][week] + Math.round(NOISE[i] / 2), // 0-100 foot loading vs balanced (estimated)
  };
});

export const todayExtra = {
  lastSync: '14:36',
  // Average share of each step's load at the four pressure points, per foot (%)
  pressure: {
    left: { heel: 38, arch: 14, ball: 34, toe: 14 },
    right: { heel: 41, arch: 19, ball: 28, toe: 12 },
  },
  hourly: [0, 0, 0, 0, 0, 0, 180, 310, 920, 640, 420, 260, 390, 210, 160, 1350, 1000, 0, 0, 0, 0, 0, 0, 0], // steps per hour, sums to today's steps
  strideM: 0.68, // estimated stride for distance, no GPS
};

export const device = {
  left: { battery: 78, firmware: '1.2.0', serial: 'SD-L-20431' },
  right: { battery: 64, firmware: '1.2.0', serial: 'SD-R-20431' },
  sensors: [
    { id: 'heel', kind: 'pressure' },
    { id: 'arch', kind: 'pressure' },
    { id: 'ball', kind: 'pressure' },
    { id: 'toe', kind: 'pressure' },
    { id: 'motion', kind: 'motion' },
  ],
};

// raises: the score part this activity helps. effect: what finishing it adds to today.
export const activities = [
  {
    id: 'brisk-walk', type: 'walking', minutes: 15, intensity: 'moderate', raises: 'activity',
    effect: { steps: 1600, activeMin: 15 },
    title: { en: 'Brisk walk', th: 'เดินเร็ว' },
    summary: { en: 'A steady walk where talking is still easy.', th: 'เดินต่อเนื่องในจังหวะที่ยังพูดคุยได้สบาย' },
    // {left} is filled with the steps still needed today
    why: { en: 'You are about {left} steps from today’s goal. Fifteen minutes would get you there.', th: 'อีกประมาณ {left} ก้าวจะถึงเป้าหมายวันนี้ เดิน 15 นาทีก็ถึงแล้ว' },
    whyMet: { en: 'You have reached today’s step goal. A brisk walk keeps your heart and legs strong.', th: 'คุณถึงเป้าหมายก้าวเดินวันนี้แล้ว การเดินเร็วช่วยให้หัวใจและขาแข็งแรง' },
    steps: [
      { en: 'Start at an easy pace for 3 minutes.', th: 'เริ่มเดินช้า ๆ 3 นาที' },
      { en: 'Pick up the pace so your breathing is quicker but you can still talk.', th: 'เร่งจังหวะจนหายใจเร็วขึ้น แต่ยังพูดคุยได้' },
      { en: 'Slow down for the last 2 minutes.', th: 'ลดความเร็วลงใน 2 นาทีสุดท้าย' },
    ],
    safety: { en: 'Wear the shoes with your insoles. Stop if you feel chest pain or dizziness.', th: 'สวมรองเท้าที่ใส่แผ่นรองไว้ หยุดทันทีหากเจ็บหน้าอกหรือเวียนศีรษะ' },
  },
  {
    id: 'ankle-arch', type: 'mobility', minutes: 6, intensity: 'gentle', raises: 'posture',
    effect: { steps: 0, activeMin: 6 },
    title: { en: 'Ankle circles and arch lifts', th: 'หมุนข้อเท้าและยกอุ้งเท้า' },
    summary: { en: 'Seated moves that help your feet land more evenly.', th: 'ท่านั่งที่ช่วยให้เท้าลงน้ำหนักสม่ำเสมอขึ้น' },
    why: { en: 'Your right foot has been taking more load on its outer edge for three weeks. These moves strengthen the muscles that keep the foot level.', th: 'เท้าขวาลงน้ำหนักด้านนอกมากกว่าปกติมา 3 สัปดาห์ ท่านี้ช่วยเสริมกล้ามเนื้อที่ทำให้เท้าวางได้สมดุล' },
    steps: [
      { en: 'Sit tall with both feet flat on the floor.', th: 'นั่งหลังตรง วางเท้าราบกับพื้น' },
      { en: 'Lift one foot and draw 10 slow circles each way with your ankle.', th: 'ยกเท้าข้างหนึ่ง หมุนข้อเท้าช้า ๆ ข้างละ 10 รอบ' },
      { en: 'Put the foot down and lift the arch while toes and heel stay down. Hold 5 seconds, 10 times.', th: 'วางเท้าลง ยกอุ้งเท้าขึ้นโดยให้นิ้วเท้าและส้นเท้าติดพื้น ค้างไว้ 5 วินาที ทำ 10 ครั้ง' },
      { en: 'Repeat with the other foot.', th: 'ทำซ้ำกับเท้าอีกข้าง' },
    ],
    safety: { en: 'Move only as far as is comfortable.', th: 'ขยับเท่าที่รู้สึกสบาย' },
  },
  {
    id: 'heel-toe', type: 'balance', minutes: 5, intensity: 'gentle', raises: 'steadiness',
    effect: { steps: 60, activeMin: 5 },
    title: { en: 'Heel-to-toe walk', th: 'เดินต่อส้นเท้าชนปลายเท้า' },
    summary: { en: 'Practises a steady roll from heel to toe.', th: 'ฝึกการถ่ายน้ำหนักจากส้นเท้าไปปลายเท้าอย่างมั่นคง' },
    why: { en: 'On Tuesday’s long walk your steps got less even after 30 minutes. This practises a steady roll.', th: 'ในการเดินนานเมื่อวันอังคาร ก้าวเท้าเริ่มไม่สม่ำเสมอหลัง 30 นาที ท่านี้ช่วยฝึกจังหวะให้คงที่' },
    steps: [
      { en: 'Stand beside a wall or kitchen counter.', th: 'ยืนข้างผนังหรือเคาน์เตอร์ครัว' },
      { en: 'Put one heel just in front of the other foot’s toes.', th: 'วางส้นเท้าข้างหนึ่งไว้หน้าปลายเท้าอีกข้าง' },
      { en: 'Take 15 slow steps forward, then turn and repeat.', th: 'ก้าวช้า ๆ ไปข้างหน้า 15 ก้าว แล้วหันกลับทำซ้ำ' },
    ],
    safety: { en: 'Keep a hand near the wall. Stop if you feel dizzy or any pain.', th: 'วางมือใกล้ผนังไว้เสมอ หยุดหากเวียนศีรษะหรือเจ็บ' },
  },
  {
    id: 'single-leg', type: 'balance', minutes: 4, intensity: 'gentle', raises: 'balance',
    effect: { steps: 0, activeMin: 4 },
    title: { en: 'Single-leg stand at the counter', th: 'ยืนขาเดียวข้างเคาน์เตอร์' },
    summary: { en: 'Builds even strength on both sides.', th: 'เสริมความแข็งแรงให้ทั้งสองข้างเท่ากัน' },
    why: { en: 'You lean slightly more on your left foot. Practising each side evens out the load.', th: 'คุณลงน้ำหนักเท้าซ้ายมากกว่าเล็กน้อย การฝึกทีละข้างช่วยให้น้ำหนักสมดุลขึ้น' },
    steps: [
      { en: 'Hold the counter lightly with one hand.', th: 'จับเคาน์เตอร์เบา ๆ ด้วยมือข้างหนึ่ง' },
      { en: 'Lift one foot a few centimetres and hold for 20 seconds.', th: 'ยกเท้าข้างหนึ่งขึ้นเล็กน้อย ค้างไว้ 20 วินาที' },
      { en: 'Switch sides. Do 3 rounds on each foot.', th: 'สลับข้าง ทำข้างละ 3 รอบ' },
    ],
    safety: { en: 'Keep your hand on the counter the whole time.', th: 'วางมือบนเคาน์เตอร์ตลอดเวลา' },
  },
  {
    id: 'sit-to-stand', type: 'strength', minutes: 5, intensity: 'moderate', raises: 'steadiness',
    effect: { steps: 0, activeMin: 5 },
    title: { en: 'Chair sit-to-stand', th: 'ลุกนั่งจากเก้าอี้' },
    summary: { en: 'Strengthens the legs you use for every step.', th: 'เสริมกล้ามเนื้อขาที่ใช้ในทุกก้าว' },
    why: { en: 'Stronger thighs keep your rhythm steady later in long walks.', th: 'ต้นขาที่แข็งแรงช่วยให้จังหวะเดินคงที่แม้เดินนาน' },
    steps: [
      { en: 'Sit near the front of a sturdy chair, feet hip-width apart.', th: 'นั่งค่อนมาด้านหน้าของเก้าอี้ที่มั่นคง วางเท้ากว้างเท่าสะโพก' },
      { en: 'Lean forward slightly and stand up without using your hands.', th: 'โน้มตัวไปข้างหน้าเล็กน้อย แล้วลุกขึ้นโดยไม่ใช้มือ' },
      { en: 'Sit back down slowly. Repeat 10 times, rest, then 10 more.', th: 'ค่อย ๆ นั่งลง ทำ 10 ครั้ง พัก แล้วทำอีก 10 ครั้ง' },
    ],
    safety: { en: 'Use your hands on the armrests if you need them.', th: 'ใช้มือช่วยจับที่วางแขนได้หากจำเป็น' },
  },
  {
    id: 'calf-raise', type: 'strength', minutes: 4, intensity: 'gentle', raises: 'posture',
    effect: { steps: 0, activeMin: 4 },
    title: { en: 'Calf raises', th: 'เขย่งปลายเท้า' },
    summary: { en: 'Builds a stronger push-off from the ball of your foot.', th: 'เพิ่มแรงส่งจากฝ่าเท้าส่วนหน้า' },
    why: { en: 'Your right foot pushes off with less force than your left. Calf raises help both sides push evenly.', th: 'เท้าขวาส่งแรงน้อยกว่าเท้าซ้าย การเขย่งช่วยให้ทั้งสองข้างส่งแรงเท่ากัน' },
    steps: [
      { en: 'Stand facing a wall with your hands on it.', th: 'ยืนหันหน้าเข้าผนัง วางมือบนผนัง' },
      { en: 'Rise onto the balls of both feet, hold 2 seconds, lower slowly.', th: 'เขย่งขึ้นบนปลายเท้าทั้งสองข้าง ค้าง 2 วินาที แล้วค่อย ๆ ลง' },
      { en: 'Do 3 sets of 12.', th: 'ทำ 3 ชุด ชุดละ 12 ครั้ง' },
    ],
    safety: { en: 'Keep your hands on the wall for balance.', th: 'วางมือบนผนังเพื่อทรงตัว' },
  },
  {
    id: 'park-walk', type: 'walking', minutes: 30, intensity: 'light', raises: 'activity',
    effect: { steps: 3000, activeMin: 30 },
    title: { en: 'Easy park walk', th: 'เดินเล่นในสวน' },
    summary: { en: 'A relaxed 30 minutes on flat paths, such as Benchakitti Park.', th: 'เดินสบาย ๆ 30 นาทีบนทางเรียบ เช่น สวนเบญจกิติ' },
    why: { en: 'Longer, easy walks build the stamina you need for travel days.', th: 'การเดินสบาย ๆ แต่นานขึ้นช่วยเพิ่มความอึดสำหรับวันท่องเที่ยว' },
    steps: [
      { en: 'Walk at a pace you could keep up for an hour.', th: 'เดินในจังหวะที่เดินต่อได้ทั้งชั่วโมง' },
      { en: 'Take a short rest on a bench at the halfway point if you like.', th: 'พักนั่งสั้น ๆ ระหว่างทางได้ตามสบาย' },
    ],
    safety: { en: 'Walk in the cooler morning or evening hours and bring water.', th: 'เดินช่วงเช้าหรือเย็นที่อากาศเย็น และพกน้ำไปด้วย' },
  },
];

export const membership = {
  plan: { en: 'Seed Membership, yearly', th: 'สมาชิก Seed รายปี' },
  since: '2026-11-01',
  renews: '2027-11-01',
  includes: [
    { en: 'A pair of smart insoles, replaced every 12 months', th: 'แผ่นรองรองเท้าอัจฉริยะ 1 คู่ เปลี่ยนใหม่ทุก 12 เดือน' },
    { en: 'Daily insights, Movement Score and activity plans', th: 'ข้อมูลเชิงลึกรายวัน คะแนนการเคลื่อนไหว และแผนกิจกรรม' },
    { en: 'Monthly movement report to share with your doctor', th: 'รายงานการเคลื่อนไหวรายเดือนสำหรับแชร์กับแพทย์' },
    { en: 'Free sensor checks and battery service', th: 'ตรวจเซ็นเซอร์และดูแลแบตเตอรี่ฟรี' },
  ],
};

// A sport session followed by a change in walking. The insoles see the change; they cannot see why.
// `after` replaces today's walking values while the change is on (Me > Prototype controls).
export const walkingChange = {
  activity: { en: 'basketball', th: 'บาสเกตบอล' },
  day: 'Saturday', time: '17:00', minutes: 70,
  side: 'right',
  after: {
    leftShare: 58, evenness: 64, rhythm: 95, posture: 58,
    pressure: { left: { heel: 38, arch: 14, ball: 34, toe: 14 }, right: { heel: 27, arch: 24, ball: 33, toe: 16 } },
  },
};
