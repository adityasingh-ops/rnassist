#!/usr/bin/env node

const fs = require("fs").promises;
const path = require("path");
const { Command } = require("commander");
const { getData } = require("./scanner");
const { default: chalk } = require("chalk");
const { connectMetro } = require("./metro");
const { llmService } = require("./llm");
const { default: ora } = require("ora");
const { scrapping } = require("./scrapper");
const bugsJson = require("./bugs.json")
const { execSync } = require('child_process')
require("dotenv").config({ quiet: true });
function checkForUpdates() {
    try {
        const latest = execSync('npm show rnassist version').toString().trim()
        const current = require('./package.json').version
        if (latest !== current) {
            console.log(chalk.yellow(`New version available: ${latest}. Updating...`))
            execSync('npm install -g rnassist', { stdio: 'inherit' })
            console.log(chalk.green('Updated! Please re-run your command.'))
            process.exit(0)
        }
    } catch(e) {
        // silently fail if no internet
    }
}
async function isReactNativeApp(folder) {
  try {
    const hasPackage = await fs.readFile(
      path.join(folder, "package.json"),
      "utf8",
    );
    if (hasPackage.includes("react-native")) {
      return true;
    }
    return false;
  } catch (error) {
    return false;
  }
}

async function main() {
  checkForUpdates();
  const isRN = await isReactNativeApp(process.cwd());
  if (!isRN) {
    console.log("This is not a React Native project.");
    process.exit();
  }
  await connectMetro();
  const scannerData = await getData();
  const program = new Command();
  program.command("update-bugs").description("updating bugs from react native").action(()=> scrapping())
  program
    .command("scan")
    .description("scanning the project")
    .action(async () => {
      console.log(
        chalk.cyan(
          "Watching your app... trigger some actions then press Ctrl+C to analyze",
        ),
      );
      process.on("SIGINT", async () => {
        const spinner = ora("Analyzing collected data...").start();
        try {
          const result = await llmService(
            scannerData.data,
            scannerData.fildep,
            scannerData.dep,
            bugsJson
          );
          spinner.succeed("Analysis complete!");
          console.log(result);
        } catch (e) {
          spinner.fail('Analysis failed!');
          console.log("Error:", e.message);
        }
        process.exit(0);
      });
    });
  // program
  //   .command("ask <question>")
  //   .description("asking the question")
  //   .action(
  //     async (question) =>
  //       await llmService(
  //         scannerData.data,
  //         scannerData.fildep,
  //         scannerData.dep,
  //         question,
  //       ),
  //   );
  program.action(() => console.log("Usage: rnassist <command>\n\nCommands:\n  scan          Analyze your React Native project\n  update-bugs   Sync latest bug database from React Native changelog"));
  if(process.argv.length === 2) {
    program.help()
    process.exit(0)
}
  program.parse(process.argv);
}
main();
