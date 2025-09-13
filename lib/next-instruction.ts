function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function coerceYears(y: number | string | undefined) {
  if (typeof y === "number") return y;
  if (!y) return 0;
  const n = parseFloat(String(y));
  return Number.isFinite(n) ? n : 0;
}

function calcDifficultyBounds(years: number) {
  if (years <= 1) return [1, 2] as const;
  if (years <= 4) return [2, 3] as const;
  if (years <= 8) return [3, 4] as const;
  return [4, 5] as const;
}

function targetCompanyBias(d: number, targetCompany?: string) {
  if (!targetCompany) return d;
  const t = targetCompany.toLowerCase();
  if (t.includes("faang")) return d + 1; // harder
  if (t.includes("startup")) return d; // neutral
  if (t.includes("enterprise")) return d; // reliability bias if needed
  return d;
}

function noveltyFromDays(days: number | undefined) {
  const n = typeof days === "number" ? days : 0;
  if (n <= 1) return 0.89;
  if (n <= 6) return 0.86;
  return 0.83;
}

export function sanitizeNextPlanUsingContext(
  planJson: any,
  conversationHistory: Array<{ role: "assistant" | "user"; content: string }>,
  technology: string[],
  experienceYears: number | string,
  targetCompany?: string,
  daysSinceLastInterview?: number
) {
  const transcript = conversationHistory.map((m) => m.content).join("\n");
  const out: any = {};
  const plan = planJson?.plan ?? {};
  const audit = planJson?.audit ?? {};

  // ----- Skip Topics -----
  let skipTopics: string[] = Array.isArray(plan.skipTopics)
    ? plan.skipTopics.filter((t: any) => transcript.includes(t)).slice(0, 8)
    : [];

  // ----- Next Topics -----
  let nextTopics: any[] = Array.isArray(plan.nextTopics)
    ? plan.nextTopics.slice(0, 5)
    : [];

  // Difficulty calibration
  const years = coerceYears(experienceYears);
  const [lo, hi] = calcDifficultyBounds(years);
  nextTopics = nextTopics.map((it, idx) => {
    let d = typeof it?.difficulty === "number" ? it.difficulty : lo + idx; // incremental
    d = targetCompanyBias(d, targetCompany);
    d = clamp(d, lo, hi);

    const depth =
      it?.depth === "light" || it?.depth === "medium" || it?.depth === "deep"
        ? it.depth
        : "medium";

    return {
      concept: String(it?.concept || "").slice(0, 120),
      order: typeof it?.order === "number" ? it.order : idx + 1,
      depth,
      difficulty: d,
    };
  });

  // ----- Novelty -----
  const minNovelty =
    typeof plan?.novelty?.minSemanticNovelty === "number"
      ? clamp(plan.novelty.minSemanticNovelty, 0.8, 0.9)
      : noveltyFromDays(daysSinceLastInterview);

  const novelty = {
    avoidOverlap: true,
    minSemanticNovelty: minNovelty,
  };

  // ----- Audit -----
  const auditClean = {
    coveredTopics: Array.isArray(audit?.coveredTopics)
      ? audit.coveredTopics.slice(0, 6)
      : [],
    rationale: String(audit?.rationale || "").slice(0, 500),
  };

  out.plan = { skipTopics, nextTopics, novelty };
  out.audit = auditClean;

  return out;
}

export function compressNextInstruction(instruction: any) {
  if (!instruction?.plan) return "";

  const { plan, audit } = instruction;
  const lines: string[] = [];

  // Skip Topics
  if (Array.isArray(plan.skipTopics) && plan.skipTopics.length) {
    lines.push(`SKIP_TOPICS: ${plan.skipTopics.slice(0, 8).join(", ")}`);
  }

  // Next Topics
  if (Array.isArray(plan.nextTopics) && plan.nextTopics.length) {
    lines.push("NEXT_TOPICS (progression):");
    for (const t of plan.nextTopics.slice(0, 5)) {
      const c = String(t?.concept ?? "").slice(0, 120);
      const depth = t?.depth ?? "medium";
      const diff = t?.difficulty ?? 3;
      const order = t?.order ?? 0;
      lines.push(
        `- [${order}] ${c} | depth:${depth} | diff:${diff} (new topic, not covered before)`
      );
    }
  }

  // Novelty
  if (plan?.novelty) {
    lines.push(
      `NOVELTY: avoidOverlap=${
        plan.novelty.avoidOverlap
      }, minSemanticNovelty=${plan.novelty.minSemanticNovelty.toFixed(2)}`
    );
  }

  // Audit
  if (audit?.coveredTopics?.length) {
    lines.push(`AUDIT_COVERED: ${audit.coveredTopics.join(", ")}`);
  }
  if (audit?.rationale) {
    lines.push(`AUDIT_RATIONALE: ${audit.rationale}`);
  }

  // Final safeguard
  lines.push(
    "RULE: NEXT_TOPICS must always exclude SKIP_TOPICS and increase difficulty progressively."
  );

  return lines.join("\n");
}
