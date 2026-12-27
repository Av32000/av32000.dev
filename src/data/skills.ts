import Git from "../assets/icons/Git.svg";
import NodeJs from "../assets/icons/Node.Js.svg";
import JavaScript from "../assets/icons/JavaScript.svg";
import React from "../assets/icons/React.svg";
import Docker from "../assets/icons/Docker.svg";
import Rust from "../assets/icons/Rust.svg";
import Linux from "../assets/icons/Linux.svg";
import Jest from "../assets/icons/Jest.svg";
import Cloudflare from "../assets/icons/Cloudflare.svg";
import Tailwind from "../assets/icons/Tailwind.svg";

interface Skill {
  name: string;
  icon: ImageMetadata;
  content: string[];
}

export const itSkills: Skill[] = [
  {
    name: "Git",
    icon: Git,
    content: [
      "Complex and powerful, Git is one of my favorite tools. I use it since a long time in every project I start. I've read and watched a lot of books and tutorials to get to know it inside out.",
      "I still learn new features but I know most of the important ones very well.",
    ],
  },
  {
    name: "Node.Js",
    icon: NodeJs,
    content: [
      "I discovered Node.JS on Discord when I wanted to learn how to code bots.",
      "Today, I use it in many projects with libraries such as fastify for APIs, react for web, electron for software and so many others.",
      "This framework allowed me to discover my great passion for the backend technologies.",
    ],
  },
  {
    name: "JavaScript",
    icon: JavaScript,
    content: [
      "One of my favorite languages, both for its strange simplicity and for the way it works for everything (web, servers, software...).",
      "I use JavaScript in many projects and have a strong knowledge of its ecosystem.",
    ],
  },
  {
    name: "React",
    icon: React,
    content: [
      "Powerful and easy to use, React is my default framework for coding web interfaces. I use it whenever possible in all my projects and I prefer it to all others.",
    ],
  },
  {
    name: "Docker",
    icon: Docker,
    content: [
      "Docker is an essential tool for many companies. I use it regularly to learn how to use it in most cases as possible.",
      "Even if I'm not a pro, I know how it works and how to use it in the simplest cases.",
      "I play a lot with it on my Homelab and like the container philosophy.",
    ],
  },
  {
    name: "Rust",
    icon: Rust,
    content: [
      "Rust is my favorite language. I started learning it to improve my understanding of low-level programming concepts.",
      "Today I use it in almost all my new projects.",
      "I appreciate its modularity, allowing it to be used in many different cases, from web servers to command-line tools.",
    ],
  },
  {
    name: "Linux",
    icon: Linux,
    content: [
      "As an open source fan, Linux is my favorite operating system. It has replaced Windows for a long time on my computers.",
      "The more I use it, the less I support Windows. No more untimely updates, unmodifiable system files, trackers and bloatware. With Linux, I can choose and customize every part of my system to create an optimized environment.",
      '<span id="os-message"></span>',
    ],
  },
  {
    name: "Jest",
    icon: Jest,
    content: [
      "Like many developers, I don't like writing tests. But when it's necessary, Jest is the perfect tool. Easy to use and very efficient, it's always my first choice.",
    ],
  },
  {
    name: "Cloudflare",
    icon: Cloudflare,
    content: [
      "I've been using Cloudflare services every day for a while now. My domain is managed through Cloudflare, and I handle routing and fallback to my homelab using Workers and Tunnels.",
      "I like their infrastructure and use a lot of their services for my projects.",
    ],
  },
  {
    name: "Tailwind CSS",
    icon: Tailwind,
    content: [
      "Tailwind is my favorite css framework. It's very easy to use and includes all CSS functionalities.",
      "It unifies the design while making development simpler and faster.",
    ],
  },
];
