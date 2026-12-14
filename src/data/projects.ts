export type Project = {
  slug: string;
  name: string;
  category: "Products" | "Creative tech" | "Tools" | "Installations";
  tagline: string;
  summary: string;
  stack: string[];
  notes: [heading: string, body: string][];
  image?: string;
  imageAlt?: string;
  video?: string;
  videoAspect?: string;
  url?: string;
  source?: string;
  credit?: string;
  year?: string;
};

// Editorial order. The three lead projects also have bespoke covers on the home page.
export const projects: Project[] = [
  {
    slug: "linq",
    name: "LINQ",
    category: "Products",
    tagline: "Live music platform for DJs",
    summary:
      "I wanted a place where the local DJs I play alongside could put a night together, stream it and keep the set around after the crowd went home.",
    stack: ["Next.js", "TypeScript", "Cloudflare Stream", "R2", "FFmpeg"],
    url: "https://linq.dj/",
    video: "linq",
    notes: [
      [
        "One page for the whole night",
        "A flyer usually sends you elsewhere for tickets, elsewhere again for the stream, and leaves you digging through social posts for the recording. On LINQ the event page holds the lineup and tickets, then becomes a place to watch and chat. The recording lives alongside the artists who played.",
      ],
      [
        "Getting a set off the air",
        "A DJ can send video from OBS directly to LINQ or keep using Twitch. Cloudflare handles video delivery for native streams. A separate worker watches both kinds of source, repackages the existing audio and video with FFmpeg and uploads the recording in parts. Skipping a second encode preserves the original mix.",
      ],
      [
        "When the final message is late",
        "A thumbnail can arrive after the recording is already complete. The app treats those as separate updates so late artwork can’t put a finished set back on air. The worker keeps pending notifications on disk and gives active uploads time to finish during shutdown.",
      ],
    ],
  },
  {
    slug: "dealerrev",
    name: "DealerRev",
    category: "Products",
    tagline: "Dealership software · Team of three",
    credit: "One of three team members",
    summary:
      "I’m one of three people working on DealerRev. We’re building software for powersports dealers to keep sales, service, parts and financing on the same customer record.",
    stack: ["React", "Vite", "Next.js", "TypeScript", "PostgreSQL"],
    image: "dealerrev-dashboard.webp",
    video: "dealerrev",
    url: "https://www.dealerrev.ai/",
    notes: [
      [
        "One customer, several departments",
        "A rider might call about a bike, trade in another and come back months later for service. Each department needs a different view of that history. Our team’s product pairs department-specific queues with shared customer and vehicle records so staff can pick up the conversation.",
      ],
      [
        "Reviewing a follow-up",
        "DealerRev can draft a reply using the conversation so far. A salesperson can check it against the latest messages and edit the wording before sending. When the rider writes back, that new context matters more than an older draft.",
      ],
    ],
  },
  {
    slug: "wanderseat",
    name: "WanderSeat",
    category: "Products",
    tagline: "Travel discovery, planning and booking",
    summary:
      "I co-founded WanderSeat around the idea that finding a great trip should be as social as sharing one. Today you can go from a destination video to a map, an itinerary and a booking.",
    stack: ["Next.js", "AI SDK", "Mapbox", "Drizzle", "Duffel", "Nuitée"],
    video: "wanderseat",
    imageAlt: "WanderSeat’s homepage featuring Banff, Canada and a row of destination guides",
    url: "https://www.wanderseat.com/",
    notes: [
      [
        "Planning on the map",
        "The trip planner can put a route, hotel prices and places of interest directly on the map as you talk. A recommendation is easier to judge when you can see how far it is from the airport or the neighborhood you saved.",
      ],
      [
        "Keeping the handoff clear",
        "Flights and stays move from search results to a fresh provider quote, then through the provider’s payment form. Because a provider can accept a reservation before the local trip updates, booking status and the trip you see in your profile are tracked separately.",
      ],
    ],
  },
  {
    slug: "brainwave",
    name: "Brainwave Broadcasting",
    category: "Creative tech",
    tagline: "AI-generated television in Unity",
    summary:
      "What happens if you give Twitch chat a writers’ room? Brainwave turns audience prompts into episodes of Oddball Industries, an animated sitcom set inside a novelty sphere company.",
    stack: ["Unity", "C#", "Bun", "TypeScript", "Twitch", "Generative AI"],
    video: "brainwave",
    videoAspect: "16 / 9",
    imageAlt: "The eight employees of Oddball Industries posing for their branch photo in the pool hall",
    notes: [
      [
        "Keeping the cast in character",
        "Eight employees work at the last human-run branch of a company obsessed with efficiency. Viewers can pitch a theme in chat. A series bible gives the generator rules for each character, running jokes and secrets. Episode history helps it avoid recycling the last punchline.",
      ],
      [
        "From a script to a broadcast",
        "The generator delivers a package of dialogue, cues and assets. A Unity player stages the scenes and cuts between cameras. Separating writing from playback lets the station air one episode while the next one is still being made.",
      ],
      [
        "Programming the channel",
        "A scheduler builds the lineup from completed episodes. The station logs what actually aired, including breaks. Matching chat and viewer activity to that log, with a delay for the stream, feeds back into future scheduling.",
      ],
    ],
  },
  {
    slug: "fradiation-games",
    name: "Fradiation Games",
    category: "Creative tech",
    tagline: "A community arcade and Flash archive",
    summary:
      "I brought back the Flash portal I ran as a teenager. Now creators can publish browser games, players decide what gets released, and the original games still run in the vault.",
    image: "fradiation-games.jpg",
    stack: ["Next.js", "Ruffle", "Cloudflare Workers", "R2", "PostgreSQL"],
    url: "https://fradiation.games/",
    notes: [
      [
        "The first audience",
        "New submissions spend 48 hours in Containment, where people play and vote. Published games get a page for scores, updates and achievements called mutations. Creators can upload new builds and roll back to earlier versions.",
      ],
      [
        "Two generations of games",
        "Each new game runs on its own origin and can report scores through a small SDK. Ruffle runs the original SWF files in a modern browser, preserving the games I remember playing.",
      ],
    ],
  },
  {
    slug: "slowjam-stream",
    name: "SlowJam Stream",
    category: "Creative tech",
    tagline: "Live controls and Twitch overlays",
    summary:
      "A desktop control room for my DJ streams. I can run an overlay, keep track of the music and bring chat onto the screen while I’m at the decks.",
    imageAlt: "SlowJam Stream’s control panel with the program monitor, overlay library and scene controls using demo data",
    stack: ["Electron", "React", "TypeScript", "Twitch", "OBS"],
    notes: [
      [
        "Two sides of the booth",
        "The operator gets controls in an Electron window. OBS sees a dedicated browser source. That split keeps setup and adjustments off the broadcast while the overlay reacts to track changes in Rekordbox and activity from Twitch chat.",
      ],
      [
        "A place for regulars",
        "Emotes and customizable avatars let viewers participate visually. Their presence becomes part of the scene alongside the camera feed and the music.",
      ],
    ],
  },
  {
    slug: "memegenius",
    name: "memegeni.us",
    category: "Products",
    tagline: "A community-edited meme catalog",
    summary:
      "A place to look up the story behind a meme, make a new version and help correct the record.",
    stack: ["Next.js", "Drizzle", "PostgreSQL", "Sharp"],
    url: "https://memegeni.us/",
    notes: [
      [
        "From reference to remix",
        "Each entry pairs a template with its backstory. Members can suggest edits and vote on proposals. The same catalog powers an image and GIF maker, a public API and an arcade where two memes go head to head.",
      ],
    ],
  },
  {
    slug: "district-athletics",
    name: "District Athletics",
    url: "https://districtathletics.net/",
    category: "Products",
    tagline: "Community sports and league management",
    summary:
      "A community sports platform for players finding a game, coaches managing a roster and commissioners running a league.",
    stack: ["Next.js", "React", "PostgreSQL", "Drizzle", "Socket.IO", "Earthling UI"],
    image: "griddy.webp",
    video: "griddy",
    notes: [
      [
        "Three views of a game",
        "The Play, Coach and Organize apps put different tasks first. Players browse games, coaches coordinate teams and organizers manage the season. They share sign-in, league data, live messaging and a set of design tokens so the experience stays familiar across roles.",
      ],
    ],
  },
  {
    slug: "slowjam",
    name: "SlowJam",
    category: "Creative tech",
    tagline: "My home behind the decks",
    summary:
      "My DJ site brings mixes, show dates and my Twitch stream into a visual world shaped by the music.",
    stack: ["Next.js", "WebGL", "React Three Fiber"],
    url: "https://www.slowjam.dj/",
    video: "slowjam",
    notes: [
      [
        "Putting the set first",
        "The site pairs real-time visuals with players for hosted audio and embedded mixes. The stream connects listeners to the live show, while the archive keeps sets accessible between dates.",
      ],
    ],
  },
  {
    slug: "earthling-ui",
    name: "Earthling UI",
    category: "Tools",
    tagline: "An open-source component library",
    summary:
      "My collection of React components and theme utilities. You’re using it here whenever you change the site’s theme.",
    stack: ["React", "TypeScript", "Tailwind CSS", "Vite"],
    source: "https://github.com/earthling-collective/earthling-ui",
    video: "earthling-ui",
    year: "2025",
    notes: [
      [
        "Sharing the foundation",
        "Buttons, popovers and inputs use semantic colors. A theme can change how all of them look together. I can carry those interaction patterns between projects while giving each product its own palette.",
      ],
    ],
  },
  {
    slug: "landing-genius",
    name: "Landing Genius",
    category: "Tools",
    tagline: "AI-assisted landing page drafts",
    summary: "An early experiment in turning a short product brief into a working landing page.",
    stack: ["OpenAI", "Next.js", "Supabase", "Tailwind CSS"],
    image: "landinggenius.webp",
    video: "landinggenius",
    year: "2024",
    notes: [
      [
        "Giving the model a format",
        "You pick a page structure and voice. The model drafts copy and styling for those sections, and a template handles layout. That made it easy to compare several ways of pitching the same idea.",
      ],
    ],
  },
  {
    slug: "spin-to-win",
    name: "Spin to Win",
    category: "Installations",
    tagline: "A basketball-powered prize wheel",
    summary:
      "At AT&T’s Final Four installation, visitors spun a real basketball to set a digital prize wheel in motion.",
    stack: ["React", "Electron", "Vite", "TypeScript"],
    image: "swag-shop.webp",
    video: "swag-shop",
    year: "2024",
    notes: [
      [
        "Making a spin feel physical",
        "A sensor in the ball connected the visitor’s gesture to the animation on screen. A second version for Mountain Dew used a digital trigger for the same reveal.",
      ],
    ],
  },
  {
    slug: "easy-mesh-gradient",
    name: "Easy Mesh Gradient",
    category: "Tools",
    tagline: "A small gradient library",
    summary: "An npm package for laying out washes of color across a surface.",
    stack: ["TypeScript", "CSS"],
    url: "https://easy-mesh-gradient.stevenfrady.com/",
    video: "easy-mesh-gradient",
    year: "2023",
    notes: [
      [
        "Spacing the colors",
        "Easing functions distribute the color points. The result gives a developer a way to vary the composition without repositioning every stop by hand.",
      ],
    ],
  },
  {
    slug: "meteor-game",
    name: "AT&T Meteor Game",
    category: "Installations",
    tagline: "A touchscreen arcade installation",
    summary:
      "A short arcade game for AT&T events. Players defended Earth by tapping incoming asteroids on a large touchscreen.",
    stack: ["C#", "Unity"],
    video: "meteor-game",
    year: "2023",
    notes: [
      [
        "From screen to prize",
        "The same surface showed the action and took input, so people could walk up and start playing. A win triggered a physical prize dispenser at the event.",
      ],
    ],
  },
  {
    slug: "labctrl",
    name: "Lab Controller",
    category: "Tools",
    tagline: "Music-responsive studio lighting",
    summary:
      "A desktop app I made to control the LIFX lights in my office from the music playing on Spotify.",
    stack: ["Electron", "React", "Vite", "OpenAI"],
    source: "https://github.com/sFrady20/labctrl",
    year: "2022",
    notes: [
      [
        "What color is this track?",
        "I used the current track as input for a model that suggests a lighting palette. The controller then applies the colors to the bulbs around my desk.",
      ],
    ],
  },
  {
    slug: "road-to-greatness",
    name: "Buick Road to Greatness",
    category: "Installations",
    tagline: "An arcade runner for the Final Four",
    summary:
      "A 3D running game for Buick’s celebration of women athletes at the NCAA Women’s Final Four.",
    stack: ["C#", "Unity"],
    video: "road-to-greatness",
    year: "2022",
    notes: [
      [
        "One course, several sports",
        "The course changes sports as players move through it. Each stretch introduces a new set of obstacles while keeping the dodge-and-run controls familiar.",
      ],
    ],
  },
  {
    slug: "abundant",
    name: "Abundant Staffing Portal",
    category: "Products",
    tagline: "Hospital shift coordination",
    summary:
      "A back-office application for hospitals and the staffing teams that fill their open shifts.",
    stack: ["Next.js", "React", "Prisma"],
    year: "2022",
    notes: [
      [
        "One shift, two teams",
        "Hospital staff create and manage openings. The staffing company sees the same requests and assigns people to them, keeping the schedule and its coverage together.",
      ],
    ],
  },
  {
    slug: "homerunderby",
    name: "Capital One Home Run Derby",
    category: "Installations",
    tagline: "A motion-controlled baseball game",
    summary: "A real bat, a motion sensor and a stadium-sized swing in Unity.",
    stack: ["C#", "Unity"],
    video: "homerunderby",
    year: "2021",
    notes: [
      [
        "Timing the hit",
        "Visitors swing a sensor-equipped bat in front of a big screen. The game translates that motion into the on-screen swing so the crowd can follow the hit with the player.",
      ],
    ],
  },
  {
    slug: "drrandyross",
    name: "Dr. Randy Ross",
    category: "Products",
    tagline: "An author and speaker’s website",
    summary: "A website rebuild for author and speaker Dr. Randy Ross.",
    stack: ["Next.js", "React", "Prisma", "WordPress"],
    url: "https://drrandyross.com/",
    video: "drrandyross",
    year: "2021",
    notes: [
      [
        "Moving the site",
        "I moved the existing WordPress site to a custom Next.js implementation and continued to maintain the site as the author’s work evolved.",
      ],
    ],
  },
  {
    slug: "coke-juggle",
    name: "Coca-Cola Kick Ups",
    category: "Installations",
    tagline: "Live scoring for a soccer challenge",
    summary: "A live event game that puts a visitor’s soccer juggling streak on the big screen.",
    stack: ["React", "Electron", "TypeScript"],
    video: "coke-juggle",
    year: "2019",
    notes: [
      [
        "Keeping score in public",
        "A brand ambassador counts each touch while the player keeps the ball in the air. The display updates with the count so spectators can follow the streak.",
      ],
    ],
  },
  {
    slug: "juggle",
    name: "Verizon Kick Ups",
    category: "Installations",
    tagline: "A 3D soccer scoreboard",
    summary: "For Verizon’s version of Kick Ups, the scoreboard itself became the spectacle.",
    stack: ["Unity", "C#"],
    video: "juggle",
    year: "2019",
    notes: [
      [
        "Counting with motion",
        "Every successful juggle adds a ball to a 3D cascade behind the player. The longer the streak, the more movement fills the screen.",
      ],
    ],
  },
  {
    slug: "phonetopia",
    name: "Phonetopia",
    category: "Installations",
    tagline: "A walkable keyboard for Visible",
    summary:
      "An installation for Visible Wireless where typing a message meant moving across an oversized keyboard.",
    stack: ["Unity", "C#"],
    year: "2019",
    notes: [
      [
        "Typing with your feet",
        "The exhibit turned each physical key into an input for a Unity application. Visitors jumped between letters and watched their message appear on the display.",
      ],
    ],
  },
  {
    slug: "drexls",
    name: "Drexls",
    category: "Products",
    tagline: "Streaming apps for connected TVs",
    summary:
      "A white-label video platform for publishers distributing their libraries on Roku and Fire TV.",
    stack: ["BrightScript", "Kotlin", "PHP", "Roku", "Fire TV"],
    year: "2018",
    notes: [
      [
        "A library across devices",
        "The platform lets different publishers supply their own branding and video collections. Each TV app presents those collections through the controls and playback conventions of its platform.",
      ],
    ],
  },
];

export const featured = projects.slice(0, 3);

export function poster(project: Project) {
  return "/projects/" + (project.image ?? project.slug + ".webp");
}

export function projectPath(project: Project) {
  return "/work/" + project.slug;
}
