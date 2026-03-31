const path = require('path'); 
const { filteredDependencies } = require('./bugs');
const fs = require('fs').promises;
const WebSocket = require('ws');
function getMetroLogs() {
  return new Promise((resolve) => {
    const ws = new WebSocket('ws://localhost:8081/events');
    const collected = [];
    
    // collect for 2 seconds then resolve
    const timer = setTimeout(() => {
      ws.close();
      resolve(collected);
    }, 2000);

    ws.on('message', (raw) => {
      try {
        const event = JSON.parse(raw);
        if (event.type) collected.push(event);
      } catch (_) {}
    });

    ws.on('error', () => {
      clearTimeout(timer);
      resolve([]); // metro not running, return empty
    });
  });
}

async function getData() {
    const folder = process.cwd()
    const items = await fs.readdir(folder);
    const data = []
    const content = await getContent(items,data,folder)
    const dep = await getDependency(folder)
    const fildep = await filteredDependencies(dep)
    return {data, content, dep, fildep}
    
}

async function getContent(items,data,folder) {
    for(element of items) {
        const fullPath = path.join(folder, element)
        const skipFolders = ['node_modules', '.git', 'android', 'ios', 'build']
        if(skipFolders.includes(element)) continue
        const stat = await fs.stat(fullPath);
        if(!stat.isDirectory()){
            const content = await fs.readFile(fullPath,'utf8')
            const ext = path.extname(element);
            if([".tsx",".jsx",".tsx", ".ts"].includes(ext)){
                data.push({
                path:fullPath,
                content:content
            })
            }
        }else{
            const subItem = await fs.readdir(fullPath)
            await getContent(subItem,data,fullPath)
        }
        
    };
}
async function getDependency(folder) {
    const content = await fs.readFile(path.join(folder, 'package.json'),'utf8')
    const packageJson = JSON.parse(content)
    return {
        ...packageJson.dependencies,
        ...packageJson.devDependencies
    }
}


module.exports = {getData, getDependency}