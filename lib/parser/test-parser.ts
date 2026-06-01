import * as fs from "fs";
import * as path from "path";
import { parseHTML } from "./html-parser";

function testParser() {
  const workspaceDir = path.join(process.cwd(), "..");
  
  const systemsPath = path.join(workspaceDir, "systems-engineering-roadmap.html");
  const web3Path = path.join(workspaceDir, "web3-rust-solana-roadmap.html");


  console.log("=== Learning OS Parser Verification ===");

  // 1. Systems Engineering Roadmap
  if (fs.existsSync(systemsPath)) {
    console.log(`\nParsing: ${path.basename(systemsPath)}`);
    const content = fs.readFileSync(systemsPath, "utf-8");
    const result = parseHTML(content);
    
    console.log(`Title: "${result.title}"`);
    console.log(`Description: "${result.description?.substring(0, 100)}..."`);
    console.log(`Phases: ${result.phases.length}`);
    
    let totalMilestones = 0;
    let totalTopics = 0;
    let totalResources = 0;
    let totalProjects = 0;

    result.phases.forEach((p) => {
      totalMilestones += p.milestones.length;
      p.milestones.forEach((m) => {
        totalTopics += m.topics?.length || 0;
        totalResources += m.resources?.length || 0;
        totalProjects += m.projects?.length || 0;
      });
    });

    console.log(`Total Weeks/Milestones: ${totalMilestones}`);
    console.log(`Total Topics: ${totalTopics}`);
    console.log(`Total Resources: ${totalResources}`);
    console.log(`Total Projects: ${totalProjects}`);
    console.log(`Confidence: ${result.confidence}%`);
    console.log(`Warnings count: ${result.warnings?.length || 0}`);
    if (result.warnings && result.warnings.length > 0) {
      console.log("Warnings:", result.warnings);
    }
  } else {
    console.error(`File not found: ${systemsPath}`);
  }

  // 2. Web3 Solana Roadmap
  if (fs.existsSync(web3Path)) {
    console.log(`\nParsing: ${path.basename(web3Path)}`);
    const content = fs.readFileSync(web3Path, "utf-8");
    const result = parseHTML(content);
    
    console.log(`Title: "${result.title}"`);
    console.log(`Description: "${result.description?.substring(0, 100)}..."`);
    console.log(`Phases: ${result.phases.length}`);
    
    let totalMilestones = 0;
    let totalTopics = 0;
    let totalResources = 0;
    let totalProjects = 0;

    result.phases.forEach((p) => {
      totalMilestones += p.milestones.length;
      p.milestones.forEach((m) => {
        totalTopics += m.topics?.length || 0;
        totalResources += m.resources?.length || 0;
        totalProjects += m.projects?.length || 0;
      });
    });

    console.log(`Total Weeks/Milestones: ${totalMilestones}`);
    console.log(`Total Topics: ${totalTopics}`);
    console.log(`Total Resources: ${totalResources}`);
    console.log(`Total Projects: ${totalProjects}`);
    console.log(`Confidence: ${result.confidence}%`);
    console.log(`Warnings count: ${result.warnings?.length || 0}`);
    if (result.warnings && result.warnings.length > 0) {
      console.log("Warnings:", result.warnings);
    }
  } else {
    console.error(`File not found: ${web3Path}`);
  }
}

testParser();
