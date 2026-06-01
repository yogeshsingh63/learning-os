import * as cheerio from "cheerio";
import { ParsedRoadmap, ParsedPhase, ParsedMilestone, ParsedTopic, ParsedResource, ParsedProject } from "../types";
import { calculateConfidence } from "./confidence";

function inferResourceType(url: string, title: string): string {
  const lowerUrl = url.toLowerCase();
  const lowerTitle = title.toLowerCase();
  
  if (
    lowerUrl.includes("youtube.com") || 
    lowerUrl.includes("youtu.be") || 
    lowerTitle.includes("video") || 
    lowerTitle.includes("watch") ||
    lowerTitle.includes("play")
  ) {
    return "video";
  }
  if (
    lowerUrl.includes("github.com") || 
    lowerUrl.includes("gitbook") || 
    lowerUrl.includes("docs") || 
    lowerUrl.includes("wiki") ||
    lowerTitle.includes("docs") || 
    lowerTitle.includes("documentation") ||
    lowerTitle.includes("spec")
  ) {
    return "documentation";
  }
  if (
    lowerTitle.includes("book") || 
    lowerTitle.includes("📖") || 
    lowerUrl.includes("oreilly") || 
    lowerUrl.includes("pdf") ||
    lowerTitle.includes("pdf")
  ) {
    return "book";
  }
  if (
    lowerTitle.includes("article") || 
    lowerTitle.includes("blog") || 
    lowerUrl.includes("medium.com") || 
    lowerUrl.includes("dev.to") ||
    lowerTitle.includes("post")
  ) {
    return "article";
  }
  return "link";
}

function cleanEmoji(text: string): string {
  // Removes common emojis at the start of titles
  return text.replace(/^[\u{1F300}-\u{1F6FF}\u{2600}-\u{26FF}📖🏋️💡🖥️🔗🛠️⚓💰🖥️▸\s]+/u, "").trim();
}

export function parseHTML(htmlContent: string): ParsedRoadmap {
  const $ = cheerio.load(htmlContent);
  
  // Replace all <br> tags with spaces so text extraction doesn't merge adjacent words
  $("br").replaceWith(" ");

  
  // Extract roadmap level info
  const title = $("h1").first().text().trim() || "Imported HTML Roadmap";
  const description = $(".hero-sub, .hero p, p").first().text().trim() || "";
  
  // Try Layer 1: Specific selectors
  const phases: ParsedPhase[] = [];
  let currentPhase: ParsedPhase | null = null;
  let phaseOrder = 0;

  // We find all elements that could be phase-headers or container for week-cards
  const targetElements = $(".phase-header, .weeks-grid, .week-card").toArray();

  if (targetElements.length > 0) {
    targetElements.forEach((el) => {
      const $el = $(el);
      
      if ($el.hasClass("phase-header")) {
        phaseOrder++;
        let phaseTitle = $el.find(".phase-title").text().trim();
        let phaseDesc = $el.find(".phase-meta, .phase-weeks").text().trim();
        let color = "";

        // Fallback for title/desc parsing if layout differs
        if (!phaseTitle) {
          const weeksText = $el.find(".phase-weeks").text().trim();
          if (weeksText.includes("·")) {
            const parts = weeksText.split("·");
            phaseTitle = parts[1]?.trim() || weeksText;
            phaseDesc = parts[0]?.trim() || "";
          } else if (weeksText.includes("-")) {
            const parts = weeksText.split("-");
            phaseTitle = parts[1]?.trim() || weeksText;
            phaseDesc = parts[0]?.trim() || "";
          } else {
            phaseTitle = weeksText || `Phase ${phaseOrder}`;
          }
        }

        // Color mapping based on classes or tags
        const labelClass = $el.find(".phase-label, .phase-tag").attr("class") || "";
        const dataPhase = $el.attr("data-phase") || "";
        const colorIndicator = (labelClass + " " + dataPhase).toLowerCase();
        
        if (colorIndicator.includes("p1") || colorIndicator.includes("rust")) {
          color = "blue";
        } else if (colorIndicator.includes("p2") || colorIndicator.includes("solana")) {
          color = "indigo";
        } else if (colorIndicator.includes("p3") || colorIndicator.includes("anchor")) {
          color = "purple";
        } else if (colorIndicator.includes("p4") || colorIndicator.includes("defi")) {
          color = "amber";
        } else if (colorIndicator.includes("p5")) {
          color = "emerald";
        } else if (colorIndicator.includes("p6")) {
          color = "rose";
        } else {
          color = "zinc";
        }

        currentPhase = {
          title: cleanEmoji(phaseTitle),
          description: phaseDesc || undefined,
          order: phaseOrder,
          color,
          milestones: [],
        };
        phases.push(currentPhase);
      } else {
        // It's a weeks-grid or a week-card
        const cards = $el.hasClass("week-card") 
          ? [$el] 
          : $el.find(".week-card").toArray().map((c) => $(c));

        cards.forEach(($card) => {
          if (!currentPhase) {
            phaseOrder++;
            currentPhase = {
              title: "General Phase",
              order: phaseOrder,
              milestones: [],
            };
            phases.push(currentPhase);
          }

          const weekNum = $card.find(".week-num").text().trim();
          const weekTitle = $card.find(".week-title").text().trim();
          const terminalWhy = $card.find(".terminal-why").text().trim();

          // Topics
          const topics: ParsedTopic[] = [];
          $card.find(".topics-list li").each((_, li) => {
            topics.push({
              title: $(li).text().trim(),
            });
          });

          // Resources
          const resources: ParsedResource[] = [];
          $card.find(".resource-links a, .resource-link").each((_, a) => {
            const $a = $(a);
            const rawTitle = $a.text().trim();
            const url = $a.attr("href") || "";
            resources.push({
              title: cleanEmoji(rawTitle),
              url,
              type: inferResourceType(url, rawTitle),
            });
          });

          // Projects
          const projects: ParsedProject[] = [];
          const $proj = $card.find(".project-banner");
          if ($proj.length > 0) {
            let pTitle = $proj.find(".proj-title, .project-title").text().trim();
            pTitle = cleanEmoji(pTitle).replace(/^project\s+\d+:\s*/i, "");
            
            const pDesc = $proj.find(".proj-desc, .project-desc, .project-content p").text().trim();
            const techStack: string[] = [];
            $proj.find(".proj-chip, .stack-chip").each((_, chip) => {
              techStack.push($(chip).text().trim());
            });

            projects.push({
              title: pTitle || "Hands-on Project",
              description: pDesc || undefined,
              techStack: techStack.length > 0 ? techStack : undefined,
            });
          }

          currentPhase.milestones.push({
            title: cleanEmoji(weekTitle) || `Week ${currentPhase.milestones.length + 1}`,
            weekNumber: weekNum || undefined,
            order: currentPhase.milestones.length + 1,
            description: terminalWhy || undefined,
            topics,
            resources,
            projects,
          });
        });
      }
    });
  }

  // Layer 2: Heuristic Fallback (if no phases were parsed by Layer 1)
  if (phases.length === 0) {
    let currentPhase: ParsedPhase | null = null;
    let currentMilestone: ParsedMilestone | null = null;
    let phaseOrder = 0;
    let milestoneOrder = 0;

    $("h2, h3, h4, ul, p").each((_, el) => {
      const $el = $(el);
      const tagName = el.tagName.toLowerCase();

      if (tagName === "h2") {
        phaseOrder++;
        currentPhase = {
          title: cleanEmoji($el.text().trim()),
          order: phaseOrder,
          color: "blue",
          milestones: [],
        };
        phases.push(currentPhase);
        currentMilestone = null;
      } else if (tagName === "h3") {
        if (!currentPhase) {
          phaseOrder++;
          currentPhase = {
            title: "General Phase",
            order: phaseOrder,
            color: "blue",
            milestones: [],
          };
          phases.push(currentPhase);
        }
        milestoneOrder++;
        currentMilestone = {
          title: cleanEmoji($el.text().trim()),
          order: milestoneOrder,
          topics: [],
          resources: [],
          projects: [],
        };
        currentPhase.milestones.push(currentMilestone);
      } else if (tagName === "ul" && currentMilestone) {
        // Assume lists are topics/links
        $el.find("li").each((_, li) => {
          const $li = $(li);
          const $links = $li.find("a");
          
          if ($links.length > 0) {
            $links.each((_, a) => {
              const $a = $(a);
              const url = $a.attr("href") || "";
              const text = $a.text().trim();
              currentMilestone?.resources?.push({
                title: cleanEmoji(text),
                url,
                type: inferResourceType(url, text),
              });
            });
          } else {
            currentMilestone?.topics?.push({
              title: cleanEmoji($li.text().trim()),
            });
          }
        });
      }
    });
  }

  const roadmap: ParsedRoadmap = {
    title: cleanEmoji(title),
    description: description || undefined,
    phases,
  };

  const confidenceMetrics = calculateConfidence(roadmap);
  roadmap.confidence = confidenceMetrics.score;
  roadmap.warnings = confidenceMetrics.warnings;

  return roadmap;
}
