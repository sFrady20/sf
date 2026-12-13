import { yearsOfExperience } from "@/vars";

export const origin = "https://www.stevenfrady.com";
export const role = "Senior creative developer & product builder";
export const email = "sfrady20@gmail.com";
export const resume = "https://resume.stevenfrady.com";
export const intro = `I’m a developer and designer in Fairfax, Virginia, with ${yearsOfExperience()}+ years of experience building interfaces, interactive installations and games.`;
export const practice =
  "AI writes much of the code in my recent projects. I focus on product direction, design and testing the result in the places I use it, from the DJ booth to the browser. I still write my GLSL shaders by hand.";

export const socials = [
  { label: "GitHub", href: "https://github.com/sFrady20" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/stevenfrady/" },
  { label: "X", href: "https://x.com/slowjamsteve" },
  { label: "SoundCloud", href: "https://soundcloud.com/slowjamsteve" },
  { label: "Dribbble", href: "https://dribbble.com/sfrady20" },
  { label: "Peerlist", href: "https://peerlist.io/sfrady20" },
  { label: "SlowJam", href: "https://www.slowjam.dj/" },
  { label: "LINQ", href: "https://linq.dj/@slowjamsteve" },
];

export const navigation = [
  { href: "/work", label: "Work" },
  { href: "/#about", label: "About" },
  { href: "/shaders", label: "Shaders" },
  { href: "/tools", label: "Tools" },
];

export const moreLinks = [
  { href: "/#experience", label: "Experience" },
  { href: "/uses", label: "Uses" },
  { href: "/colophon", label: "Colophon" },
];

export const person = {
  "@type": "Person",
  "@id": origin + "/#steven-frady",
  name: "Steven Frady",
  url: origin,
  jobTitle: "Senior Frontend Developer",
  description: intro,
  image: origin + "/portrait.png",
  email: "mailto:" + email,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Fairfax",
    addressRegion: "VA",
  },
  sameAs: socials.map((s) => s.href),
  knowsAbout: [
    "Frontend development",
    "Design systems",
    "React",
    "TypeScript",
    "Creative coding",
    "GLSL",
    "Unity",
    "Interactive installations",
    "AI-assisted development",
  ],
};
