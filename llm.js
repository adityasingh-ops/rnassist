require('dotenv').config({ path: require('path').join(__dirname, '.env'), quiet: true })
const { GoogleGenerativeAI } = require("@google/generative-ai")
const { getMetrics } = require("./metro");
const { default: chalk } = require("chalk");

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error(chalk.red('❌ GEMINI_API_KEY not found!'));
  console.log(chalk.yellow('\nPlease set your Gemini API key:'));
  console.log(chalk.cyan('  export GEMINI_API_KEY="your-api-key-here"'));
  console.log(chalk.gray('\nOr add it to your shell profile (~/.bashrc, ~/.zshrc):'));
  console.log(chalk.cyan('  echo \'export GEMINI_API_KEY="your-key"\' >> ~/.zshrc'));
  console.log(chalk.gray('\nGet a free API key at: https://aistudio.google.com/app/apikey\n'));
  process.exit(1);
}

const ai = new GoogleGenerativeAI(API_KEY);
async function llmService(files, bugs,dep, bugJson, que) {
  const metricsData = getMetrics();
  const userVersion = dep['react-native'];
  const filterBugsJson = []
  for(const [component, versions] of Object.entries(bugJson)){
if(versions[userVersion]){
    filterBugsJson.push({ component, ...versions[userVersion] })
}
  }
const prompt = `
You are a React Native expert with deep knowledge of 
JS thread, bridge, performance, and common RN mistakes.

${que 
  ? `The developer is asking: "${que}"
     Answer specifically about their question.
     Reference their actual code and files.
     Do not give generic advice.`
  : `Do a full scan of this project.
     Find performance issues, bugs, and bad patterns.
     Be specific — reference actual file names and line patterns.`
}

THEIR DEPENDENCIES:
${JSON.stringify(dep, null, 2)}

KNOWN BUGS IN THEIR VERSIONS:
${JSON.stringify(filterBugsJson, null, 2)}


THEIR CODE:
${files.map(f => `File: ${f.path}\n${f.content}`).join('\n\n')}

THEIR RUNTIMEMETRICSERROR:
${metricsData.error.map(e => `Error: ${e.args[0].description}`).join('\n')}

THEIR RUNTIMEMETRICSLOGS:
${metricsData.logs.map(l => `Log: ${l.args[0]?.value || l.args[0]?.description || 'unknown'}`).join('\n')}
THEIR RUNTIMEMETRICSNETOWORK:
${metricsData.network.map(n => `Network: ${n.request.url}\n ${n.request.method}`).join('\n')}

Be specific. Reference actual files. No generic advice.

***IMP: Be specific write in short draw ascii diagram to show the output in seprated way do not use mardown as we are giving the response in terminal so use ascii diagram for the same keep the response spacious so a normal developer can also diffrentiate between it put the emoji at the right place and right emoji too! make some ascii diagram below according to scan if scan is good make some good an if bad make danger one , Do NOT wrap your response in markdown code blocks or backticks.  ***
`
  const model = ai.getGenerativeModel({ model: "gemini-3-flash-preview" })
  const response = await model.generateContent(prompt)
  return response.response.text(); 
}
module.exports =  {llmService}