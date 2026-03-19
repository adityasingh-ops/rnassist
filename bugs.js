const bugsJson = require("./bugs.json")

async function  filteredDependencies(data){
    const filteredData = []
   
    for(const [name, version] of Object.entries(data)){
        const cleanVersion = version.replace(/[\^~>=<]/g, '').trim()
        if(bugsJson[name] && bugsJson[name][cleanVersion]){
            filteredData.push({
                package:name,
                currentVersion:cleanVersion,
                ...bugsJson[name][cleanVersion]
            })
        }
    }
    return filteredData;
}
 module.exports = {filteredDependencies}