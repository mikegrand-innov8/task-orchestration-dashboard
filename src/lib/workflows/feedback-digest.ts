import { getDb } from "@/lib/db";

interface FeedbackRow {
  id: number;
  date: string;
  customer_name: string;
  channel: string;
  category: string;
  sentiment: string;
  content: string;
  status: string;
}

export function runFeedbackDigest(): string {
  const db = getDb();
  const today = new Date().toISOString().split("T")[0];

  // Get new/unreviewed feedback
  const feedback = db.prepare(
    "SELECT * FROM customer_feedback WHERE status = 'new' ORDER BY date DESC"
  ).all() as FeedbackRow[];

  // Also get all feedback for stats
  const allFeedback = db.prepare(
    "SELECT * FROM customer_feedback ORDER BY date DESC"
  ).all() as FeedbackRow[];

  // Category breakdown
  const byCategory: Record<string, FeedbackRow[]> = {};
  for (const f of feedback) {
    if (!byCategory[f.category]) byCategory[f.category] = [];
    byCategory[f.category].push(f);
  }

  // Sentiment breakdown
  const sentimentCounts = {
    positive: feedback.filter((f) => f.sentiment === "positive").length,
    neutral: feedback.filter((f) => f.sentiment === "neutral").length,
    negative: feedback.filter((f) => f.sentiment === "negative").length,
  };

  // Overall stats
  const totalNew = feedback.length;
  const totalReviewed = allFeedback.filter((f) => f.status === "reviewed").length;
  const totalActioned = allFeedback.filter((f) => f.status === "actioned").length;

  let output = `# Customer Feedback Digest — ${today}\n\n`;
  output += `## Overview\n`;
  output += `- **New/Unreviewed**: ${totalNew} items\n`;
  output += `- **In Review**: ${totalReviewed} items\n`;
  output += `- **Actioned**: ${totalActioned} items\n\n`;

  output += `## Sentiment Breakdown (New Feedback)\n`;
  output += `- 😊 Positive: ${sentimentCounts.positive}\n`;
  output += `- 😐 Neutral: ${sentimentCounts.neutral}\n`;
  output += `- 😟 Negative: ${sentimentCounts.negative}\n\n`;

  output += `## By Category\n\n`;
  const categoryEmoji: Record<string, string> = {
    bug: "🐛",
    feature: "💡",
    praise: "⭐",
    complaint: "⚠️",
  };

  for (const [cat, items] of Object.entries(byCategory)) {
    output += `### ${categoryEmoji[cat] || ""} ${cat.charAt(0).toUpperCase() + cat.slice(1)} (${items.length})\n`;
    for (const item of items) {
      output += `- **${item.customer_name}** (${item.channel}): ${item.content.substring(0, 120)}${item.content.length > 120 ? "..." : ""}\n`;
    }
    output += `\n`;
  }

  // Priority action items
  output += `## Recommended Actions\n`;
  let actionNum = 1;

  const bugs = byCategory["bug"] || [];
  if (bugs.length > 0) {
    output += `${actionNum++}. **Fix reported bugs** (${bugs.length} open) — prioritize by severity\n`;
    for (const b of bugs) {
      output += `   - ${b.customer_name}: ${b.content.substring(0, 80)}...\n`;
    }
  }

  const complaints = byCategory["complaint"] || [];
  if (complaints.length > 0) {
    output += `${actionNum++}. **Address complaints** (${complaints.length}) — reach out to unhappy customers\n`;
  }

  const features = byCategory["feature"] || [];
  if (features.length > 0) {
    output += `${actionNum++}. **Review feature requests** (${features.length}) — evaluate for product roadmap\n`;
  }

  const praise = byCategory["praise"] || [];
  if (praise.length > 0) {
    output += `${actionNum++}. **Leverage positive feedback** (${praise.length}) — consider for testimonials/case studies\n`;
  }

  if (actionNum === 1) {
    output += `No new feedback to action — inbox zero!\n`;
  }

  return output;
}
