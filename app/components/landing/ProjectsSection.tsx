"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  FaArrowUpRightFromSquare,
  FaCode,
  FaDatabase,
  FaReact,
} from "react-icons/fa6";
import {
  SiTypescript,
  SiFirebase,
  SiPython,
  SiRedis,
  SiDocker,
  SiTerraform,
  SiAmazonwebservices,
  SiFastify,
  SiSocketdotio,
  SiOpenapiinitiative,
  SiOpenai,
  SiNodedotjs,
  SiVite,
  SiFlask,
  SiNextdotjs,
  SiSupabase,
  SiPostgresql,
  SiTailwindcss,
  SiLeaflet,
  SiResend,
  SiVitest,
} from "react-icons/si";

import FlowingMenu, {
  type FlowingMenuItemData,
} from "@/app/components/shared/display/FlowingMenu";
import InfoTooltip from "@/app/components/shared/feedback/InfoTooltip";
import CollapsibleCard from "@/app/components/shared/ui/CollapsibleCard";

type TechTag = {
  icon: ReactElement;
  id: string;
  label: string;
  priority: number;
};

type ProjectLinks = {
  primaryUrl?: string;
  githubRepoUrl: string | null;
  infoUrl: string | null;
  deployedSiteUrl: string | null;
};

type TestimonialLinkData = {
  height: number;
  label: string;
  pdfUrl: string;
  thumbnail: string;
  width: number;
};

type ProjectItem = FlowingMenuItemData & {
  architectureLabel: string;
  architectureSummary: string;
  description: ReactNode;
  previewImage: string;
  projectType: string;
  tags: TechTag[];
  testimonialLinks?: TestimonialLinkData[];
} & ProjectLinks;

const FLOWING_MENU_VISIBLE_TAGS = {
  xl: 6,
  xxl: 8,
} as const;

type FlowingMenuVisibleTagCount =
  (typeof FLOWING_MENU_VISIBLE_TAGS)[keyof typeof FLOWING_MENU_VISIBLE_TAGS];

const getVisibleFlowingMenuTagCount = (
  viewportWidth: number,
): FlowingMenuVisibleTagCount => {
  if (viewportWidth >= 1600) {
    return FLOWING_MENU_VISIBLE_TAGS.xxl;
  }

  return FLOWING_MENU_VISIBLE_TAGS.xl;
};

const getFlowingMenuTagDisplay = (tags: TechTag[], visibleSlotCount: number) => {
  const sortedTags = [...tags]
    .map((tag, index) => ({ index, tag }))
    .sort((left, right) => {
      if (left.tag.priority === right.tag.priority) {
        return left.index - right.index;
      }

      return left.tag.priority - right.tag.priority;
    })
    .map(({ tag }) => tag);

  if (sortedTags.length <= visibleSlotCount) {
    return {
      hiddenCount: 0,
      hiddenTags: [] as TechTag[],
      visibleTags: sortedTags,
    };
  }

  const visibleTagCount = Math.max(visibleSlotCount - 1, 0);

  return {
    hiddenCount: sortedTags.length - visibleTagCount,
    hiddenTags: sortedTags.slice(visibleTagCount),
    visibleTags: sortedTags.slice(0, visibleTagCount),
  };
};

const getProjectCtas = ({ deployedSiteUrl, githubRepoUrl, infoUrl }: ProjectLinks) => {
  return [
    infoUrl
      ? {
          href: infoUrl,
          key: "info",
          label: "View Blog Post",
        }
      : null,
    githubRepoUrl
      ? {
          href: githubRepoUrl,
          key: "github",
          label: "View GitHub repo",
        }
      : null,
    deployedSiteUrl
      ? {
          href: deployedSiteUrl,
          key: "deployed",
          label: "Visit deployed site",
        }
      : null,
  ].filter((cta): cta is { href: string; key: string; label: string } => Boolean(cta));
};

const isExternalUrl = (href: string) => /^https?:\/\//.test(href);

const PROJECTS: ProjectItem[] = [
    {
    architectureLabel: "Next.js + Supabase",
    architectureSummary:
      "Next.js App Router combines server-rendered pages, server actions, and API routes with Supabase Auth, PostgreSQL row-level security, and Storage. IndexedDB supports local drafts and queued media for offline field use.",
    description: (
      <>
        Primap is the deployed web app for volunteers taking part in the{" "}
        <a
          href="https://janegoodall.org.sg/our-programmes-and-campaigns/wildlife-environment/raffles-banded-langur/"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          Raffles&apos; Banded Langur Citizen Science Programme
        </a>
        , continuing the work begun with{" "}
        <Link
          href="/blog/raffles-go-conservation"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          RafflesGo
        </Link>
        . Volunteers participating in the programme will use it to join survey walks,
        before submitting wildlife sightings and incident reports.
      </>
    ),
    deployedSiteUrl: "https://www.primap.app",
    githubRepoUrl: null,
    image: "/landing/Primap_RafflesBandedLangur.jpg",
    infoUrl: "/blog/primap-agentic-testing",
    primaryUrl: "https://www.primap.app",
    linkTarget: "_blank" as const,
    previewImage: "/landing/Primap.png",
    projectType: "Full-Stack Project",
    tags: [
      {
        icon: <FaReact className="h-4 w-4" />,
        id: "react",
        label: "React",
        priority: 2,
      },
      {
        icon: <SiNextdotjs className="h-4 w-4" />,
        id: "nextjs",
        label: "Next.js",
        priority: 1,
      },
      {
        icon: <SiTypescript className="h-4 w-4" />,
        id: "typescript",
        label: "TypeScript",
        priority: 3,
      },
      {
        icon: <SiSupabase className="h-4 w-4" />,
        id: "supabase",
        label: "Supabase",
        priority: 4,
      },
      {
        icon: <SiPostgresql className="h-4 w-4" />,
        id: "postgresql",
        label: "PostgreSQL",
        priority: 5,
      },
      {
        icon: <SiTailwindcss className="h-4 w-4" />,
        id: "tailwindcss",
        label: "Tailwind CSS",
        priority: 6,
      },
      {
        icon: <SiLeaflet className="h-4 w-4" />,
        id: "leaflet",
        label: "Leaflet",
        priority: 7,
      },
      {
        icon: <FaDatabase className="h-4 w-4" />,
        id: "indexeddb",
        label: "IndexedDB",
        priority: 8,
      },
      {
        icon: <SiResend className="h-4 w-4" />,
        id: "resend",
        label: "Resend",
        priority: 9,
      },
      {
        icon: <SiVitest className="h-4 w-4" />,
        id: "vitest",
        label: "Vitest",
        priority: 10,
      },
    ],
    text: "Primap",
  },
  {
    architectureLabel: "Microservices Architecture",
    architectureSummary:
      "A gateway-centric system split into dedicated user, question, matching, collaboration, history, and AI services, coordinated with Redis and deployed locally via Docker Compose and on AWS with Terraform-managed infrastructure.",
    description: (
      <>
        A real-time technical interview prep platform that matches peers by topic
        and difficulty, launches shared coding sessions, and preserves per-user
        session history. It was also designed for scalable cloud deployment, with
        load-balanced AWS infrastructure provisioned through Terraform as
        Infrastructure as Code. That deployment has since been torn down because
        grading for NUS{" "}
        <a
          href="https://nusmods.com/courses/CS3219/software-engineering-principles-and-patterns"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          CS3219
        </a>{" "}
        had concluded.
      </>
    ),
    deployedSiteUrl: null,
    githubRepoUrl: "https://github.com/CS3219-AY2526S2/peerprep-g18",
    image: "/landing/PeerPrep_Banner.png",
    infoUrl: "/blog/peer-prep-system-design",
    link: "/blog/peer-prep-system-design",
    previewImage: "/landing/PeerPrep.png",
    projectType: "Full-Stack Project",
    tags: [
      {
        icon: <FaReact className="h-4 w-4" />,
        id: "react",
        label: "React",
        priority: 1,
      },
      {
        icon: <SiNodedotjs className="h-4 w-4" />,
        id: "nodejs",
        label: "Node.js",
        priority: 10,
      },
      {
        icon: <SiDocker className="h-4 w-4" />,
        id: "docker",
        label: "Docker",
        priority: 2,
      },
      {
        icon: <SiAmazonwebservices className="h-4 w-4" />,
        id: "aws",
        label: "AWS",
        priority: 3,
      },
      {
        icon: <SiTerraform className="h-4 w-4" />,
        id: "terraform",
        label: "Terraform",
        priority: 4,
      },
      {
        icon: <SiRedis className="h-4 w-4" />,
        id: "redis",
        label: "Redis",
        priority: 5,
      },
      {
        icon: <SiFirebase className="h-4 w-4" />,
        id: "firebase",
        label: "Firebase",
        priority: 6,
      },
      {
        icon: <SiSocketdotio className="h-4 w-4" />,
        id: "socket-io",
        label: "Socket.IO",
        priority: 7,
      },
      {
        icon: <SiTypescript className="h-4 w-4" />,
        id: "typescript",
        label: "TypeScript",
        priority: 8,
      },
      {
        icon: <SiPython className="h-4 w-4" />,
        id: "python",
        label: "Python",
        priority: 9,
      },
    ],
    text: "Peer Prep",
  },
  {
    architectureLabel: "Modular Monolith Architecture",
    architectureSummary:
      "Single-page React app talks to a single Fastify API application. Firebase Auth, Firestore, and Storage are external platform services used by the system.",
    description: (
      <>
        A conservation operations platform built to support the{" "}
        <a
          href="https://janegoodall.org.sg/our-programmes-and-campaigns/wildlife-environment/raffles-banded-langur/"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          Raffles&apos; Banded Langur Citizen Science Programme
        </a>
        , covering volunteer onboarding, training-gated survey signup, trail
        execution, and wildlife sighting reporting. The project also involved{" "}
        <span className="rounded-[0.35rem] bg-[color:var(--site-accent-strong)] px-1.5 py-0.5 text-[color:var(--site-text-strong)]">
          requirement analysis through close stakeholder collaboration
        </span>{" "}
        with{" "}
        <a
          href="https://www.dbs.nus.edu.sg/dr-andie-ang-2/"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          Dr. Andie Ang
        </a>
        . Its React SPA supports low-connectivity field use with offline draft
        and media sync, while a single Fastify backend enforces RBAC and keeps
        the frontend contract-safe through generated OpenAPI clients.
      </>
    ),
    deployedSiteUrl: null,
    githubRepoUrl: "https://github.com/CS3213-2026-spring/rafflesgo-group-11",
    image: "/landing/RafflesGo_Banner.jpg",
    infoUrl: "/blog/raffles-go-conservation",
    link: "/blog/raffles-go-conservation",
    previewImage: "/landing/RafflesGo.png",
    projectType: "Full-Stack Project",
    tags: [
      {
        icon: <FaReact className="h-4 w-4" />,
        id: "react",
        label: "React",
        priority: 1,
      },
      {
        icon: <SiVite className="h-4 w-4" />,
        id: "vite",
        label: "Vite",
        priority: 6,
      },
      {
        icon: <SiTypescript className="h-4 w-4" />,
        id: "typescript",
        label: "TypeScript",
        priority: 5,
      },
      {
        icon: <SiFastify className="h-4 w-4" />,
        id: "fastify",
        label: "Fastify",
        priority: 2,
      },
      {
        icon: <SiOpenapiinitiative className="h-4 w-4" />,
        id: "openapi",
        label: "OpenAPI",
        priority: 3,
      },
      {
        icon: <SiFirebase className="h-4 w-4" />,
        id: "firebase",
        label: "Firebase",
        priority: 4,
      },
    ],
    testimonialLinks: [
      {
        height: 869,
        label: "View Dr. Andie's Testimonial",
        pdfUrl: "/testimonial/Testimonial%20Letter%20by%20Andie%20Ang.pdf",
        thumbnail: "/landing/Testimonial%20Thumbnail%20for%20RafflesGo_1.png",
        width: 784,
      },
      {
        height: 590,
        label: "View Prof. Rigger's Testimonial",
        pdfUrl: "/testimonial/Testimonial%20Letter%20by%20Manuel%20Rigger.pdf",
        thumbnail: "/landing/Testimonial%20Thumbnail%20for%20RafflesGo_2.png",
        width: 584,
      },
    ],
    text: "Raffles Go",
  },
  {
    architectureLabel: "Autonomous Research Architecture",
    architectureSummary:
      "A Python controller gives an AI coding agent one bounded hypothesis at a time, evaluates isolated candidates with configured commands, applies a metric-based approval rule, and records experiment state.",
    description: (
      <>
        An open-source experiment controller inspired by{" "}
        <a
          href="https://github.com/karpathy/autoresearch"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          Andrej Karpathy&apos;s autoresearch
        </a>
        . Sentinel was first developed for my{" "}
        <a
          href="https://www.sneakyowl.net/blog/autoresearch-chess"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          autoresearch-chess project
        </a>
        ; I extracted its reusable controller so other machine learning and
        algorithm-optimization projects can use their own repeatable evaluators.
        A simple maze pathfinder example demonstrates how to define an
        evaluatable problem setup. The controller currently uses the Codex SDK.
      </>
    ),
    deployedSiteUrl: null,
    githubRepoUrl: "https://github.com/Shamanbenny/autoresearch-sentinel",
    image: "/landing/AutoresearchSentinel.png",
    infoUrl: null,
    link: "https://github.com/Shamanbenny/autoresearch-sentinel",
    previewImage: "/landing/AutoresearchSentinel.png",
    projectType: "Open-source Project",
    tags: [
      {
        icon: <SiPython className="h-4 w-4" />,
        id: "python",
        label: "Python",
        priority: 1,
      },
      {
        icon: <SiOpenai className="h-4 w-4" />,
        id: "codex-sdk",
        label: "Codex SDK",
        priority: 2,
      },
    ],
    text: "Autoresearch Sentinel",
  },
  {
    architectureLabel: "Client-Server Architecture",
    architectureSummary:
      "The original deployed chess system split responsibilities between a Flask API for move generation and a separate Next.js frontend that rendered the playable UI.",
    description: (
      <>
        The original public chess project: a browser-based interface backed by
        manually iterated engine versions exposed through a Flask API. That
        standalone backend no longer exists as its own live repository, so this{" "}
        <a
          href="https://github.com/Shamanbenny/autoresearch-chess/blob/4b3a3a13a811314241e50b7dd9f7880e4f14da92/README.md"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          archived commit
        </a>{" "}
        is now the clearest reference for the `chess-flask` phase. It represents
        the manual Python era where the engine evolved from legal move
        generation into stronger search heuristics before the project later
        split into a separate autonomous research codebase. The work followed an
        iterative build approach inspired by Sebastian Lague&apos;s{" "}
        <a
          href="https://www.youtube.com/watch?v=U4ogK0MIzqk"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          Coding Adventure: Chess
        </a>
        .
      </>
    ),
    deployedSiteUrl: "/chess",
    githubRepoUrl:
      "https://github.com/Shamanbenny/autoresearch-chess/blob/4b3a3a13a811314241e50b7dd9f7880e4f14da92/README.md",
    image: "/landing/ChessFlask.jpg",
    infoUrl: "/blog/chess-flask-coding-adventure",
    link: "/blog/chess-flask-coding-adventure",
    previewImage: "/landing/ChessFlask.jpg",
    projectType: "Backend Project",
    tags: [
      {
        icon: <SiPython className="h-4 w-4" />,
        id: "python",
        label: "Python",
        priority: 1,
      },
      {
        icon: <SiFlask className="h-4 w-4" />,
        id: "flask",
        label: "Flask",
        priority: 2,
      },
      {
        icon: <FaReact className="h-4 w-4" />,
        id: "react",
        label: "React",
        priority: 3,
      },
      {
        icon: <SiTypescript className="h-4 w-4" />,
        id: "typescript",
        label: "TypeScript",
        priority: 4,
      },
    ],
    text: "Chess Flask",
  },
  {
    architectureLabel: "Autonomous Research Architecture",
    architectureSummary:
      "A Dockerized C#/.NET 8 chess API shares engine code with a local testing harness, while a Python orchestration layer runs constrained autonomous experiments against a fixed Stockfish baseline.",
    description: (
      <>
        An autonomous improvement workflow for Chess Engines, serving as the follow-up 
        project that split away from the earlier{" "}
        <a
          href="https://github.com/Shamanbenny/autoresearch-chess/blob/4b3a3a13a811314241e50b7dd9f7880e4f14da92/README.md"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          chess-flask
        </a>{" "}
        phase. Instead of manually evolving a Flask engine for the portfolio site, 
        this version rebuilds the serving path around a
        Dockerized C#/.NET 8 backend and adds a Python-run experiment loop that
        clones engine versions, evaluates them against fixed Stockfish tests,
        and keeps only approved improvements, inspired by{" "}
        <a
          href="https://github.com/karpathy/autoresearch"
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--site-accent)] underline decoration-[color:var(--site-accent-soft)] underline-offset-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)]"
        >
          Autoresearch
        </a>
        .
      </>
    ),
    deployedSiteUrl: "/chess",
    githubRepoUrl: "https://github.com/Shamanbenny/autoresearch-chess",
    image: "/landing/AutoresearchChess.jpg",
    infoUrl: "/blog/autoresearch-chess",
    link: "https://github.com/Shamanbenny/autoresearch-chess",
    previewImage: "/landing/AutoresearchChess.jpg",
    projectType: "Backend Project",
    tags: [
      {
        icon: <FaCode className="h-4 w-4" />,
        id: "csharp-dotnet",
        label: "C# / .NET 8",
        priority: 1,
      },
      {
        icon: <SiDocker className="h-4 w-4" />,
        id: "docker",
        label: "Docker",
        priority: 2,
      },
      {
        icon: <SiOpenai className="h-4 w-4" />,
        id: "codex-sdk",
        label: "Codex SDK",
        priority: 3,
      },
      {
        icon: <SiPython className="h-4 w-4" />,
        id: "python",
        label: "Python",
        priority: 4,
      },
      {
        icon: <FaReact className="h-4 w-4" />,
        id: "react",
        label: "React",
        priority: 5,
      },
      {
        icon: <SiTypescript className="h-4 w-4" />,
        id: "typescript",
        label: "TypeScript",
        priority: 6,
      },
    ],
    text: "Autoresearch Chess",
  },
].map((project) => ({
  ...project,
  link: project.primaryUrl ?? project.infoUrl ?? project.githubRepoUrl ?? undefined,
}));

const PROJECTS_DESKTOP_HEIGHT_CLASS = "lg:min-h-[34rem] xl:h-[750px] xxl:h-[875px]";

const TestimonialLink = ({
  testimonial,
}: {
  testimonial: TestimonialLinkData;
}) => {
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const suppressPreviewRef = useRef(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => {
        if (!suppressPreviewRef.current) {
          setIsPreviewVisible(true);
        }
      }}
      onMouseLeave={() => {
        suppressPreviewRef.current = false;
        setIsPreviewVisible(false);
      }}
    >
    <a
      href={testimonial.pdfUrl}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        event.preventDefault();
        suppressPreviewRef.current = true;
        event.currentTarget.blur();
        flushSync(() => setIsPreviewVisible(false));
        window.open(testimonial.pdfUrl, "_blank", "noopener,noreferrer");
      }}
      onFocus={() => {
        if (!suppressPreviewRef.current) {
          setIsPreviewVisible(true);
        }
      }}
      onBlur={() => setIsPreviewVisible(false)}
      className="inline-flex items-center gap-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)] focus-visible:text-[color:var(--site-accent-soft)]"
    >
      {testimonial.label}
      <FaArrowUpRightFromSquare className="h-3.5 w-3.5" />
    </a>
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-[calc(100%+0.75rem)] left-1/2 z-20 w-fit max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-[14px] border border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-elevated)] p-2 shadow-[0_18px_45px_rgba(0,0,0,0.3)] transition-opacity duration-150 ${isPreviewVisible ? "opacity-100" : "opacity-0"}`}
    >
      <Image
        src={testimonial.thumbnail}
        alt=""
        width={testimonial.width}
        height={testimonial.height}
        sizes="260px"
        className="h-[360px] w-auto max-w-[calc(100vw-2rem)] rounded-[9px]"
      />
    </span>
    </span>
  );
};

const ProjectPreviewCard = ({
  project,
  framed = true,
}: {
  project: ProjectItem;
  framed?: boolean;
}) => {
  const ctas = getProjectCtas(project);
  const preview = (
    <div className="relative aspect-video w-full bg-[color:var(--site-bg)]">
      <Image
        src={project.previewImage}
        alt={`${project.text} preview slide`}
        fill
        priority
        sizes="(max-width: 1279px) 100vw, 58vw"
        className="object-cover"
      />
    </div>
  );

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-[26px] ${
        framed ? `site-surface-card p-3 sm:p-4 lg:p-5 ${PROJECTS_DESKTOP_HEIGHT_CLASS}` : ""
      }`}
    >
      <div className="relative overflow-hidden rounded-[20px] border border-[color:var(--site-border)] bg-[color:var(--site-bg-soft)]">
        <div className="absolute right-3 top-3 z-10">
          <InfoTooltip
            ariaLabel={`${project.text} architecture`}
            className="inline-flex items-center gap-2 rounded-full border border-[color:rgba(255,255,255,0.2)] bg-[color:rgba(12,18,16,0.78)] px-3 py-1.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--site-text-strong)] backdrop-blur"
            panelClassName="border border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-elevated)] text-[color:var(--site-text-muted)] shadow-[0_18px_45px_rgba(0,0,0,0.28)]"
            preferredPlacement="left"
            trigger={<button type="button">{project.architectureLabel}</button>}
          >
            {project.architectureSummary}
          </InfoTooltip>
        </div>
        {project.primaryUrl ? (
          <Link
            href={project.primaryUrl}
            target={isExternalUrl(project.primaryUrl) ? "_blank" : undefined}
            rel={isExternalUrl(project.primaryUrl) ? "noreferrer" : undefined}
            aria-label={`Visit ${project.text}`}
            className="block"
          >
            {preview}
          </Link>
        ) : preview}
      </div>
      <footer
        className="relative mt-3 flex flex-1 flex-col rounded-[20px] border border-[color:var(--site-border)] bg-[color:var(--site-bg-soft)] p-4 sm:p-5"
      >
        <div className="flex flex-1 flex-col">
          <div className="mb-4 flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span
                key={`${project.text}-${tag.id}`}
                className="inline-flex items-center gap-2 rounded-full border border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-strong)] px-3 py-1.5 text-[0.78rem] font-medium text-[color:var(--site-text-strong)]"
              >
                <span className="text-[color:var(--site-accent-soft)]">{tag.icon}</span>
                {tag.label}
              </span>
            ))}
          </div>
          <p className="w-full text-[0.94rem] leading-7 text-[color:var(--site-text-strong)] sm:text-[0.98rem]">
            {project.description}
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-2 pt-5 text-[0.9rem] font-semibold text-[color:var(--site-accent)]">
          {ctas.map((cta, index) => (
            <div key={`${project.text}-${cta.key}`} className="contents">
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className="text-[0.7rem] text-[color:var(--site-text-faint)]"
                >
                  •
                </span>
              ) : null}
              <a
                href={cta.href}
                target={isExternalUrl(cta.href) ? "_blank" : undefined}
                rel={isExternalUrl(cta.href) ? "noreferrer" : undefined}
                className="inline-flex items-center gap-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)] focus-visible:text-[color:var(--site-accent-soft)]"
              >
                {cta.label}
                <FaArrowUpRightFromSquare className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
          {project.testimonialLinks?.map((testimonial, index) => (
            <div key={testimonial.pdfUrl} className="contents">
              {ctas.length > 0 || index > 0 ? (
                <span
                  aria-hidden="true"
                  className="text-[0.7rem] text-[color:var(--site-text-faint)]"
                >
                  •
                </span>
              ) : null}
              <TestimonialLink
                testimonial={testimonial}
              />
            </div>
          ))}
        </div>
      </footer>
    </article>
  );
};

const MobileProjectCollapsibleCard = ({ project }: { project: ProjectItem }) => {
  const ctas = getProjectCtas(project);

  return (
    <CollapsibleCard
      title={project.text}
      eyebrow={project.projectType}
      stackedToggle
      headerContent={
        <div className="overflow-hidden">
          <div className="relative aspect-video w-full bg-[color:var(--site-bg-soft)]">
            <Image
              src={project.previewImage}
              alt={`${project.text} preview slide`}
              fill
              priority
              sizes="(max-width: 1279px) 100vw, 58vw"
              className="object-cover"
            />
          </div>
          <div className="border-t border-[color:var(--site-border)]" />
        </div>
      }
    >
      <div className="relative rounded-[20px] border border-[color:var(--site-border)] bg-[color:var(--site-bg-soft)] p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap gap-2">
          {project.tags.map((tag) => (
            <span
              key={`${project.text}-${tag.id}`}
              className="inline-flex items-center gap-2 rounded-full border border-[color:var(--site-accent-border-soft)] bg-[color:var(--site-bg-strong)] px-3 py-1.5 text-[0.78rem] font-medium text-[color:var(--site-text-strong)]"
            >
              <span className="text-[color:var(--site-accent-soft)]">{tag.icon}</span>
              {tag.label}
            </span>
          ))}
        </div>
        <p className="w-full text-[0.94rem] leading-7 text-[color:var(--site-text-strong)] sm:text-[0.98rem]">
          {project.description}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2 text-[0.9rem] font-semibold text-[color:var(--site-accent)]">
          {ctas.map((cta, index) => (
            <div key={`${project.text}-${cta.key}`} className="contents">
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className="text-[0.7rem] text-[color:var(--site-text-faint)]"
                >
                  •
                </span>
              ) : null}
              <a
                href={cta.href}
                target={isExternalUrl(cta.href) ? "_blank" : undefined}
                rel={isExternalUrl(cta.href) ? "noreferrer" : undefined}
                className="inline-flex items-center gap-2 transition-colors duration-150 hover:text-[color:var(--site-accent-soft)] focus-visible:text-[color:var(--site-accent-soft)]"
              >
                {cta.label}
                <FaArrowUpRightFromSquare className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
          {project.testimonialLinks?.map((testimonial, index) => (
            <div key={testimonial.pdfUrl} className="contents">
              {ctas.length > 0 || index > 0 ? (
                <span
                  aria-hidden="true"
                  className="text-[0.7rem] text-[color:var(--site-text-faint)]"
                >
                  •
                </span>
              ) : null}
              <TestimonialLink
                testimonial={testimonial}
              />
            </div>
          ))}
        </div>
      </div>
    </CollapsibleCard>
  );
};

const ProjectsSection = () => {
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [visibleFlowingMenuTagCount, setVisibleFlowingMenuTagCount] =
    useState<FlowingMenuVisibleTagCount>(FLOWING_MENU_VISIBLE_TAGS.xl);

  const activeProject = PROJECTS[activeProjectIndex];

  useEffect(() => {
    const updateVisibleFlowingMenuTagCount = () => {
      setVisibleFlowingMenuTagCount(getVisibleFlowingMenuTagCount(window.innerWidth));
    };

    updateVisibleFlowingMenuTagCount();
    window.addEventListener("resize", updateVisibleFlowingMenuTagCount);

    return () => window.removeEventListener("resize", updateVisibleFlowingMenuTagCount);
  }, []);

  return (
    <section
      id="projects"
      className="mx-auto scroll-mt-[10px] pb-10
        max-sm:w-[300px] max-xs:w-[230px] sm:w-[560px] md:w-[680px]
        lg:w-[910px] xl:w-[1160px] xxl:w-[1480px]"
    >
      <h1
        className="site-section-heading z-[6] mx-auto mb-3 w-[90%] border-b-2 pt-5 text-center text-[1.4rem]
          max-lg:pt-3 lg:text-[1.8rem] xl:mb-5 xl:text-[2rem] xxl:text-[2.4rem]"
      >
        Projects
      </h1>
      <div className="grid gap-5 xl:hidden">
        {PROJECTS.map((project) => (
          <MobileProjectCollapsibleCard key={project.text} project={project} />
        ))}
      </div>

      <div
        className="hidden gap-7 xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      >
        <ProjectPreviewCard project={activeProject} />

        <div
          className={`site-surface-card min-h-0 overflow-hidden rounded-[26px]
            ${PROJECTS_DESKTOP_HEIGHT_CLASS}`}
        >
          <FlowingMenu<ProjectItem>
            items={PROJECTS}
            speed={5}
            bgColor="var(--site-bg-elevated)"
            borderColor="var(--site-border)"
            marqueeBgColor="var(--site-accent)"
            marqueeTextColor="var(--site-selection-text)"
            textColor="var(--site-text-strong)"
            onItemHover={setActiveProjectIndex}
            onItemLeave={() => undefined}
            renderItemContent={(item, index) => {
              const isActive = activeProjectIndex === index;
              const { hiddenCount, hiddenTags, visibleTags } = getFlowingMenuTagDisplay(
                item.tags,
                visibleFlowingMenuTagCount,
              );

              return (
                <div
                  className={`flex w-full flex-col items-start gap-3 px-4 py-5 text-left
                    sm:px-5 lg:px-6 ${isActive ? "text-[color:var(--site-accent-soft)]" : ""}`}
                >
                  <div>
                    <p className="text-[0.9rem] uppercase tracking-[0.18em] text-[color:var(--site-text-muted)]">
                      {item.projectType}
                    </p>
                    <h3 className="pt-1 text-[1.15rem] font-semibold uppercase tracking-[0.08em] sm:text-[1.35rem]">
                      {item.text}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {visibleTags.map((tag) => (
                      <span
                        key={`${item.text}-${tag.id}-icon`}
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border text-[0.95rem]
                          ${
                            isActive
                              ? "border-[color:rgba(110,231,183,0.5)] bg-[color:rgba(16,185,129,0.14)] text-[color:var(--site-accent-soft)]"
                              : "border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-strong)] text-[color:var(--site-text-muted)]"
                          }`}
                        aria-label={tag.label}
                        title={tag.label}
                      >
                        {tag.icon}
                      </span>
                    ))}
                    {hiddenCount > 0 ? (
                      <span
                        className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-2 text-[0.82rem] font-semibold
                          ${
                            isActive
                              ? "border-[color:rgba(110,231,183,0.5)] bg-[color:rgba(16,185,129,0.14)] text-[color:var(--site-accent-soft)]"
                              : "border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-strong)] text-[color:var(--site-text-muted)]"
                          }`}
                        aria-label={`${hiddenCount} more technologies`}
                        title={hiddenTags.map((tag) => tag.label).join(", ")}
                      >
                        +{hiddenCount}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            }}
          />
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;
