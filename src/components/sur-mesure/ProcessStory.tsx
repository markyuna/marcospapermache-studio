"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { MotionConfig, motion, useScroll, useSpring } from "framer-motion";

import { cn } from "@/lib/utils";

export type ProcessStep = {
  title: string;
  description: string;
  imageAlt: string;
};

// One real piece followed from sketch to wall. Same order as the
// `CustomCreationPage.steps` messages.
const IMAGES = [
  { src: "/process/cat-sketch.webp", position: "object-top" },
  { src: "/process/cat-structure.webp", position: "object-top" },
  { src: "/process/cat-relief.webp", position: "object-top" },
  { src: "/process/cat-colour.webp", position: "object-center" },
  { src: "/process/cat-framed.webp", position: "object-top" },
];
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Desktop: the picture stays in place and changes as the steps scroll past.
 * Smaller screens: each step carries its own picture.
 */
export default function ProcessStory({ steps }: { steps: ProcessStep[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start center", "end center"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-16 lg:grid-cols-2 lg:gap-24">
        <div className="hidden lg:block">
          <div className="sticky top-28 h-[calc(100vh-10rem)] max-h-[44rem] overflow-hidden rounded-[2rem] bg-espresso">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                aria-hidden={index !== active}
                className="absolute inset-0"
                initial={false}
                animate={{
                  opacity: index === active ? 1 : 0,
                  scale: index === active ? 1 : 1.08,
                }}
                transition={{ duration: 1, ease: EASE }}
              >
                <Image
                  src={IMAGES[index].src}
                  alt={step.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 50vw, 1px"
                  className={cn("object-cover", IMAGES[index].position)}
                />
              </motion.div>
            ))}
          </div>
        </div>

        <div className="relative lg:pl-12">
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 hidden w-px bg-espresso/15 lg:block"
          >
            <motion.div
              className="h-full w-full origin-top bg-brand-gold"
              style={{ scaleY: progress }}
            />
          </div>

          <ol ref={listRef} className="space-y-20 lg:space-y-0">
            {steps.map((step, index) => (
              <motion.li
                key={step.title}
                // A thin band at mid-screen decides which step is current.
                onViewportEnter={() => setActive(index)}
                viewport={{ margin: "-50% 0px -50% 0px" }}
                className="lg:flex lg:min-h-[65vh] lg:flex-col lg:justify-center"
              >
                {/* No clip-path reveal here: a fully clipped element never
                    counts as "in view", so it would stay hidden. */}
                <div className="relative mb-8 aspect-[3/4] overflow-hidden rounded-3xl bg-espresso lg:hidden">
                  <motion.div
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.15 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 1.1, ease: EASE }}
                  >
                    <Image
                      src={IMAGES[index].src}
                      alt={step.imageAlt}
                      fill
                      sizes="(min-width: 1024px) 1px, 100vw"
                      className={cn("object-cover", IMAGES[index].position)}
                    />
                  </motion.div>
                </div>

                <div
                  className={cn(
                    "transition-opacity duration-700",
                    index === active ? "lg:opacity-100" : "lg:opacity-40",
                  )}
                >
                  <span className="text-lg font-medium tabular-nums text-brand-gold">
                    {index + 1}
                  </span>
                  <h3 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-[#181512] md:text-4xl">
                    {step.title}
                  </h3>
                  <p className="mt-4 max-w-md text-lg leading-8 text-[#65574c]">
                    {step.description}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </MotionConfig>
  );
}
