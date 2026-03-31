const { default: axios } = require("axios");
const fs = require('fs').promises
const path = require('path')

async function getChangeLog() {
  try {
    const response = await axios.get(
      "https://raw.githubusercontent.com/facebook/react-native/main/CHANGELOG.md",
    );
    const response2 = await axios.get(
      "https://raw.githubusercontent.com/facebook/react-native/main/CHANGELOG-0.7x.md",
    );
    const data = await response.data;
    const data2 = await response2.data;
    return { data, data2 };
  } catch (error) {
    console.log(error);
  }
}
const objectFormat = [{}];
async function scrapping() {
  const { data, data2 } = await getChangeLog();

  const version = data.split("## v");
  const version2 = data2.split("## v");

  const fixedVersion = version.map((v) => ({
    versionNumber: v.split("\n")[0],
    fixed: v.split("### Fixed")[1]?.split("###")[0],
  }));
  const fixedVersion2 = version2.map((v) => ({
    versionNumber: v.split("\n")[0],
    fixed: v.split("### Fixed")[1]?.split("###")[0],
  }));
  const filtered = fixedVersion.filter((v) => v.fixed);
  const filtered2 = fixedVersion2.filter((v) => v.fixed);

  const allfixed = [...filtered, ...filtered2];

  for (item of allfixed) {
    const lines = item.fixed.split("\n");
    const fixedLines = lines.filter((l) => l.includes("- **"));
    for (let i = 0; i < fixedLines.length; i++) {
      const component = fixedLines[i].split("**")[1]?.split(":")[0];
      const description = fixedLines[i].split(":")[1]?.split("(")[0];
      objectFormat.push({
        version: item.versionNumber,
        component: component,
        description: description,      
      });
    }
  }

  const bugsJson = {}

  for(item of objectFormat){
    if(!bugsJson[item.component]){
        bugsJson[item.component] = {}
    }
    bugsJson[item.component][item.version] = {
        description: item.description,
        platform:"both",
        fix:"upgrade to latest"
    }
  }
  
  await fs.writeFile(path.join(__dirname, "./bugs.json"), JSON.stringify(bugsJson, null, 2))
}

module.exports = {scrapping}