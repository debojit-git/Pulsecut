import type { EditFix, RetentionAnalysis } from "./types";

export function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function parseTimestampToSeconds(label: string): number {
  const clean = label.trim().replace(/[\[\]()]/g, "");
  const parts = clean.split(":");
  if (parts.some((part) => !/^\d+$/.test(part))) return -1;

  const values = parts.map(Number);
  if (values.length === 2) {
    const [minutes, seconds] = values;
    if (seconds > 59) return -1;
    return minutes * 60 + seconds;
  }
  if (values.length === 3) {
    const [hours, minutes, seconds] = values;
    if (minutes > 59 || seconds > 59) return -1;
    return hours * 3600 + minutes * 60 + seconds;
  }
  return values.length === 1 ? values[0] : -1;
}

export function countWords(text: string): number {
  const stripped = text.replace(/\[\d{1,2}:\d{2}(?::\d{2})?\]/g, " ").trim();
  if (!stripped) return -1;
  return stripped.split(/\s+/).filter(Boolean).length;
}

export function exportAsMarkdown(analysis: RetentionAnalysis, completedIds: Set<string>): string {
  const lines: string[] = [
    `# PulseCut Edit Sheet — ${analysis.videoTitle}`,
    "",
    `- **Duration:** ${analysis.totalDurationLabel}`,
    `- **Overall Retention Score:** ${analysis.overallScore}/100`,
    `- **Hook Score:** ${analysis.hookAudit.score}/100`,
    `- **Average Pace:** ${analysis.avgWpm} WPM`,
    `- **Potential Lift:** +${analysis.potentialLiftPercent}%`,
    "",
    `> ${analysis.executiveSummary}`,
    "",
    "## Timestamped Edit Fixes",
    "",
  ];

  for (const fix of analysis.fixes) {
    const done = completedIds.has(fix.id) ? "x" : " ";
    const sev = fix.severity.toUpperCase();
    lines.push(
      `- [${done}] **\`${fix.timestampLabel}\` [${sev}] ${fix.headline}**`,
      `  - Why viewers leave: ${fix.whyViewersLeave}`,
      `  - Recommended fix: ${fix.recommendedFix}`,
    );
    if (fix.patternInterruptIdea) {
      lines.push(`  - Pattern interrupt: ${fix.patternInterruptIdea}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

/**
 * Premiere Pro / DaVinci Resolve compatible marker CSV format
 */
export function exportAsMarkerCsv(analysis: RetentionAnalysis): string {
  const header = ["Name", "Description", "In", "Out", "Marker Type"].join(",");
  const rows = analysis.fixes.map((fix: EditFix) => {
    const outSec =
      fix.endSeconds ??
      fix.timestampSeconds + (fix.durationToCutSeconds > 0 ? fix.durationToCutSeconds : 4);
    const markerType =
      fix.severity === "critical"
        ? "Red"
        : fix.severity === "warning"
          ? "Yellow"
          : "Green";
    const desc = `${fix.recommendedFix}${fix.patternInterruptIdea ? ` | Visual: ${fix.patternInterruptIdea}` : ""}`;
    return [
      escapeCsvCell(`[PulseCut] ${fix.headline}`),
      escapeCsvCell(desc),
      escapeCsvCell(formatTimestamp(fix.timestampSeconds)),
      escapeCsvCell(formatTimestamp(outSec)),
      escapeCsvCell(markerType),
    ].join(",");
  });
  return [header, ...rows].join("\n");
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
