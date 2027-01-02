// src/components/sculptures/AtelierTitle.tsx

"use client";

import { MotionConfig, motion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Workshop title: each word rises out of a mask when the section comes into
 * view, then light keeps passing over the last one (see `.title-glint`).
 */
export default function AtelierTitle({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);

  return (
    <MotionConfig reducedMotion="user">
      <motion.h2
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        transition={{ staggerChildren: 0.14 }}
        className="mt-4 text-4xl font-semibold leading-[1.04] tracking-[-0.045em] text-[#f5ece0] md:text-5xl lg:text-6xl"
      >
        {words.map((word, index) => (
          <span key={`${word}-${index}`}>
            {/* The padding keeps accents and letter tails inside the mask. */}
            <span className="-mx-[0.06em] -my-[0.16em] inline-block overflow-hidden px-[0.06em] py-[0.16em] align-bottom">
              <motion.span
                variants={{ hidden: { y: "130%" }, visible: { y: "0%" } }}
                transition={{ duration: 1, ease: EASE }}
                className={`inline-block ${
                  index === words.length - 1 ? "title-glint pr-[0.06em]" : ""
                }`}
              >
                {word}
              </motion.span>
            </span>
            {index < words.length - 1 ? " " : null}
          </span>
        ))}
      </motion.h2>
    </MotionConfig>
  );
}
