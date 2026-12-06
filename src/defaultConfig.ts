// Everything the admin can change from the website lives in this object.
// These are the DEFAULTS: whatever the admin saves (./data/config.json on the server) is merged on top.
// Text may use {name} and {nickname} — they are replaced with the values from "general".

const ref = (n: string) => `/ref/${n}.jpg`;

export const SECTION_KEYS = [
  "reveal", "hero", "notes", "story", "voice", "letters", "flipbook", "jar", "jokes", "zoom", "quiz", "hearts",
  "hunt", "puzzle", "stars", "song", "wishes", "promises", "scratch", "gift", "candles", "mandala", "finale",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  reveal: "Birthday reveal (age counter + song)",
  hero: "Welcome (curved photo strip)",
  notes: "Celebration (butterflies + photo cards)",
  flipbook: "Magazine flipbook",
  zoom: "Memories (zoom photo grid)",
  scratch: "Scratch-to-reveal",
  mandala: "Mandala banner",
  finale: "Final message (chat)",
  story: "Our story (timeline)",
  voice: "Voice message",
  letters: "Open-when letters + time capsule",
  jar: "Reasons I love you (jar)",
  jokes: "Our inside jokes",
  quiz: "Quiz: how well do you know us?",
  hearts: "Catch the hearts (game)",
  hunt: "Treasure hunt",
  puzzle: "Photo puzzle",
  stars: "Star map (the sky the day we met)",
  song: "Our song (synced lyrics)",
  wishes: "Wish jar",
  promises: "Promises (sign here)",
  gift: "Interactive gift box",
  candles: "Blow the candles",
};

export const defaultConfig = {
  general: {
    name: "Protha",
    nickname: "Pecha",
    title: "Happy Birthday, {nickname}!",
    message:
      "Wishing you a day filled with love, laughter, and beautiful memories. You deserve all the happiness in the world. ❤️",
    dateLabel: "A day made just for you",
    pageTitle: "Happy Birthday!",
    letterBody: "May this new chapter bring you countless reasons to smile. Keep shining, today and always.",
    letterSign: "With love, always ♥",
    cardKicker: "A SPECIAL DAY",
    cardFooter: "Made with love ♥",
  },

  theme: {
    accent: "#9f773a",
    heroBg: "#FAFAF7",
    heroText: "#14140F",
    heroName: "#f59e0b",
  },

  login: {
    kicker: "A LITTLE PLACE MADE WITH LOVE",
    heading1: "Welcome to our",
    heading2: "little world",
    heading3: "💗",
    sub: "A tiny surprise is waiting for you, {nickname}.",
    label: "Our little secret",
    placeholder: "Enter the secret password",
    button: "Open my surprise",
    error: "Oopsie! That's not the secret password. Try again, sweetheart 🥺",
    foot: "made with endless love, just for you ✨",
    bottom: "a heartful little surprise",
    flower: "🌷",
  },

  // ---- curtain + countdown shown first ----
  gate: {
    enabled: true,
    targetLocal: "2026-11-11T00:00", // date + time the countdown runs to
    tzOffset: "+05:30",
    lockUntilTime: false, // true → visitors can't open the curtain before the time
    title: "{name}'s Birthday",
    sub: "forever yours, made with all my love for {nickname} ❤️",
    doors: "celebrating {nickname}",
    captionWaiting: "countdown to curtain call",
    captionDone: "countdown complete · open curtain when ready",
    openButton: "✨ Open Curtain (Preview)",
    previewButton: "✨ Preview",
  },

  // ---- section 1 (public/birthday.html) ----
  reveal: {
    birthLocal: "2007-04-04T00:00", // used for the live "years · days · time" readout
    tzOffset: "+06:00",
    displayAge: 19,
    revealAge: 20,
    introLabel: "counting the years",
    balloonText: "Happy Birthday",
    balloonEmoji: "🎉🎂🎈",
    bgImage: "/bg2.jpg",
    song: "/sounds/pipi-song.mp3",
    playerTitle: "Sweety Song",
    playerArtist: "Birthday Playlist",
    playerPhotos: Array.from({ length: 11 }, (_, i) => ref(`girl${i + 1}`)), // cycle on the music player
  },

  // ---- section 2 ----
  hero: {
    topLabel: "Happy Birthday · {nickname}",
    word1: "Happy",
    word2: "Birthday",
    showName: true,
    body:
      "wishing you a day filled with love, laughter, and all the happiness your heart can hold. May this year bring you endless joy and unforgettable memories. Happy Birthday!",
    footer: "Made for you",
    images: ["/ref/heart.jpg", ref("girl"), ...Array.from({ length: 10 }, (_, i) => ref(`girl${i + 2}`))],
  },

  // ---- section 3 ----
  notes: [
    { text: "Every butterfly escapes... except me. I've been happily in love with you, {nickname}, since day one. 🤍", accent: "#D98E7E" },
    { text: "Is butterfly ki tarah meri har khushi ka raasta bhi aakhir tum tak hi aakar rukta hai, {nickname}. 🫶", accent: "#C9A15E" },
    { text: "Tumne butterfly ko touch kiya... aur meri heartbeat phir se skip kar gayi, my beautiful girl. 😭❤️", accent: "#7E9C68" },
    { text: "Looks like you're really good at catching butterflies... no wonder you caught my heart so effortlessly. ❤️", accent: "#B27A94" },
    { text: "Happy Birthday to my favorite girl in the world! You own my whole heart forever, {nickname}. 🦋✨", accent: "#7C8FA6" },
  ],
  polaroids: [
    { src: ref("girl2"), caption: "Cutie 🥹" },
    { src: ref("girl3"), caption: "Baddie 😎" },
    { src: ref("girl4"), caption: "Pretty ✨" },
    { src: ref("girl5"), caption: "My Love 🤍" },
    { src: ref("girl6"), caption: "Sunshine ☀️" },
    { src: ref("girl7"), caption: "Angel 🪽" },
    { src: ref("girl8"), caption: "Beautiful 🌸" },
    { src: ref("girl9"), caption: "Dream Girl 💫" },
    { src: ref("girl10"), caption: "Queen 👑" },
    { src: ref("girl11"), caption: "Always You 🫶" },
  ],
  polaroidBg: "#d9d3c7",

  // ---- section 4 ----
  flipbook: {
    coverImage: ref("girl"),
    masthead: "VOUGUE",
    issue: "ISSUE NO.2026",
    subtitle: "THE STORY OF {NAME}",
    badge: "BIRTHDAY",
    code: "{NAME}2026B",
    backTitle: "Forever Yours",
    backSub: "with all my love ❤️",
    spreads: [
      { title: "EDITORIAL GALLERY", img: ref("girl1"), text: "Every frame, a little love letter." },
      { title: "WHO'S THAT GIRL?", img: ref("girl2"), text: "The one who makes ordinary days feel like a magazine cover." },
      { title: "THE INSTAGRAM QUEEN", img: ref("girl3"), text: "Effortless, glowing, and always camera-ready." },
      { title: "THINGS ABOUT YOU", img: ref("girl4"), text: "Your laugh, your kindness, and the way you light up a room." },
      { title: "12 THINGS I ADORE ABOUT YOU", img: ref("girl5"), text: "Your smile, your voice, your heart — and nine more I keep secret." },
      { title: "5 REASONS YOU OWN MY HEART", img: ref("girl6"), text: "One look was enough. The rest is history." },
      { title: "MY ONLY LOVE · HEART SPREAD", img: "/ref/heart.jpg", text: "Forever yours, {nickname}." },
      { title: "FAVOURITE MEMORY OF US", img: ref("girl7"), text: "The kind of day I would happily live again." },
      { title: "PHOTO DUMP & POLAROIDS", img: ref("girl8"), text: "Little moments, big feelings." },
      { title: "MY MESSAGE TO YOU", img: ref("girl9"), text: "Happy Birthday, my favourite girl in the world. 🤍" },
    ],
  },

  // ---- section 5 ----
  zoom: {
    col1: [ref("girl1"), ref("girl2"), ref("girl3"), ref("girl4")],
    col2: [ref("girl"), ref("girl5"), ref("girl6"), ref("girl7")],
    col3: [ref("girl8"), ref("girl9"), ref("girl10"), ref("girl11")],
  },

  // ---- section 6 ----
  scratch: {
    image: ref("girl"),
    line1: "Wishing you the best day",
    title: "Happy Birthday",
    message: "To the most beautiful soul, may your year ahead shine as brightly as your smile.",
  },

  // ---- section 7 ----
  mandala: {
    title: "Happy Birthday",
    bg: "#ffffff",
  },

  // ---- section 8 (public/last.html) ----
  finale: {
    avatar: ref("girl3"),
    contactName: "Pecha♥️",
    contactSub: "iMessage · online now",
    placeholder: "iMessage",
    dayLabel: "Today",
    readLabel: "Read",
    reaction: "❤️",
    footer: "for Pecha · with all my love",
    replayButton: "replay",
    typingSpeed: 26,
    pageTitle: "Happy Birthday Pecha♥️",
    messages: [
      "Happppyeee birthday Pecha ❤️",
      "ik last bday pr ek problem hogyi thi isliye ye wala bilkul special banana chahta hu,",
      "i hope ye dekh ke apke chotu se face pe ek badi si smile to aai hogi,",
      "nahi bhi aai to kal 11 baje se or surprises milna start ho jayengeee,",
      "Afterall m hito hu jiski responsibility h wo smile maintain krna 😭",
      "Happppyeee birthday Pecha 🫂",
    ],
  },

  // ---- floating tools (gallery / timeline / music) ----
  memories: [
    { image: ref("girl"), title: "A beautiful memory", caption: "A little moment worth remembering." },
    { image: ref("girl1"), title: "A lovely smile", caption: "Keep smiling and shining." },
    { image: ref("girl2"), title: "A special moment", caption: "Some moments stay in our hearts." },
    { image: ref("girl3"), title: "Forever memorable", caption: "More beautiful memories ahead." },
    { image: ref("girl4"), title: "A favorite memory", caption: "A small collection of happy moments." },
    { image: ref("girl5"), title: "Made with love", caption: "Celebrating you today and always." },
    { image: ref("girl6"), title: "Pure happiness", caption: "May your days stay this bright." },
    { image: ref("girl7"), title: "A moment to treasure", caption: "A memory to keep close." },
    { image: ref("girl8"), title: "Beautiful you", caption: "Keep being wonderfully you." },
    { image: ref("girl9"), title: "Another chapter", caption: "Here's to everything still to come." },
    { image: ref("girl10"), title: "A little magic", caption: "You make ordinary days special." },
    { image: ref("girl11"), title: "With love", caption: "Wishing you endless reasons to smile." },
  ],
  playlist: [
    { title: "Birthday song", src: "/sounds/pipi-song.mp3" },
    { title: "Add your second song", src: "/sounds/song-2.mp3" },
    { title: "Add your third song", src: "/sounds/song-3.mp3" },
  ],

  // =====================================================================
  // New feature sections (all editable from the admin panel).
  // The sample text below is generic — replace it with your own memories.
  // `unlockLocal` (optional) = "YYYY-MM-DDTHH:MM": visitors can't open the item before that time
  // (uses the time zone offset of the curtain countdown). The admin can always open it.
  // =====================================================================
  story: {
    title: "Our Story",
    sub: "Every chapter, with you",
    items: [
      { date: "The day we met", title: "Where it all began", text: "I didn't know it yet, but my life was about to get so much better.", image: ref("girl1") },
      { date: "Our first chat", title: "I couldn't stop smiling", text: "One message turned into hours, and hours into a habit I never want to break.", image: ref("girl2") },
      { date: "Our first time out", title: "Nervous and happy", text: "The kind of day I would happily live again.", image: ref("girl3") },
      { date: "The day I knew", title: "It was always you", text: "Somewhere between the laughter and the quiet, I knew.", image: ref("girl4") },
      { date: "Today", title: "Still choosing you", text: "Happy Birthday, {nickname}. The best chapters are still ahead.", image: ref("girl5") },
    ],
  },
  voice: {
    title: "A message just for you",
    note: "Put your headphones on and press play 🎧",
    audio: "/sounds/voice-message.mp3",
    image: ref("girl2"),
    unlockLocal: "",
    lockedText: "This message is still sealed 🔒",
  },
  letters: {
    title: "Open when…",
    sub: "Tap an envelope — but only when the moment is right",
    items: [
      { label: "Open when you miss me", text: "Close your eyes and think of my hug. I'm only a message away, and I'm always thinking of you.", unlockLocal: "" },
      { label: "Open when you're sad", text: "You are stronger, kinder and more loved than you know. This feeling will pass, and I'll be right here.", unlockLocal: "" },
      { label: "Open when you can't sleep", text: "Take a deep breath. Tomorrow is a new day, and I'm sending you the softest goodnight.", unlockLocal: "" },
      { label: "Open when you need a smile", text: "Remember our silliest moment? Yes, that one. 😂 I love you.", unlockLocal: "" },
      { label: "Time capsule — open on our next birthday", text: "If you're reading this, another year has passed and I'm still head over heels for you. 🤍", unlockLocal: "2027-12-06T00:00" },
    ],
    lockedText: "Sealed until",
  },
  jar: {
    title: "Reasons I love you",
    sub: "Tap the jar for a reason",
    reasons: [
      "The way you laugh at your own jokes before you finish them.",
      "How kind you are to everyone, even when no one is watching.",
      "Your smile — it fixes my worst days instantly.",
      "The way you care about the little things.",
      "You make ordinary days feel special.",
      "Your voice, especially when you're sleepy.",
      "You believe in me more than I do.",
      "Because with you, home is a person.",
    ],
    emptyText: "That's all of them for now… but I'll never run out. ♥",
  },
  jokes: {
    title: "Our inside jokes",
    sub: "Nobody else would get these",
    items: [
      { title: "The thing we always say", text: "Add the story behind it here.", image: ref("girl6") },
      { title: "That one nickname", text: "Add the story behind it here.", image: ref("girl7") },
      { title: "The funniest day ever", text: "Add the story behind it here.", image: ref("girl8") },
    ],
  },
  quiz: {
    title: "How well do you know us?",
    sub: "Answer honestly… I'm watching 👀",
    questions: [
      { q: "Where did we first meet?", a: "Add your answer", b: "Another place", c: "A third place", d: "A fourth place", answer: 1, note: "" },
      { q: "What's my favourite thing about you?", a: "Your smile", b: "Your laugh", c: "Your heart", d: "Everything", answer: 4, note: "Everything. Always everything." },
      { q: "Who said 'I love you' first?", a: "Me", b: "You", c: "Both at once", d: "Nobody — we just knew", answer: 2, note: "" },
    ],
    resultHigh: "Perfect! You know us better than anyone. ♥",
    resultMid: "Pretty good! Let's make more memories so you'll know the rest. 😘",
    resultLow: "Hmm… guess we need more dates to practise. I'm still yours. 🤍",
    nextButton: "Next",
    retryButton: "Try again",
  },
  hearts: {
    title: "Catch my hearts",
    sub: "Tap {goal} hearts to unlock a secret",
    goal: 15,
    speed: 1,
    emojis: ["❤️", "💖", "💗", "💘", "💝"],
    startButton: "Start",
    win: "You caught every heart… and you already had mine. ❤️",
  },
  hunt: {
    title: "Treasure hunt",
    sub: "Solve every clue to find your surprise",
    clues: [
      { clue: "Where we usually sit when we talk for hours? (one word)", answer: "home", reward: "Correct! One down 🗝️" },
      { clue: "The word I say most often to you?", answer: "love", reward: "Yes! 💖" },
      { clue: "The year we met? (type 4 digits)", answer: "2024", reward: "You remembered!" },
    ],
    placeholder: "Type your answer",
    checkButton: "Check",
    wrong: "Not quite — try again 😉",
    finalTitle: "You found it! 🎁",
    finalText: "Your surprise is waiting for you at: (write the place or plan here)",
    finalImage: ref("girl9"),
  },
  puzzle: {
    title: "Put us back together",
    sub: "Slide the tiles to finish the picture",
    image: ref("girl10"),
    size: 3,
    win: "Perfect fit — just like us. 🧩♥",
    shuffleButton: "Shuffle again",
  },
  stars: {
    title: "The sky the day we met",
    sub: "Every star was already pointing to you",
    date: "Add the date here",
    image: "",
    caption: "This is the sky the day my life got better.",
  },
  song: {
    title: "Our song",
    artist: "Made for us",
    audio: "/sounds/pipi-song.mp3",
    photos: [ref("girl1"), ref("girl3"), ref("girl5"), ref("girl7"), ref("girl9")],
    // t = second where the line starts
    lines: [
      { t: 0, text: "♪" },
      { t: 8, text: "Add the first lyric line here" },
      { t: 16, text: "Add the second line here" },
      { t: 24, text: "…and keep going 🎶" },
    ],
  },
  wishes: {
    title: "Make a wish",
    sub: "Write it, send it up like a lantern",
    placeholder: "I wish…",
    button: "Send my wish ✨",
    thanks: "Your wish is floating up to the stars ✨",
  },
  promises: {
    title: "My promises to you",
    sub: "Tick each one, then sign",
    items: [
      "I will always listen, even when I'm tired.",
      "I will make you laugh every single day.",
      "I will hold your hand through every storm.",
      "I will choose you, again and again.",
    ],
    from: "Me ♥",
    signButton: "Sign with love ✍️",
    signedText: "Signed with love",
  },
  gift: {
    title: "Your gift",
    sub: "Tap the box",
    layers: [
      { text: "Layer 1 — a tiny hint: it's something you'll love." },
      { text: "Layer 2 — it took me a long time to plan." },
      { text: "Layer 3 — almost there…" },
    ],
    finalTitle: "Surprise! 🎉",
    finalText: "Write your real gift or plan here.",
    finalImage: ref("girl11"),
  },
  candles: {
    title: "Make a wish & blow",
    sub: "Blow into your microphone — or tap the flames",
    count: 0, // 0 = use the age from the reveal section
    blowButton: "Blow 💨",
    micButton: "🎤 Use microphone",
    win: "Wish made! Happy Birthday, {nickname} 🎂",
  },

  // ---- which sections show, and in what order ----
  sectionOrder: [...SECTION_KEYS] as string[],
  sectionHidden: [] as string[],
};

export type SiteConfig = typeof defaultConfig;
