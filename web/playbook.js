// 90-day build-in-public playbook. Every item links to the reel it came from.
// Task ids are saved in the database: never change or reuse one, only add new ones.
export const reel = id => `https://www.instagram.com/reel/${id}/`;

export const PLAN = [
  { name: 'Phase 1: Show up', days: [1, 30], goal: 'Build the posting habit and post your Day 1 baseline.', weeks: [
    { title: 'Week 1', tasks: [
      ['p1-schedule', 'Pick a posting schedule you can keep (5 a week is a good start) and write it down', 'Dey7trKBDgs'],
      ['p1-niche', 'Write down your niche and 3 sub-topics (add them as sub-niches in this project)', 'Dey7trKBDgs'],
      ['p1-outliers', 'Save 30 outlier videos (5x views vs. followers) from searches in your niche', 'Dey7trKBDgs'],
      ['p1-day1', 'Film and post Day 1: your honest starting point, with a real number', 'DaklGYdBPDO'],
    ] },
    { title: 'Week 2', tasks: [
      ['p1-daily', "Post on schedule every day. Don't skip a day.", 'DUvT6SwEjxD'],
      ['p1-face', 'Show your face in every video', 'DV0ugXbETya'],
      ['p1-edit', 'Add a written hook, captions, and cut every pause', 'DXO2pxSjHvx'],
      ['p1-short', 'Keep every script under 250 words, in plain simple language', 'DfUhgfKNDbb'],
    ] },
    { title: 'Weeks 3–4', tasks: [
      ['p1-formats', 'Try 3 filming formats: talking to camera, walk-and-talk, split-screen comparison', 'DXO2pxSjHvx'],
      ['p1-watchtime', 'Check watch time on each video and find where people drop off', 'DfUhgfKNDbb'],
      ['p1-freebie', 'Set up a freebie and a short comment keyword people can type to get it', 'DRKLz6aDSi0'],
      ['p1-story', 'Post your founder story: problem, failed fixes, what worked, your mission', 'DbiXUvEBKF0'],
    ] },
  ] },
  { name: 'Phase 2: Find the outlier', days: [31, 60], goal: 'Keep posting until one video gets 5x your usual views, then double down.', weeks: [
    { title: 'Weeks 5–6', tasks: [
      ['p2-702010', 'Plan with 70/20/10: 70% research-backed ideas, 20% repeats of your best, 10% experiments', 'DfUhgfKNDbb'],
      ['p2-metrics', 'Post a metric update: where you are now vs. Day 1', 'DaklGYdBPDO'],
      ['p2-mistakes', 'Post a mistakes video. Show a loss, not only wins.', 'Ddyj1IKoOHI'],
    ] },
    { title: 'Weeks 7–8', tasks: [
      ['p2-double', 'When a video gets 5x your followers in views, make 5 versions that each change the advice', 'DWoOaGBDrEv'],
      ['p2-reformat', 'Then film the same idea in a new format and keep everything else the same', 'DbVf7qcxerE'],
      ['p2-keep', 'Keep flops up. Write down what not to repeat.', 'DXHIGqYCUTl'],
    ] },
  ] },
  { name: 'Phase 3: Turn views into customers', days: [61, 90], goal: 'Add proof and a clear path to your product.', weeks: [
    { title: 'Weeks 9–10', tasks: [
      ['p3-results', "Get 3 customers' permission to share their results, then post them", 'DTNdtFYDk8-'],
      ['p3-show', 'Show the product through challenges and series instead of sales pitches', 'DfuQ6pNBvnL'],
      ['p3-cta', 'Show the freebie on screen while you say the call to action', 'DRKLz6aDSi0'],
    ] },
    { title: 'Weeks 11–13', tasks: [
      ['p3-costs', 'Post a cost breakdown: what it costs to build and run your business', 'DaklGYdBPDO'],
      ['p3-whatif', 'Make a "what I\'d do if…" video for a situation your audience is in', 'DaklGYdBPDO'],
      ['p3-day90', 'Post Day 90: same video as Day 1, side by side, real numbers', 'DaklGYdBPDO'],
      ['p3-review', 'Look back and plan the next 90 days around your 3 best formats', 'DXmBeuBBLN1'],
    ] },
  ] },
];

export const TASK_IDS = PLAN.flatMap(p => p.weeks.flatMap(w => w.tasks.map(t => t[0])));

export const RULES = [
  ['do', 'Post on a fixed schedule and never break it.', 'Founders who keep posting outlast the bigger accounts that stop.', 'DUvT6SwEjxD'],
  ['do', 'Borrow hooks and topics from outlier videos (5x views vs. followers).', "They've already been proven to work in your niche.", 'Dey7trKBDgs'],
  ['do', 'Mix 50–75% expert videos with 25–50% journey videos.', 'Expert videos build authority. Journey videos build connection.', 'DaklGYdBPDO'],
  ['do', 'Show your face.', 'Faceless accounts may get more views, but showing your face builds trust and sales.', 'DV0ugXbETya'],
  ['do', 'When a video gets 5x your followers in views, make 5 more like it.', 'Change the advice, keep the format. Then try changing the format too.', 'DWoOaGBDrEv'],
  ['do', 'Use a freebie, a short comment keyword, and visuals in your call to action.', 'Same views, about 13x more leads (5,578 vs. 423).', 'DRKLz6aDSi0'],
  ['do', 'Add a written hook and captions, and cut every pause.', "You can edit out mistakes, so you don't have to be perfect.", 'DXO2pxSjHvx'],
  ['do', 'Keep scripts under 250 words, in plain simple language.', 'Short, clear scripts keep people watching.', 'DfUhgfKNDbb'],
  ['do', 'Check where people drop off and fix that part next time.', "Watch time tells you exactly what's boring.", 'DfUhgfKNDbb'],
  ['do', 'Share real customer results and testimonials.', 'Proof turns followers into buyers.', 'DTNdtFYDk8-'],
  ['do', 'Show losses and mistakes, not only highlights.', 'Posting only wins makes people unfollow.', 'Ddyj1IKoOHI'],
  ['do', 'Give your best advice away for free.', 'Holding back makes your videos weaker.', 'DfUhgfKNDbb'],
  ['dont', "Copy someone's script word for word.", 'Borrowing a hook is fine. Copying a whole script damages your reputation.', 'DfUhgfKNDbb'],
  ['dont', 'Post trends or entertainment with no real value.', 'You get followers who never engage again, and your reach drops.', 'Dbx0IcRB1S4'],
  ['dont', 'Sound salesy.', 'People scroll away before your call to action.', 'DfuQ6pNBvnL'],
  ['dont', 'Post too many promotions, or staged and clickbait content.', 'These are top reasons people unfollow.', 'Ddyj1IKoOHI'],
  ['dont', 'Switch niches on this account.', 'Your followers came for your niche. Stay there.', 'DXHIGqYCUTl'],
  ['dont', 'Delete videos that flop.', 'Some take off later, and every flop teaches you something.', 'DXHIGqYCUTl'],
  ['dont', 'Count on hashtags.', "They won't save a weak video.", 'DXHIGqYCUTl'],
  ['dont', 'Post something your gut says no to.', 'You only get one reputation. Re-upload an old video instead.', 'DUvT6SwEjxD'],
  ['dont', "Use another person's face in a negative way.", 'Hooks can grab attention without mocking real people.', 'DVyvfDdoHxZ'],
  ['dont', 'Talk about things you have no real results in.', "Stick to what you've actually done.", 'Ddq1aA9NulM'],
  ['dont', 'Quit before day 90.', 'Results take about 90 days. Most people quit before 30.', 'Df5Tf7Dud0u'],
];

// [question, the answer that means "safe to post"]
export const GUT = [
  ['Is it about your niche?', true],
  ['Is everything in it real (numbers, stories, results)?', true],
  ['Would the creator you borrowed from feel copied?', false],
  ['Does it make fun of a real person?', false],
  ['Does your gut say it is fine?', true],
];

// Day 1 is the start date; null until a start date is set
export function dayOf(start, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start ?? '')) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = start.split('-').map(Number);
  return Math.min(Math.max(Math.floor((today - Date.UTC(y, m - 1, d)) / 864e5) + 1, 1), 90);
}

export const phaseOf = day => PLAN.find(p => day >= p.days[0] && day <= p.days[1]);
export const outlierRatio = (views, followers) => (followers > 0 ? views / followers : 0);
export const mixFor = postsPerWeek => {
  const expert = Math.round(postsPerWeek * 0.65); // middle of the 50–75% expert range
  return { expert, journey: postsPerWeek - expert };
};
