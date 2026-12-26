"use client";

import { useRef } from "react";
import {
  MotionConfig,
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

function Word({
  word,
  progress,
  range,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

/** The statement lights up word by word as it crosses the screen. */
export default function ApproachStatement({
  text,
  values,
}: {
  text: string;
  values: string[];
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.5"],
  });
  const words = text.split(" ");

  return (
    <MotionConfig reducedMotion="user">
      <h2
        ref={ref}
        className="max-w-5xl text-balance text-3xl font-semibold leading-[1.2] tracking-[-0.035em] text-[#181512] md:text-5xl lg:text-6xl lg:leading-[1.15]"
      >
        {words.map((word, index) => (
          <Word
            key={`${word}-${index}`}
            word={word}
            progress={scrollYProgress}
            range={[index / words.length, (index + 1) / words.length]}
          />
        ))}
      </h2>

      <ul className="mt-16 grid gap-x-8 gap-y-8 sm:grid-cols-2 md:mt-24 lg:grid-cols-4">
        {values.map((value, index) => (
          <li key={value} className="relative pt-5">
            <motion.span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-px origin-left bg-brand-gold/50"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                duration: 1,
                delay: index * 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
            <span className="text-lg font-medium text-[#3d332b]">{value}</span>
          </li>
        ))}
      </ul>
    </MotionConfig>
  );
}
