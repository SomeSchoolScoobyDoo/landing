import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
const root=process.cwd();
const dir=path.join(root,"scripts","rebuild-parts");
const parts=fs.readdirSync(dir).filter(x=>/^part-\\d+\\.b64$/.test(x)).sort();
let count=0;
for(const part of parts){
 const bundle=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.join(dir,part),"utf8"),"base64")).toString("utf8"));
 for(const [name,content] of Object.entries(bundle)){
  const target=path.resolve(root,name);
  if(!target.startsWith(root+path.sep)) throw new Error("Invalid target path: "+name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,content,"utf8");
  count++;
 }
}
console.log(JSON.stringify({parts:parts.length,filesWritten:count}));
